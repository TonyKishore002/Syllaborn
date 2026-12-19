import React, { useState, useMemo, useRef, useEffect } from 'react';
import {
  X,
  Swords,
  Sparkles,
  Trophy,
  Crown,
  Car,
  Flame,
  AlertTriangle,
  Loader2,
  PlusCircle,
} from 'lucide-react';
import { GameMode, QuestGameConfig } from '../../types';
import { useSyllaborn } from '../../hooks/useSyllaborn';
import { CarGame } from './CarGame';
import { TempleRunGame } from './TempleRunGame';
import { QuestionCountPicker } from './QuestionCountPicker';
import {
  applyQuestionCountToConfig,
  clampQuestionCount,
  normalizeGameMode,
  sanitizeGameConfig,
  validateGameConfig,
} from '../../lib/game-generator';
import { requestTopicGameGeneration } from '../../services/ai-client.service';
import { triggerQuestCelebration, triggerLevelUpCelebration } from '../../lib/celebration';

export interface PlayableQuestItem {
  id: string;
  kind: 'topic' | 'milestone';
  title: string;
  description?: string;
  courseId: string;
  courseCode?: string;
  courseName?: string;
  xpReward: number;
  status: 'pending' | 'completed';
  gameConfig?: QuestGameConfig;
  weightPercent?: number | null;
  bossHp?: number | null;
  isBoss?: boolean;
}

interface PlayQuestModalProps {
  isOpen: boolean;
  onClose: () => void;
  quest: PlayableQuestItem | null;
}

interface VictoryReportState {
  questId: string;
  score: number;
  xpEarned: number;
  alreadyCompleted: boolean;
  title: string;
}

