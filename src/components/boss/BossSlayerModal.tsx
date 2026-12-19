import React, { useMemo, useRef, useState } from 'react';
import { X, Swords, Car, Flame, AlertTriangle, Sparkles, Loader2, Trophy } from 'lucide-react';
import { Course, GameMode, Milestone, QuestGameConfig } from '../../types';
import { useSyllaborn } from '../../hooks/useSyllaborn';
import { CarGame } from '../game/CarGame';
import { TempleRunGame } from '../game/TempleRunGame';
import { QuestionCountPicker } from '../game/QuestionCountPicker';
import {
  applyQuestionCountToConfig,
  clampQuestionCount,
  normalizeGameMode,
  sanitizeGameConfig,
  validateGameConfig,
} from '../../lib/game-generator';
import { requestTopicGameGeneration } from '../../services/ai-client.service';
import { triggerLevelUpCelebration } from '../../lib/celebration';

interface BossSlayerModalProps {
  isOpen: boolean;
  onClose: () => void;
  selectedBoss?: Milestone | null;
  selectedCourse?: Course | null;
}

interface BossVictoryState {
  bossId: string;
  score: number;
  xpEarned: number;
  alreadyCompleted: boolean;
  title: string;
}

export const BossSlayerModal: React.FC<BossSlayerModalProps> = ({
  isOpen,
  onClose,
  selectedBoss,
  selectedCourse,
}) => {
  const { settings, updateSettings, completeQuestWithGame, saveMilestoneGameConfig } = useSyllaborn();
  const selectedQuestionCount = clampQuestionCount(settings.preferredQuestionCount);
  const [generatedOverride, setGeneratedOverride] = useState<{
    bossId: string;
    config: QuestGameConfig;
  } | null>(null);
  const [modeOverride, setModeOverride] = useState<{
    bossId: string;
    mode: GameMode;
  } | null>(null);
  const [victoryState, setVictoryState] = useState<BossVictoryState | null>(null);
  const [runNonce, setRunNonce] = useState(0);
  const [syllabusExcerpt, setSyllabusExcerpt] = useState('');
  const [generationError, setGenerationError] = useState<string | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const completingRef = useRef(false);

  const selectedGameMode = useMemo<GameMode>(() => {
    if (!selectedBoss) return 'temple-run';
    if (modeOverride && modeOverride.bossId === selectedBoss.id) {
      return modeOverride.mode;
    }
    if (generatedOverride && generatedOverride.bossId === selectedBoss.id) {
      return generatedOverride.config.gameMode;
    }
    return normalizeGameMode(selectedBoss.gameConfig?.gameMode) || 'temple-run';
  }, [selectedBoss, modeOverride, generatedOverride]);

  // Prepare validated game configuration for the Boss encounter (never synthesize generic fallback)
  const bossGameConfig: QuestGameConfig | null = useMemo(() => {
    if (!selectedBoss) return null;
    if (generatedOverride && generatedOverride.bossId === selectedBoss.id) {
      return applyQuestionCountToConfig(
        {
          ...generatedOverride.config,
          gameMode: selectedGameMode,
        },
        selectedQuestionCount
      );
    }
    if (!selectedBoss.gameConfig) return null;
    const candidate: QuestGameConfig = {
      ...selectedBoss.gameConfig,
      questId: selectedBoss.gameConfig.questId || selectedBoss.id,
      gameMode: selectedGameMode,
    };
    const sanitized = sanitizeGameConfig(candidate);
    return validateGameConfig(sanitized.sanitizedConfig)
      ? applyQuestionCountToConfig(sanitized.sanitizedConfig, selectedQuestionCount)
      : null;
  }, [selectedBoss, generatedOverride, selectedGameMode, selectedQuestionCount]);

  const handleModeChange = (nextMode: GameMode) => {
    if (!selectedBoss || nextMode === selectedGameMode) return;
    setModeOverride({ bossId: selectedBoss.id, mode: nextMode });
    setRunNonce((n) => n + 1);
    if (bossGameConfig) {
      saveMilestoneGameConfig(selectedBoss.id, {
        ...bossGameConfig,
        gameMode: nextMode,
      });
    }
  };

  const activeVictory = selectedBoss && victoryState?.bossId === selectedBoss.id ? victoryState : null;

  const handleGenerateBossQuestions = async () => {
    if (!selectedBoss) return;
    const trimmed = syllabusExcerpt.trim();
    if (trimmed.length < 20) {
      setGenerationError('Paste at least 20 characters from your exam scope or syllabus outline.');
      return;
    }

    setIsGenerating(true);
    setGenerationError(null);
    const result = await requestTopicGameGeneration({
      topicTitle: selectedBoss.title,
      courseName: selectedCourse?.courseName || selectedCourse?.courseCode,
      preferredGameMode: selectedGameMode,
      questionCount: selectedQuestionCount,
      syllabusExcerpt: trimmed,
    });
    setIsGenerating(false);

    if (!result.success || !result.data) {
      setGenerationError(result.error || 'Could not generate syllabus-grounded exam questions.');
      return;
    }

    const withId: QuestGameConfig = {
      ...result.data,
      questId: selectedBoss.id,
      gameMode: selectedGameMode,
    };
    const check = sanitizeGameConfig(withId);
    if (!validateGameConfig(check.sanitizedConfig)) {
      setGenerationError(check.errors[0] || 'Generated questions did not pass validation.');
      return;
    }

    saveMilestoneGameConfig(selectedBoss.id, check.sanitizedConfig);
    setGeneratedOverride({ bossId: selectedBoss.id, config: check.sanitizedConfig });
  };

  const handleGameComplete = (score: number) => {
    if (!selectedBoss || completingRef.current || activeVictory) return;
    completingRef.current = true;

    const res = completeQuestWithGame(selectedBoss.id, 'milestone', {
      gameMode: selectedGameMode,
      score,
    });
    triggerLevelUpCelebration();

    setVictoryState({
      bossId: selectedBoss.id,
      score,
      xpEarned: res ? res.xpAwarded : 0,
      alreadyCompleted: res ? res.alreadyCompleted : selectedBoss.status === 'completed',
      title: res ? res.title : selectedBoss.title,
    });
    completingRef.current = false;
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/85 backdrop-blur-md animate-in fade-in duration-200">
      <div className="relative w-full max-w-5xl h-[92vh] bg-[#1A120E] border border-[#F5EBE0]/15 rounded-3xl shadow-2xl flex flex-col overflow-hidden">
        {/* Top Control Bar with Close Button */}
        <div className="px-4 py-2.5 bg-[#2F231D]/95 border-b border-[#F5EBE0]/10 flex items-center justify-between flex-wrap gap-2">
          <div className="flex items-center gap-2 sm:gap-3">
            <div className="w-8 h-8 rounded-xl bg-rose-500/20 border border-rose-500/40 shadow-neo-sm flex items-center justify-center text-rose-300">
              <Swords className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-fantasy font-black text-sm sm:text-base text-[#F5EBE0] flex items-center gap-1.5">
                  <span>BOSS SLAYER ARENA</span>
                </h3>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-md bg-[#2A1D16] text-[#D97706] border border-[#D97706]/40 shadow-neo-sm font-bold">
                  {selectedCourse?.courseCode || 'ACADEMIC BOSS'}
                </span>
              </div>
              <p className="text-[11px] text-[#D7C8B8] hidden sm:block">
                {selectedBoss?.title
                  ? `Challenging ${selectedBoss.title}${selectedBoss.weightPercent ? ` (${selectedBoss.weightPercent}% Weight)` : ''}`
                  : 'Select an exam boss encounter from your uploaded courses'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {!activeVictory && selectedBoss && (
              <>
                <QuestionCountPicker
                  variant="compact"
                  tone="warm"
                  label="Qns"
                  value={selectedQuestionCount}
                  onChange={(next) => {
                    updateSettings({ preferredQuestionCount: next });
                    setRunNonce((n) => n + 1);
                  }}
                />
                <div className="flex items-center p-1 rounded-xl bg-[#17100D] border border-[#F5EBE0]/15 gap-1">
                <button
                  type="button"
                  onClick={() => handleModeChange('temple-run')}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold flex items-center gap-1 transition-all cursor-pointer ${
                    selectedGameMode === 'temple-run'
                      ? 'bg-gradient-to-r from-[#D97706] to-[#B45309] text-[#F5EBE0]'
                      : 'text-[#D7C8B8] hover:text-white'
                  }`}
                >
                  <Flame className="w-3 h-3" />
                  <span>Temple Run</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleModeChange('car-game')}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold flex items-center gap-1 transition-all cursor-pointer ${
                    selectedGameMode === 'car-game'
                      ? 'bg-gradient-to-r from-cyan-500 to-blue-600 text-[#070918]'
                      : 'text-[#D7C8B8] hover:text-white'
                  }`}
                >
                  <Car className="w-3 h-3" />
                  <span>Car Game</span>
                </button>
              </div>
              </>
            )}
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-xl text-[#D7C8B8] hover:text-white hover:bg-rose-500/20 hover:border-rose-500/40 border border-[#F5EBE0]/15 shadow-neo-sm transition-all cursor-pointer"
              title="Close Arena"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Game Render Body */}
        <div className="flex-1 bg-black relative w-full h-full overflow-hidden flex flex-col">
          {!selectedBoss ? (
            <div className="flex-1 flex items-center justify-center p-6 bg-gradient-to-b from-[#100A08] to-[#1A100B]">
              <div className="max-w-md w-full bg-[#2A1D16] border border-rose-500/35 rounded-3xl p-6 text-center space-y-4">
                <AlertTriangle className="w-9 h-9 text-rose-400 mx-auto" />
                <h3 className="font-fantasy font-bold text-lg text-[#F5EBE0]">No Boss Encounter Selected</h3>
                <p className="text-xs text-[#D7C8B8]">
                  Upload a course syllabus or create an exam milestone first before entering the Boss Slayer Arena.
                </p>
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 rounded-xl bg-[#17100D] text-[#F5EBE0] border border-[#F5EBE0]/15 text-xs font-bold cursor-pointer"
                >
                  Close
                </button>
              </div>
            </div>
          ) : activeVictory ? (
            <div className="flex-1 flex items-center justify-center p-6 bg-gradient-to-b from-[#100A08] to-[#1A100B]">
              <div className="max-w-md w-full bg-[#2A1D16] border border-[#FF4655]/40 rounded-3xl p-8 text-center space-y-6 shadow-2xl">
                <div className="w-20 h-20 mx-auto rounded-3xl bg-[#17100D] border-2 border-[#FF4655] flex items-center justify-center text-[#FF4655]">
                  <Trophy className="w-10 h-10" />
                </div>
                <div className="space-y-2">
                  <span className="text-xs font-mono font-bold tracking-widest text-[#FF4655] uppercase">
                    Raid Boss Vanquished
                  </span>
                  <h2 className="font-fantasy font-black text-2xl text-[#F5EBE0]">{activeVictory.title}</h2>
                  <p className="text-xs text-[#D7C8B8]">
                    {activeVictory.alreadyCompleted
                      ? 'Practice raid complete (0 duplicate XP awarded).'
                      : 'Boss encounter defeated and verified against syllabus exam questions.'}
                  </p>
                </div>
                <div className="p-4 rounded-2xl bg-[#17100D] border border-[#F5EBE0]/10 flex items-center justify-around">
                  <div>
                    <span className="text-[10px] text-[#A89A8E] block uppercase font-tech">Score</span>
                    <span className="font-mono text-xl font-bold text-[#F5EBE0]">{activeVictory.score}</span>
                  </div>
                  <div className="h-8 w-px bg-[#F5EBE0]/10" />
                  <div>
                    <span className="text-[10px] text-[#A89A8E] block uppercase font-tech">Reward</span>
                    <span className="font-mono text-xl font-black text-[#D97706]">+{activeVictory.xpEarned} XP</span>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setVictoryState(null);
                      setRunNonce((n) => n + 1);
                    }}
                    className="flex-1 py-3 rounded-2xl bg-[#17100D] hover:bg-[#2F231D] text-[#F5EBE0] border border-[#F5EBE0]/15 font-fantasy font-bold text-sm cursor-pointer"
                  >
                    Rematch
                  </button>
                  <button
                    type="button"
                    onClick={onClose}
                    className="flex-1 py-3 rounded-2xl bg-gradient-to-r from-[#D97706] to-[#B45309] text-[#F5EBE0] font-fantasy font-bold text-sm cursor-pointer"
                  >
                    Return
                  </button>
                </div>
              </div>
            </div>
          ) : bossGameConfig ? (
            selectedGameMode === 'temple-run' ? (
              <TempleRunGame
                key={`tr:${selectedBoss.id}:${selectedQuestionCount}:${runNonce}`}
                gameConfig={bossGameConfig}
                onComplete={handleGameComplete}
                courseCode={selectedCourse?.courseCode}
                courseTitle={selectedCourse?.courseName}
              />
            ) : (
              <CarGame
                key={`car:${selectedBoss.id}:${selectedQuestionCount}:${runNonce}`}
                gameConfig={bossGameConfig}
                onComplete={handleGameComplete}
                courseCode={selectedCourse?.courseCode}
                courseTitle={selectedCourse?.courseName}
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
                      Exam Questions Required for Boss Encounter
                    </h3>
                    <p className="text-xs text-[#D7C8B8] mt-1 leading-relaxed">
                      &ldquo;{selectedBoss.title}&rdquo; has no validated syllabus questions yet. Paste exam coverage details below to generate real questions from your syllabus.
                    </p>
                  </div>
                </div>

                <QuestionCountPicker
                  variant="full"
                  tone="warm"
                  value={selectedQuestionCount}
                  onChange={(next) => updateSettings({ preferredQuestionCount: next })}
                />

                <textarea
                  rows={4}
                  value={syllabusExcerpt}
                  onChange={(e) => setSyllabusExcerpt(e.target.value)}
                  placeholder="Paste the exam topics, readings, or syllabus description for this assessment..."
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#17100D] border border-[#F5EBE0]/15 text-sm text-[#F5EBE0] placeholder-[#A89A8E] focus:outline-none focus:border-[#D97706]"
                />

                {generationError && (
                  <p className="text-xs text-rose-300 bg-rose-500/10 border border-rose-500/30 rounded-xl px-3 py-2">
                    {generationError}
                  </p>
                )}

                <div className="flex items-center justify-end gap-3">
                  <button
                    type="button"
                    onClick={onClose}
                    className="px-4 py-2.5 rounded-xl bg-[#17100D] text-[#D7C8B8] border border-[#F5EBE0]/15 text-xs font-bold cursor-pointer"
                  >
                    Close
                  </button>
                  <button
                    type="button"
                    disabled={isGenerating}
                    onClick={handleGenerateBossQuestions}
                    className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#D97706] to-[#B45309] disabled:opacity-60 text-[#F5EBE0] text-xs font-bold flex items-center gap-2 cursor-pointer"
                  >
                    {isGenerating ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Generating...</span>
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
