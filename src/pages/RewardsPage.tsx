import React, { useMemo } from 'react';
import { Sparkles, Trophy, Flame } from 'lucide-react';
import { Card } from '../components/ui/Card';
import { ProgressBar } from '../components/ui/ProgressBar';
import { useSyllaborn } from '../hooks/useSyllaborn';

export const RewardsPage: React.FC = () => {
  const { profile, levelInfo, data, achievements } = useSyllaborn();

  const xpTransactions = useMemo(() => {
    return [...data.xpTransactions].reverse().slice(0, 8);
  }, [data.xpTransactions]);

  const unlockedAchievementsCount = useMemo(() => {
    return achievements.filter((a) => a.unlockedAt !== null).length;
  }, [achievements]);

  return (
    <div className="space-y-6 w-full mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <Trophy className="w-6 h-6 text-[#FF4655]" />
            <h1 className="text-2xl sm:text-3xl font-gaming font-black text-[#F5EBE0] tracking-wide uppercase">
              Hall of Fame &amp; Trophies
            </h1>
            <span className="text-xs font-tech font-black px-3 py-0.5 rounded bg-[#140C0E] text-[#FF4655] border border-red-500/40 shadow-[0_0_12px_rgba(255,70,85,0.4)]">
              Level {levelInfo.level}
            </span>
          </div>
          <p className="text-xs text-[#BCAAA4] mt-1 font-tech">
            // VALORANT FIRST STRIKE: Complete missions to earn XP, advance rank, and unlock semester trophies.
          </p>
        </div>
      </div>

      {/* Main Level Progress Card */}
      <div className="p-6 sm:p-8 rounded-2xl bg-[#0F0A0C]/90 border border-red-500/25 relative overflow-hidden shadow-2xl">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 relative z-10">
          <div className="flex items-center gap-5">
            {/* Tactical Level Shield */}
            <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-2xl bg-[#180A0D] border border-red-500/40 p-2 flex items-center justify-center shrink-0 shadow-[0_0_20px_rgba(255,70,85,0.35)]">
              <div className="w-full h-full rounded-xl bg-[#0B0608] flex items-center justify-center font-gaming font-black text-4xl text-white">
                <span>{levelInfo.level}</span>
              </div>
            </div>

            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="text-xs font-tech font-black text-[#FF4655] uppercase tracking-widest">
                  // Combatant Rank
                </span>
                <span className="text-white/30">•</span>
                <span className="text-xs text-[#D7C8B8] font-bold font-tech">
                  {profile?.characterName || profile?.displayName || 'Agent'}
                </span>
              </div>

              <h2 className="text-2xl sm:text-3xl font-gaming font-black text-[#F5EBE0] uppercase">
                {levelInfo.levelTitle}
              </h2>

              <p className="text-xs text-[#D7C8B8] mt-1 font-tech">
                Total Career XP: <span className="text-[#FF4655] font-black">{levelInfo.totalXp} XP</span>
              </p>
            </div>
          </div>

          <div className="text-right sm:text-left md:text-right">
            <span className="text-xs text-[#D7C8B8] font-tech font-bold block mb-0.5 uppercase tracking-wider">
              Next Tier Threshold
            </span>
            <span className="font-gaming font-black text-xl text-[#FF4655]">
              Level {levelInfo.level + 1}
            </span>
            <p className="text-[11px] text-[#BCAAA4] font-tech font-bold">
              {levelInfo.xpRequiredForNextLevel - levelInfo.xpInCurrentLevel} XP remaining
            </p>
          </div>
        </div>

        {/* Progress Gauge */}
        <div className="mt-6 pt-5 border-t border-white/10 relative z-10 space-y-2">
          <div className="flex justify-between items-center text-xs font-tech font-bold">
            <span className="text-[#FF4655] font-gaming uppercase tracking-wider">Combat Rank Progression</span>
            <span className="text-[#FF4655]">
              {levelInfo.xpInCurrentLevel} / {levelInfo.xpRequiredForNextLevel} XP ({levelInfo.progressPercent}%)
            </span>
          </div>

          <ProgressBar
            value={levelInfo.xpInCurrentLevel}
            max={levelInfo.xpRequiredForNextLevel}
            size="lg"
            variant="xp"
          />
        </div>
      </div>

      {/* Trophies & Achievements Section */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Trophy className="w-5 h-5 text-[#FF4655]" />
            <h3 className="font-gaming font-black text-xl text-[#F5EBE0] uppercase">
              Semester Achievements
            </h3>
            <span className="text-xs font-tech font-black px-3 py-0.5 rounded bg-[#140C0E] text-[#FF4655] border border-red-500/40">
              {unlockedAchievementsCount} / {achievements.length} Unlocked
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {achievements.map((ach) => {
            const isUnlocked = ach.unlockedAt !== null;

            return (
              <div
                key={ach.id}
                className={`p-5 rounded-2xl bg-[#0F0A0C]/90 border border-red-500/20 hover:border-[#FF4655] flex items-start gap-3.5 shadow-lg transition-all ${
                  isUnlocked ? 'border-red-500/40' : 'opacity-65'
                }`}
              >
                <div
                  className={`w-12 h-12 rounded-xl flex items-center justify-center text-xl shrink-0 border ${
                    isUnlocked
                      ? 'bg-[#180A0D] border-red-500/50 text-[#FF4655] shadow-[0_0_12px_rgba(255,70,85,0.4)]'
                      : 'bg-[#140C0E] text-[#A8988A] border-white/10'
                  }`}
                >
                  {isUnlocked ? ach.icon : '🔒'}
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-1 mb-0.5">
                    <h4 className="font-gaming font-bold text-sm text-[#F5EBE0] truncate">
                      {ach.title}
                    </h4>
                    {isUnlocked ? (
                      <span className="text-[10px] font-tech text-emerald-400 shrink-0 font-bold">
                        ✓ Unlocked
                      </span>
                    ) : (
                      <span className="text-[10px] font-tech text-[#A8988A] shrink-0 font-bold">
                        Locked
                      </span>
                    )}
                  </div>

                  <p className="text-[11px] text-[#BCAAA4] leading-tight font-tech">
                    {ach.description}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* XP Log */}
      <div className="space-y-3">
        <h3 className="font-gaming font-black text-base text-[#F5EBE0] flex items-center gap-2 uppercase">
          <Flame className="w-4 h-4 text-[#FF4655]" />
          <span>Recent Academic XP History</span>
        </h3>

        {xpTransactions.length === 0 ? (
          <div className="p-6 text-center rounded-2xl bg-[#0F0A0C] border border-red-500/20 text-xs text-[#BCAAA4] font-tech">
            No XP transactions recorded yet. Complete your first study quest to earn experience!
          </div>
        ) : (
          <div className="rounded-2xl bg-[#0F0A0C]/90 border border-red-500/20 divide-y divide-white/5 overflow-hidden shadow-lg">
            {xpTransactions.map((tx) => (
              <div
                key={tx.id}
                className="p-3.5 flex items-center justify-between text-xs text-[#F5EBE0]"
              >
                <div className="flex items-center gap-2.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#FF4655] shadow-[0_0_8px_#FF4655]" />
                  <span className="font-tech font-bold">
                    {tx.transactionType === 'milestone_completed'
                      ? 'Quest Successfully Conquered'
                      : 'Bonus Progress Awarded'}
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-tech text-[#FF4655] font-black text-sm">
                    +{tx.amount} XP
                  </span>
                  <span className="text-[10px] text-[#BCAAA4] font-tech">
                    {new Date(tx.createdAt).toLocaleDateString()}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

    </div>
  );
};
