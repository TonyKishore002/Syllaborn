import React, { useState, useEffect } from 'react';
import {
  X,
  Swords,
  Sparkles,
  Trophy,
  Crown,
  Car,
} from 'lucide-react';
import { GameMode, QuestGameConfig } from '../../types';
import { useSyllaborn } from '../../hooks/useSyllaborn';
import { CarGame } from './CarGame';
import { generateFallbackGameConfig } from '../../lib/game-generator';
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

export const PlayQuestModal: React.FC<PlayQuestModalProps> = ({
  isOpen,
  onClose,
  quest,
}) => {
  const { completeQuestWithGame, saveTopicGameConfig, saveMilestoneGameConfig } = useSyllaborn();

  const [activeGameConfig, setActiveGameConfig] = useState<QuestGameConfig | null>(null);
  const [victoryReport, setVictoryReport] = useState<{
    score: number;
    xpEarned: number;
    alreadyCompleted: boolean;
    title: string;
  } | null>(null);

  // Initialize game configuration when modal opens with a quest
  useEffect(() => {
    if (!quest) return;
    setVictoryReport(null);

    const initialMode: GameMode = 'car-game';

    // Ensure valid gameConfig exists
    if (quest.gameConfig && quest.gameConfig.questions && quest.gameConfig.questions.length > 0) {
      setActiveGameConfig({
        ...quest.gameConfig,
        gameMode: initialMode,
      });
    } else {
      const generated = generateFallbackGameConfig(
        quest.title,
        quest.courseName || quest.courseCode,
        initialMode
      );
      setActiveGameConfig(generated);

      // Persist generated game config so it stays saved
      if (quest.kind === 'topic') {
        saveTopicGameConfig(quest.id, generated);
      } else {
        saveMilestoneGameConfig(quest.id, generated);
      }
    }
  }, [quest, saveTopicGameConfig, saveMilestoneGameConfig]);

  // Called when player clears the game
  const handleGameComplete = (score: number) => {
    if (!quest) return;

    const res = completeQuestWithGame(quest.id, quest.kind, {
      gameMode: 'car-game',
      score,
    });

    if (quest.isBoss || quest.kind === 'milestone') {
      triggerLevelUpCelebration();
    } else {
      triggerQuestCelebration();
    }

    setVictoryReport({
      score,
      xpEarned: res ? res.xpAwarded : quest.xpReward,
      alreadyCompleted: res ? res.alreadyCompleted : quest.status === 'completed',
      title: res ? res.title : quest.title,
    });
  };

  if (!isOpen || !quest) return null;

  const isBossQuest = quest.isBoss || quest.kind === 'milestone';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/85 backdrop-blur-md animate-in fade-in duration-200">
      <div className="relative w-full max-w-5xl h-[92vh] bg-[#100A08] border border-[#F5EBE0]/15 rounded-3xl shadow-2xl flex flex-col overflow-hidden">
        {/* Top Control Header */}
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

          {/* Mode Badge & Close Button */}
          <div className="flex items-center gap-2">
            {!victoryReport && (
              <div className="px-3 py-1.5 rounded-lg bg-gradient-to-r from-[#D97706] to-[#B45309] text-[#F5EBE0] border border-[#F5EBE0]/20 shadow-neo-amber font-bold flex items-center gap-1.5 text-xs">
                <Car className="w-3.5 h-3.5 text-[#F5EBE0]" />
                <span>Neon Racer Arcade</span>
              </div>
            )}

            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-xl text-[#D7C8B8] hover:text-white hover:bg-rose-500/20 hover:border-rose-500/40 border border-[#F5EBE0]/15 shadow-neu-sm transition-all cursor-pointer"
              title="Close Quest"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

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

                <div className="flex items-center gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setVictoryReport(null)}
                    className="flex-1 py-3 rounded-2xl bg-[#17100D] hover:bg-[#2F231D] text-[#F5EBE0] border border-[#F5EBE0]/15 font-fantasy font-bold text-sm transition-all cursor-pointer"
                  >
                    Play Again
                  </button>
                  <button
                    type="button"
                    onClick={onClose}
                    className="flex-1 py-3 rounded-2xl bg-gradient-to-r from-[#D97706] to-[#B45309] hover:from-[#B45309] hover:to-[#92400E] text-[#F5EBE0] font-fantasy font-bold text-sm shadow-neo-amber transition-all cursor-pointer"
                  >
                    Continue
                  </button>
                </div>
              </div>
            </div>
          ) : activeGameConfig ? (
            <CarGame
              gameConfig={activeGameConfig}
              onComplete={handleGameComplete}
              courseCode={quest.courseCode}
              courseTitle={quest.courseName}
            />
          ) : null}
        </div>
      </div>
    </div>
  );
};