export const PlayQuestModal: React.FC<PlayQuestModalProps> = ({
  isOpen,
  onClose,
  quest,
}) => {
  const {
    settings,
    updateSettings,
    completeQuestWithGame,
    saveTopicGameConfig,
    saveMilestoneGameConfig,
  } = useSyllaborn();
  const selectedQuestionCount = clampQuestionCount(settings.preferredQuestionCount);

  const [generatedOverride, setGeneratedOverride] = useState<{
    questId: string;
    config: QuestGameConfig;
  } | null>(null);
  const [victoryState, setVictoryState] = useState<VictoryReportState | null>(null);
  const [runNonce, setRunNonce] = useState(0);
  const [syllabusExcerpt, setSyllabusExcerpt] = useState('');
  const [expandDrawerQuestId, setExpandDrawerQuestId] = useState<string | null>(null);
  const [generationError, setGenerationError] = useState<string | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const completingRef = useRef(false);

  const selectedGameMode = useMemo<GameMode>(() => {
    if (!quest) return 'car-game';
    if (generatedOverride && generatedOverride.questId === quest.id) {
      return generatedOverride.config.gameMode;
    }
    return normalizeGameMode(quest.gameConfig?.gameMode) || 'car-game';
  }, [quest, generatedOverride]);

  const baseValidConfig = useMemo<QuestGameConfig | null>(() => {
    if (!quest) return null;
    if (generatedOverride && generatedOverride.questId === quest.id) {
      return {
        ...generatedOverride.config,
        gameMode: selectedGameMode,
      };
    }
    if (!quest.gameConfig) return null;
    const candidate: QuestGameConfig = {
      ...quest.gameConfig,
      questId: quest.gameConfig.questId || quest.id,
      gameMode: selectedGameMode,
    };
    const sanitized = sanitizeGameConfig(candidate);
    return validateGameConfig(sanitized.sanitizedConfig) ? sanitized.sanitizedConfig : null;
  }, [quest, generatedOverride, selectedGameMode]);

  const activeGameConfig = useMemo<QuestGameConfig | null>(() => {
    if (!baseValidConfig) return null;
    return applyQuestionCountToConfig(baseValidConfig, selectedQuestionCount);
  }, [baseValidConfig, selectedQuestionCount]);

  const victoryReport = quest && victoryState?.questId === quest.id ? victoryState : null;

  const handleGenerateFromExcerpt = async (appendExisting = false) => {
    if (!quest) return;
    const trimmed = syllabusExcerpt.trim();
    if (trimmed.length < 20) {
      setGenerationError('Paste at least 20 characters from your actual syllabus notes or lecture outline.');
      return;
    }

    const existingQuestions = appendExisting && baseValidConfig
      ? baseValidConfig.questions
      : [];

    setIsGenerating(true);
    setGenerationError(null);
    const result = await requestTopicGameGeneration({
      topicTitle: quest.title,
      courseName: quest.courseName || quest.courseCode,
      preferredGameMode: selectedGameMode,
      questionCount: selectedQuestionCount,
      syllabusExcerpt: trimmed,
      existingQuestions: existingQuestions.map((q) => q.question),
    });
    setIsGenerating(false);

    if (!result.success || !result.data) {
      setGenerationError(result.error || 'Could not generate syllabus-grounded questions.');
      return;
    }

    const seen = new Set(existingQuestions.map((q) => q.question.trim().toLowerCase()));
    const freshQuestions = result.data.questions.filter(
      (q) => !seen.has(q.question.trim().toLowerCase())
    );
    const combinedQuestions = appendExisting
      ? [...existingQuestions, ...freshQuestions]
      : result.data.questions;

    const withId: QuestGameConfig = {
      ...result.data,
      questId: quest.id,
      gameMode: selectedGameMode,
      questions: combinedQuestions,
    };
    const check = sanitizeGameConfig(withId);
    if (!validateGameConfig(check.sanitizedConfig)) {
      setGenerationError(
        check.errors[0] || 'Generated questions failed validation. Provide more specific syllabus text.'
      );
      return;
    }

    if (quest.kind === 'topic') {
      saveTopicGameConfig(quest.id, check.sanitizedConfig);
    } else {
      saveMilestoneGameConfig(quest.id, check.sanitizedConfig);
    }
    setGeneratedOverride({ questId: quest.id, config: check.sanitizedConfig });
    setExpandDrawerQuestId(null);
    if (appendExisting && freshQuestions.length > 0) {
      setRunNonce((n) => n + 1);
    }
  };

  // Called when player clears all syllabus questions in the game
  const handleGameComplete = (score: number) => {
    if (!quest || completingRef.current || victoryReport) return;
    completingRef.current = true;

    const res = completeQuestWithGame(quest.id, quest.kind, {
      gameMode: selectedGameMode,
      score,
    });

    if (quest.isBoss || quest.kind === 'milestone') {
      triggerLevelUpCelebration();
    } else {
      triggerQuestCelebration();
    }

    setVictoryState({
      questId: quest.id,
      score,
      xpEarned: res ? res.xpAwarded : 0,
      alreadyCompleted: res ? res.alreadyCompleted : quest.status === 'completed',
      title: res ? res.title : quest.title,
    });
    completingRef.current = false;
  };

  const resetTransientState = () => {
    setVictoryState(null);
    setGeneratedOverride(null);
    setExpandDrawerQuestId(null);
    setGenerationError(null);
    setRunNonce((n) => n + 1);
  };

  const handleClose = () => {
    resetTransientState();
    onClose();
  };

  const modalStageRef = useRef<HTMLDivElement | null>(null);
  const isQuestActive = isOpen && Boolean(quest);
  const isFullscreenGameplay =
    isOpen &&
    Boolean(quest) &&
    Boolean(activeGameConfig) &&
    !victoryReport &&
    expandDrawerQuestId !== quest?.id;

  const requestStageFullscreen = () => {
    const el = modalStageRef.current;
    if (!el || typeof el.requestFullscreen !== 'function') return;
    if (typeof document !== 'undefined' && document.fullscreenElement === el) return;
    void el.requestFullscreen().catch(() => {});
  };

  const exitStageFullscreen = () => {
    if (typeof document !== 'undefined' && document.fullscreenElement) {
      void document.exitFullscreen().catch(() => {});
    }
  };

  const exitAndClose = () => {
    exitStageFullscreen();
    handleClose();
  };

  // Pause full-screen ambient background effects while an active 3D game modal is open
  useEffect(() => {
    if (!isQuestActive) return;
    document.body.dataset.pauseEffects = 'true';
    window.dispatchEvent(new Event('syllaborn:effects-pause'));
    return () => {
      delete document.body.dataset.pauseEffects;
      window.dispatchEvent(new Event('syllaborn:effects-pause'));
    };
  }, [isQuestActive]);

  // Enter full-screen stage automatically during gameplay and restore normal layout after completion or exit
  useEffect(() => {
    if (isFullscreenGameplay) {
      requestStageFullscreen();
    } else {
      exitStageFullscreen();
    }
  }, [isFullscreenGameplay]);

  useEffect(() => {
    return () => {
      exitStageFullscreen();
    };
  }, []);

  if (!isOpen || !quest) return null;

  const isBossQuest = quest.isBoss || quest.kind === 'milestone';

  return (
    <div
      ref={modalStageRef}
      className={
        isFullscreenGameplay
          ? 'fixed inset-0 z-[70] w-screen h-dvh p-0 bg-black overflow-hidden'
          : 'fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/92 animate-in fade-in duration-200'
      }
    >
      <div
        className={
          isFullscreenGameplay
            ? 'relative w-full h-full bg-black border-0 rounded-none flex flex-col overflow-hidden'
            : 'relative w-full max-w-5xl h-[92vh] bg-[#100A08] border border-[#F5EBE0]/15 rounded-3xl shadow-2xl flex flex-col overflow-hidden'
        }
      >
        {isFullscreenGameplay ? (
          <button
            type="button"
            onClick={exitAndClose}
            className="absolute top-3 right-3 z-30 px-2.5 py-1.5 rounded-xl bg-black/65 hover:bg-rose-600/85 backdrop-blur-sm text-white/85 hover:text-white border border-white/15 shadow-lg text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer"
            title="Exit Fullscreen Quest"
          >
            <X className="w-4 h-4" />
            <span>Exit</span>
          </button>
        ) : (
          /* Top Control Header */
          <div className="px-5 py-3 bg-[#2F231D] border-b border-[#F5EBE0]/10 flex items-center justify-between flex-wrap gap-2">
            {/* Quest Info */}
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-xl bg-[#17100D] border border-[#D97706]/40 shadow-neu-inset flex items-center justify-center text-[#D97706]">
                {isBossQuest ? <Crown className="w-4 h-4 text-[#FF4655]" /> : <Swords className="w-4 h-4" />}
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded-md bg-[#2A1D16] text-[#D97706] border border-[#D97706]/30 shadow-neu-raised-sm font-bold">
                    {quest.courseCode || 'COURSE'}
                  </span>
                  <h3 className="font-fantasy font-bold text-sm text-[#F5EBE0] truncate max-w-[260px] sm:max-w-md">
                    {quest.title}
                  </h3>
                </div>
                <p className="text-[11px] text-[#D7C8B8]">
                  {quest.courseName} • Reward: +{quest.xpReward} XP
                </p>
              </div>
            </div>

            {/* Mode Switcher & Close Button */}
            <div className="flex items-center gap-2 flex-wrap">
              {!victoryReport && activeGameConfig && (
                <button
                  type="button"
                  onClick={() => {
                    setGenerationError(null);
                    setExpandDrawerQuestId((prev) => (prev === quest.id ? null : quest.id));
                  }}
                  className="px-2.5 py-1.5 rounded-xl bg-[#17100D] hover:bg-[#2A1D16] border border-[#D97706]/35 text-[11px] font-mono font-bold text-[#F5EBE0] flex items-center gap-1.5 transition-all cursor-pointer"
                  title="Add more syllabus-grounded questions to this quest"
                >
                  <PlusCircle className="w-3.5 h-3.5 text-[#D97706]" />
                  <span>{activeGameConfig.questions.length} Qs • Add More</span>
                </button>
              )}

              {!victoryReport && (
                <div
                  className={`px-3 py-1.5 rounded-xl border text-xs font-bold flex items-center gap-1.5 select-none ${
                    selectedGameMode === 'car-game'
                      ? 'bg-cyan-500/15 border-cyan-400/40 text-cyan-300'
                      : 'bg-[#D97706]/20 border-[#D97706]/45 text-[#FDE68A]'
                  }`}
                >
                  {selectedGameMode === 'car-game' ? (
                    <>
                      <Car className="w-3.5 h-3.5 text-cyan-400" />
                      <span>Car Game</span>
                    </>
                  ) : (
                    <>
                      <Flame className="w-3.5 h-3.5 text-[#FF4655]" />
                      <span>Temple Run</span>
                    </>
                  )}
                </div>
              )}

              <button
                type="button"
                onClick={exitAndClose}
                className="p-1.5 rounded-xl text-[#D7C8B8] hover:text-white hover:bg-rose-500/20 hover:border-rose-500/40 border border-[#F5EBE0]/15 shadow-neu-sm transition-all cursor-pointer"
                title="Close Quest"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>
        )}

        {/* Optional Expand Questions Drawer */}
        {!victoryReport && activeGameConfig && expandDrawerQuestId === quest.id && (
          <div className="px-5 py-3 bg-[#17100D] border-b border-[#D97706]/30 flex flex-col gap-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-[#F5EBE0]">
                Expand &ldquo;{quest.title}&rdquo; with More Syllabus Questions
              </span>
              <span className="text-[11px] font-mono text-[#A89A8E]">
                {baseValidConfig?.questions.length || activeGameConfig.questions.length} saved • Playing {selectedQuestionCount} Qs (5–20)
              </span>
            </div>
            <QuestionCountPicker
              variant="compact"
              tone="warm"
              label="Questions"
              value={selectedQuestionCount}
              onChange={(next) => updateSettings({ preferredQuestionCount: next })}
            />
            <div className="flex flex-col sm:flex-row gap-2">
              <textarea
                rows={2}
                value={syllabusExcerpt}
                onChange={(e) => setSyllabusExcerpt(e.target.value)}
                placeholder="Paste additional lecture notes, textbook headings, or syllabus details for this topic..."
                className="flex-1 px-3 py-2 rounded-xl bg-[#100A08] border border-[#F5EBE0]/15 text-xs text-[#F5EBE0] placeholder-[#A89A8E] focus:outline-none focus:border-[#D97706]"
              />
              <div className="flex sm:flex-col gap-2 justify-end shrink-0">
                <button
                  type="button"
                  disabled={isGenerating}
                  onClick={() => handleGenerateFromExcerpt(true)}
                  className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-[#D97706] to-[#B45309] hover:from-[#B45309] hover:to-[#92400E] disabled:opacity-60 text-[#F5EBE0] text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  {isGenerating ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Generating...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Generate &amp; Append</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setExpandDrawerQuestId(null)}
                  className="px-3 py-1.5 rounded-xl bg-[#2A1D16] hover:bg-[#3A281E] text-[#D7C8B8] text-[11px] font-bold cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </div>
            {generationError && (
              <p className="text-xs text-rose-300 bg-rose-500/10 border border-rose-500/30 rounded-lg px-3 py-1.5">
                {generationError}
              </p>
            )}
          </div>
        )}

        {/* Game Render Body */}
        <div className="flex-1 bg-black relative w-full h-full overflow-hidden flex flex-col">
          {victoryReport ? (
            /* Victory / Mission Accomplished Fanfare Card */
            <div className="flex-1 flex items-center justify-center p-6 bg-gradient-to-b from-[#100A08] to-[#1A100B]">
              <div className="max-w-md w-full bg-[#2A1D16] border border-[#D97706]/40 rounded-3xl p-8 text-center space-y-6 shadow-2xl animate-in zoom-in-95 duration-200">
                <div className="w-20 h-20 mx-auto rounded-3xl bg-[#17100D] border-2 border-[#D97706] shadow-neo-amber flex items-center justify-center text-[#D97706]">
                  <Trophy className="w-10 h-10 animate-bounce" />
                </div>

                <div className="space-y-2">
                  <span className="text-xs font-mono font-bold tracking-widest text-[#D97706] uppercase">
                    Quest Conquered
                  </span>
                  <h2 className="font-fantasy font-black text-2xl text-[#F5EBE0]">
                    {victoryReport.title}
                  </h2>
                  <p className="text-xs text-[#D7C8B8]">
                    {victoryReport.alreadyCompleted
                      ? 'Practice Run Complete! Great revision of this syllabus topic.'
                      : 'Knowledge Verified! Your academic power has grown.'}
                  </p>
                </div>

                <div className="p-4 rounded-2xl bg-[#17100D] border border-[#F5EBE0]/10 flex items-center justify-around">
                  <div>
                    <span className="text-[10px] text-[#A89A8E] block uppercase font-tech">Score</span>
                    <span className="font-mono text-xl font-bold text-[#F5EBE0]">
                      {victoryReport.score}
                    </span>
                  </div>
                  <div className="h-8 w-px bg-[#F5EBE0]/10" />
                  <div>
                    <span className="text-[10px] text-[#A89A8E] block uppercase font-tech">Reward</span>
                    <span className="font-mono text-xl font-black text-[#D97706] flex items-center gap-1 justify-center">
                      <Sparkles className="w-4 h-4 text-[#D97706]" />
                      +{victoryReport.xpEarned} XP
                    </span>
                  </div>
                </div>

                <div className="flex justify-center pt-1">
                  <QuestionCountPicker
                    variant="compact"
                    tone="warm"
                    label="Next Run Qs"
                    value={selectedQuestionCount}
                    onChange={(next) => updateSettings({ preferredQuestionCount: next })}
                  />
                </div>

                <div className="flex items-center gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      setVictoryState(null);
                      setRunNonce((n) => n + 1);
                      requestStageFullscreen();
                    }}
                    className="flex-1 py-3 rounded-2xl bg-[#17100D] hover:bg-[#2F231D] text-[#F5EBE0] border border-[#F5EBE0]/15 font-fantasy font-bold text-sm transition-all cursor-pointer"
                  >
                    Play Again
                  </button>
                  <button
                    type="button"
                    onClick={exitAndClose}
                    className="flex-1 py-3 rounded-2xl bg-gradient-to-r from-[#D97706] to-[#B45309] hover:from-[#B45309] hover:to-[#92400E] text-[#F5EBE0] font-fantasy font-bold text-sm shadow-neo-amber transition-all cursor-pointer"
                  >
                    Continue
                  </button>
                </div>
              </div>
            </div>
          ) : activeGameConfig ? (
            selectedGameMode === 'temple-run' ? (
              <TempleRunGame
                key={`tr:${quest.id}:${selectedQuestionCount}:${runNonce}`}
                gameConfig={activeGameConfig}
                onComplete={handleGameComplete}
                courseCode={quest.courseCode}
                courseTitle={quest.courseName}
              />
            ) : (
              <CarGame
                key={`car:${quest.id}:${selectedQuestionCount}:${runNonce}`}
                gameConfig={activeGameConfig}
                onComplete={handleGameComplete}
                courseCode={quest.courseCode}
                courseTitle={quest.courseName}
              />
            )
          ) : (
            <div className="flex-1 flex items-center justify-center p-6 bg-gradient-to-b from-[#100A08] to-[#1A100B] overflow-y-auto">
              <div className="max-w-lg w-full bg-[#2A1D16] border border-rose-500/35 rounded-3xl p-6 sm:p-8 space-y-5 shadow-2xl">
                <div className="flex items-start gap-3">
                  <div className="w-11 h-11 rounded-2xl bg-rose-500/15 border border-rose-500/40 flex items-center justify-center text-rose-400 shrink-0">
                    <AlertTriangle className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-fantasy font-bold text-lg text-[#F5EBE0]">
                      Syllabus Questions Needed Before Playing
                    </h3>
                    <p className="text-xs text-[#D7C8B8] mt-1 leading-relaxed">
                      This quest does not contain valid multiple-choice questions extracted from your syllabus yet. Syllaborn will not substitute generic trivia.
                    </p>
                  </div>
                </div>

                <QuestionCountPicker
                  variant="full"
                  tone="warm"
                  value={selectedQuestionCount}
                  onChange={(next) => updateSettings({ preferredQuestionCount: next })}
                />

                <div className="space-y-2">
                  <label className="text-xs font-medium text-[#D7C8B8] block">
                    Paste Syllabus Section / Reading Notes for &ldquo;{quest.title}&rdquo;
                  </label>
                  <textarea
                    rows={4}
                    value={syllabusExcerpt}
                    onChange={(e) => setSyllabusExcerpt(e.target.value)}
                    placeholder="Paste lecture topics, key concepts, definitions, or exam requirements from your real syllabus..."
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#17100D] border border-[#F5EBE0]/15 text-sm text-[#F5EBE0] placeholder-[#A89A8E] focus:outline-none focus:border-[#D97706]"
                  />
                </div>

                {generationError && (
                  <p className="text-xs text-rose-300 bg-rose-500/10 border border-rose-500/30 rounded-xl px-3 py-2">
                    {generationError}
                  </p>
                )}

                <div className="flex items-center justify-end gap-3 pt-1">
                  <button
                    type="button"
                    onClick={handleClose}
                    className="px-4 py-2.5 rounded-xl bg-[#17100D] hover:bg-[#2F231D] text-[#D7C8B8] border border-[#F5EBE0]/15 text-xs font-bold cursor-pointer"
                  >
                    Close
                  </button>
                  <button
                    type="button"
                    disabled={isGenerating}
                    onClick={() => handleGenerateFromExcerpt(false)}
                    className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#D97706] to-[#B45309] hover:from-[#B45309] hover:to-[#92400E] disabled:opacity-60 text-[#F5EBE0] text-xs font-bold flex items-center gap-2 cursor-pointer"
                  >
                    {isGenerating ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Generating Questions...</span>
                      </>
                    ) : (
                      <>
                        <Sparkles className="w-4 h-4" />
                        <span>Generate Questions with AI</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
