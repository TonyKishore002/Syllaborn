import React, { useMemo } from 'react';
import { X, Swords, Car } from 'lucide-react';
import { Course, Milestone, QuestGameConfig } from '../../types';
import { useSyllaborn } from '../../hooks/useSyllaborn';
import { CarGame } from '../game/CarGame';
import { generateFallbackGameConfig } from '../../lib/game-generator';
import { triggerLevelUpCelebration } from '../../lib/celebration';

interface BossSlayerModalProps {
  isOpen: boolean;
  onClose: () => void;
  selectedBoss?: Milestone | null;
  selectedCourse?: Course | null;
}

export const BossSlayerModal: React.FC<BossSlayerModalProps> = ({
  isOpen,
  onClose,
  selectedBoss,
  selectedCourse,
}) => {
  const { completeQuestWithGame } = useSyllaborn();

  // Prepare game configuration for the Boss encounter
  const bossGameConfig: QuestGameConfig = useMemo(() => {
    if (selectedBoss?.gameConfig && selectedBoss.gameConfig.questions && selectedBoss.gameConfig.questions.length > 0) {
      return {
        ...selectedBoss.gameConfig,
        gameMode: 'car-game',
      };
    }
    return generateFallbackGameConfig(
      selectedBoss?.title || 'Academic Boss Encounter',
      selectedCourse?.courseName || selectedCourse?.courseCode || 'Course Boss',
      'car-game'
    );
  }, [selectedBoss, selectedCourse]);

  const handleGameComplete = (score: number) => {
    if (selectedBoss) {
      completeQuestWithGame(selectedBoss.id, 'milestone', {
        gameMode: 'car-game',
        score,
      });
      triggerLevelUpCelebration();
    }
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
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-md bg-[#17100D] text-cyan-400 border border-cyan-500/40 shadow-neo-sm font-bold flex items-center gap-1">
                  <Car className="w-3 h-3" />
                  <span>Neon Racer</span>
                </span>
              </div>
              <p className="text-[11px] text-[#D7C8B8] hidden sm:block">
                {selectedBoss?.title
                  ? `Challenging ${selectedBoss.title} (${selectedBoss.weightPercent || 30}% Weight)`
                  : 'High-Stakes Examination Raid Boss in Neon Circuit'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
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
          <CarGame
            gameConfig={bossGameConfig}
            onComplete={handleGameComplete}
            courseCode={selectedCourse?.courseCode}
            courseTitle={selectedCourse?.courseName}
          />
        </div>
      </div>
    </div>
  );
};
