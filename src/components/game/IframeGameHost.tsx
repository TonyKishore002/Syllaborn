import React, { useEffect, useRef, useState, useCallback, useMemo } from 'react';
import { GameMode, QuestGameConfig } from '../../types';
import { clampQuestionCount, validateGameConfig } from '../../lib/game-generator';
import { validateIframeCompletionEvent } from '../../lib/iframe-security';
import { AlertTriangle } from 'lucide-react';

export interface IframeGameHostProps {
  gameConfig: QuestGameConfig;
  onComplete: (score: number) => void;
  courseCode?: string;
  courseTitle?: string;
  gameMode: GameMode;
  iframePath: string;
  readyMessageType: 'CAR_GAME_READY' | 'TEMPLE_RUN_READY';
  versionParam: string;
  bootLabel: string;
  iframeTitle: string;
}

/**
 * Shared verified iframe game container for Car Game and Temple Run.
 * Enforces question validation, session-token binding, same-origin postMessage checks,
 * and duplicate-completion protection.
 */
export const IframeGameHost: React.FC<IframeGameHostProps> = ({
  gameConfig,
  onComplete,
  courseCode,
  courseTitle,
  gameMode,
  iframePath,
  readyMessageType,
  versionParam,
  bootLabel,
  iframeTitle,
}) => {
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const hasCompletedRef = useRef(false);
  const [isLoaded, setIsLoaded] = useState(false);

  const [sessionToken] = useState(() => crypto.randomUUID());
  const expectedQuestId = gameConfig.questId || 'quest-untracked';
  const hasValidConfig = useMemo(() => validateGameConfig(gameConfig), [gameConfig]);

  useEffect(() => {
    hasCompletedRef.current = false;
  }, [sessionToken]);

  const sendConfig = useCallback(() => {
    if (!hasValidConfig || !iframeRef.current || !iframeRef.current.contentWindow) return;

    iframeRef.current.contentWindow.postMessage(
      {
        type: 'SET_SYLLABORN_CONFIG',
        config: {
          topic: gameConfig.topic,
          courseCode: courseCode || 'COURSE',
          courseName: courseTitle || '',
          questId: expectedQuestId,
          sessionToken,
          gameMode,
          questions: gameConfig.questions,
          ...(typeof gameConfig.targetQuestionCount === 'number'
            ? { targetQuestionCount: clampQuestionCount(gameConfig.targetQuestionCount) }
            : {}),
        },
      },
      window.location.origin
    );
  }, [
    hasValidConfig,
    gameConfig.topic,
    gameConfig.questions,
    gameConfig.targetQuestionCount,
    expectedQuestId,
    sessionToken,
    gameMode,
    courseCode,
    courseTitle,
  ]);

  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return;
      const expectedSource = iframeRef.current?.contentWindow || null;
      if (!expectedSource || event.source !== expectedSource) return;
      if (!event.data || typeof event.data !== 'object') return;

      const payload = event.data as Record<string, unknown>;
      if (payload.type === readyMessageType) {
        sendConfig();
        return;
      }

      if (payload.type !== 'GAME_COMPLETE') return;
      if (hasCompletedRef.current) return;

      const validation = validateIframeCompletionEvent({
        origin: event.origin,
        source: event.source,
        data: payload,
        expectedOrigin: window.location.origin,
        expectedSource,
        expectedQuestId,
        expectedSessionToken: sessionToken,
        expectedTotalQuestions: gameConfig.questions?.length || 0,
        expectedGameMode: gameMode,
      });

      if (!validation.valid) {
        console.warn(`Rejected invalid ${gameMode} completion message:`, validation.reason);
        return;
      }

      hasCompletedRef.current = true;
      onComplete(validation.score);
    };

    window.addEventListener('message', handleMessage);
    return () => {
      window.removeEventListener('message', handleMessage);
    };
  }, [
    onComplete,
    sendConfig,
    expectedQuestId,
    sessionToken,
    gameConfig.questions,
    gameMode,
    readyMessageType,
  ]);

  const iframeSrc = useMemo(() => {
    const params = new URLSearchParams();
    params.set('v', versionParam);
    if (gameConfig.topic) params.set('topic', gameConfig.topic);
    if (courseCode) params.set('course', courseCode);
    if (courseTitle) params.set('courseName', courseTitle);
    params.set('questId', expectedQuestId);
    return `${iframePath}?${params.toString()}`;
  }, [versionParam, gameConfig.topic, courseCode, courseTitle, expectedQuestId, iframePath]);

  if (!hasValidConfig) {
    return (
      <div className="relative w-full h-full min-h-0 bg-[#070918] flex flex-col items-center justify-center p-8 text-center">
        <div className="max-w-md rounded-2xl border border-rose-500/30 bg-rose-500/10 p-6">
          <AlertTriangle className="w-8 h-8 text-rose-400 mx-auto mb-3" />
          <h3 className="text-base font-bold text-white mb-2">Syllabus Questions Required</h3>
          <p className="text-sm text-slate-300">
            This quest does not contain validated multiple-choice questions grounded in your syllabus.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="relative w-full h-full min-h-0 bg-[#070918] flex flex-col overflow-hidden select-none">
      {!isLoaded && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#070918] z-10 pointer-events-none">
          <div className="w-12 h-12 rounded-2xl border-2 border-cyan-400/40 border-t-cyan-400 animate-spin mb-3 shadow-[0_0_20px_rgba(20,216,240,0.4)]" />
          <p className="font-mono text-xs uppercase tracking-widest text-cyan-400 font-bold animate-pulse">
            {bootLabel}
          </p>
        </div>
      )}

      <iframe
        ref={iframeRef}
        src={iframeSrc}
        onLoad={() => {
          setIsLoaded(true);
          sendConfig();
        }}
        title={iframeTitle}
        className="w-full h-full min-h-0 border-0 flex-1"
        allow="autoplay; fullscreen"
      />
    </div>
  );
};
