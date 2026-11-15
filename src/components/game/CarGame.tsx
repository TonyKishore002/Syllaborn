import React, { useEffect, useRef, useState, useCallback } from 'react';
import { QuestGameConfig } from '../../types';
import { Volume2, VolumeX, Maximize2, RotateCcw } from 'lucide-react';

export interface CarGameProps {
  gameConfig: QuestGameConfig;
  onComplete: (score: number) => void;
  courseCode?: string;
  courseTitle?: string;
}

export const CarGame: React.FC<CarGameProps> = ({
  gameConfig,
  onComplete,
  courseCode,
  courseTitle,
}) => {
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const [isLoaded, setIsLoaded] = useState(false);

  // Send syllabus configuration to game iframe
  const sendConfig = useCallback(() => {
    if (!iframeRef.current || !iframeRef.current.contentWindow) return;

    iframeRef.current.contentWindow.postMessage(
      {
        type: 'SET_SYLLABORN_CONFIG',
        config: {
          topic: gameConfig.topic,
          courseCode: courseCode || 'COURSE',
          courseName: courseTitle || '',
          questId: gameConfig.questId || 'quest',
          questions: gameConfig.questions || [],
        },
      },
      '*'
    );
  }, [gameConfig, courseCode, courseTitle]);

  // Handle messages from the car game iframe
  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      if (!event.data) return;

      if (event.data.type === 'GAME_COMPLETE' || event.data.type === 'CAR_GAME_COMPLETE') {
        const score = Number.isFinite(event.data.score) ? event.data.score : 100;
        onComplete(score);
      }
    };

    window.addEventListener('message', handleMessage);
    return () => {
      window.removeEventListener('message', handleMessage);
    };
  }, [onComplete]);

  // Construct iframe URL with query params
  const iframeSrc = React.useMemo(() => {
    const params = new URLSearchParams();
    params.set('v', 'neon_circuit_v13');
    if (gameConfig.topic) params.set('topic', gameConfig.topic);
    if (courseCode) params.set('course', courseCode);
    if (courseTitle) params.set('courseName', courseTitle);
    if (gameConfig.questId) params.set('questId', gameConfig.questId);
    return `/games/car_game/index.html?${params.toString()}`;
  }, [gameConfig.topic, gameConfig.questId, courseCode, courseTitle]);

  return (
    <div
      className="relative w-full h-full bg-[#070918] flex flex-col overflow-hidden select-none"
      style={{ minHeight: '520px', width: '100%', height: '100%' }}
    >
      {/* Loading state before iframe finishes initial mount */}
      {!isLoaded && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#070918] z-10 pointer-events-none">
          <div className="w-12 h-12 rounded-2xl border-2 border-cyan-400/40 border-t-cyan-400 animate-spin mb-3 shadow-[0_0_20px_rgba(20,216,240,0.4)]" />
          <p className="font-mono text-xs uppercase tracking-widest text-cyan-400 font-bold animate-pulse">
            Booting Neon Circuit...
          </p>
        </div>
      )}

      {/* Game Iframe hosting existing NEON RUN with Syllaborn Knowledge Portals */}
      <iframe
        ref={iframeRef}
        src={iframeSrc}
        onLoad={() => {
          setIsLoaded(true);
          sendConfig();
        }}
        title="NEON RUN: Midnight Circuit - Syllaborn Portal Edition"
        className="w-full h-full border-0 flex-1"
        style={{ minHeight: '520px', width: '100%', height: '100%' }}
        allow="autoplay; fullscreen"
      />
    </div>
  );
};

