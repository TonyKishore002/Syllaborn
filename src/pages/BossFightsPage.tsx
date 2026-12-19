import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ShieldAlert,
  Swords,
  CheckCircle2,
  FileUp,
  Sparkles,
  Crown,
  Heart,
  Gamepad2,
} from 'lucide-react';
import { ProgressBar } from '../components/ui/ProgressBar';
import { EmptyState } from '../components/ui/EmptyState';
import { SyllabusUploadModal } from '../components/syllabus/SyllabusUploadModal';
import { BossSlayerModal } from '../components/boss/BossSlayerModal';
import { QuestionCountPicker } from '../components/game/QuestionCountPicker';
import { clampQuestionCount } from '../lib/game-generator';
import { useSyllaborn } from '../hooks/useSyllaborn';
import { Course, Milestone } from '../types';

export const BossFightsPage: React.FC = () => {
  const navigate = useNavigate();
  const { courses, milestones, settings, updateSettings } = useSyllaborn();
  const selectedQuestionCount = clampQuestionCount(settings.preferredQuestionCount);

  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
  const [isArenaOpen, setIsArenaOpen] = useState(false);
  const [activeArenaBoss, setActiveArenaBoss] = useState<Milestone | null>(null);
  const [activeArenaCourse, setActiveArenaCourse] = useState<Course | null>(null);

  const handleLaunchArena = (boss: Milestone | null, course: Course | null) => {
    setActiveArenaBoss(boss);
    setActiveArenaCourse(course);
    setIsArenaOpen(true);
  };

  // Identify all high-stakes assessments (midterms, finals, weight >= 15%, or boss category)
  const bossAssessments = useMemo(() => {
    const list = milestones.filter(
      (m) =>
        m.difficultyCategory === 'boss_fight' ||
        m.difficultyCategory === 'final_raid' ||
        m.milestoneType === 'midterm' ||
        m.milestoneType === 'final_exam' ||
        (m.weightPercent && m.weightPercent >= 15)
    );

    // Sort: pending first, then by earliest due date
    return list.sort((a, b) => {
      if (a.status !== b.status) return a.status === 'pending' ? -1 : 1;
      if (!a.dueDate) return 1;
      if (!b.dueDate) return -1;
      return a.dueDate.localeCompare(b.dueDate);
    });
  }, [milestones]);

  return (
    <div className="space-y-6 w-full mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <ShieldAlert className="w-6 h-6 text-[#FF4655]" />
            <h1 className="text-2xl sm:text-3xl font-gaming font-black text-[#F5EBE0] tracking-wide uppercase">
              Raid Boss Encounters // First Strike
            </h1>
            <span className="text-xs font-tech font-black px-3 py-0.5 rounded bg-[#140C0E] text-[#FF4655] border border-red-500/40 shadow-[0_0_12px_rgba(255,70,85,0.4)]">
              {bossAssessments.filter((b) => b.status === 'pending').length} Upcoming
            </span>
          </div>
          <p className="text-xs text-[#BCAAA4] mt-1 font-tech">
            // VALORANT FIRST STRIKE: High-stakes exams and finals visualized as massive raid bosses.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <QuestionCountPicker
            variant="compact"
            tone="valorant"
            label="Qns (5–20)"
            value={selectedQuestionCount}
            onChange={(next) => updateSettings({ preferredQuestionCount: next })}
          />
          <button
            type="button"
            disabled={bossAssessments.length === 0}
            onClick={() => {
              const firstBoss = bossAssessments[0] || null;
              const bossCourse = firstBoss ? courses.find((c) => c.id === firstBoss.courseId) || null : null;
              handleLaunchArena(firstBoss, bossCourse);
            }}
            className="btn-valorant-primary text-xs py-2 px-4 disabled:opacity-50 disabled:cursor-not-allowed"
            title={
              bossAssessments.length === 0
                ? 'Upload a course syllabus or create an exam assessment first'
                : 'Launch Boss Slayer Arena'
            }
          >
            <Crown className="w-4 h-4 mr-1 text-white" />
            <span>PLAY BOSS SLAYER ARENA</span>
          </button>
          <button
            type="button"
            onClick={() => setIsUploadModalOpen(true)}
            className="btn-valorant-outline text-xs py-2 px-3.5"
          >
            <FileUp className="w-4 h-4 mr-1 text-[#FF4655]" />
            <span>Upload Syllabus</span>
          </button>
        </div>
      </div>

      {/* Game Mechanic Banner */}
      <div className="p-5 rounded-2xl bg-[#0F0A0C]/90 border border-red-500/25 flex items-start gap-3.5 border-l-4 border-l-[#FF4655]">
        <Sparkles className="w-5 h-5 text-[#FF4655] shrink-0 mt-0.5" />
        <div className="text-xs text-[#D7C8B8] leading-relaxed font-tech">
          <span className="font-black text-[#FF4655] block mb-0.5 font-gaming uppercase tracking-wider text-sm">
            // HOW BOSS BATTLES WORK:
          </span>
          "Complete your preparation quests to reduce the boss's HP."
          Every regular study mission you conquer weakens the boss before exam day.
          Boss HP directly reflects the grading weight percentage from your syllabus.
        </div>
      </div>

      {/* Boss Cards List */}
      {courses.length === 0 ? (
        <EmptyState
          icon={<ShieldAlert className="w-8 h-8 text-rose-400" />}
          title="No Boss Encounters Yet"
          description="Upload your university syllabus PDF to automatically identify midterms, finals, and major exams as boss fights."
          actionLabel="Upload Syllabus PDF"
          onAction={() => setIsUploadModalOpen(true)}
        />
      ) : bossAssessments.length === 0 ? (
        <div className="p-12 text-center rounded-2xl bg-[#0F0A0C] border border-red-500/20 space-y-2">
          <p className="text-[#F5EBE0] font-gaming text-base font-bold uppercase">
            No Boss Fights Scheduled Yet!
          </p>
          <p className="text-xs text-[#BCAAA4] max-w-md mx-auto font-tech">
            Your uploaded courses don't have midterms or finals scheduled yet. When exams are added or detected in your syllabi, they will appear here with custom health bars.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {bossAssessments.map((boss) => {
            const course = courses.find((c) => c.id === boss.courseId);
            const isFinal =
              boss.difficultyCategory === 'final_raid' || boss.milestoneType === 'final_exam';

            // Real grading weight
            const hasWeight = boss.weightPercent !== null && boss.weightPercent !== undefined && !isNaN(boss.weightPercent);
            const maxHp = hasWeight ? Math.round(boss.weightPercent! * 10) : 200;

            // Course preparation progress
            const courseQuests = milestones.filter((m) => m.courseId === boss.courseId);
            const completedCourseQuests = courseQuests.filter((m) => m.status === 'completed');
            const prepRatio =
              courseQuests.length > 0
                ? completedCourseQuests.length / courseQuests.length
                : 0;

            const isDefeated = boss.status === 'completed';
            const currentHp = isDefeated ? 0 : Math.max(0, Math.round(maxHp * (1 - prepRatio)));
            const prepPercent = Math.round(prepRatio * 100);

            return (
              <div
                key={boss.id}
                className={`p-6 rounded-2xl bg-[#0F0A0C]/90 border border-red-500/25 hover:border-[#FF4655] space-y-4 shadow-xl transition-all ${isDefeated ? 'opacity-80' : ''
                  }`}
              >
                {/* Boss Header */}
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3.5">
                    {/* Boss Avatar Dial */}
                    <div className="w-16 h-16 rounded-xl bg-[#180A0D] border border-red-500/40 p-1 flex items-center justify-center shrink-0 shadow-[0_0_15px_rgba(255,70,85,0.3)]">
                      <div
                        className={`w-full h-full rounded-lg bg-[#0B0608] flex items-center justify-center text-2xl border ${isDefeated
                            ? 'border-emerald-500/40 text-emerald-200'
                            : isFinal
                              ? 'border-red-500 text-red-200 shadow-[0_0_15px_rgba(255,70,85,0.7)]'
                              : 'border-[#FF4655]/40 text-[#FF4655]'
                          }`}
                      >
                        {isDefeated ? '🏆' : isFinal ? '👑' : '🐉'}
                      </div>
                    </div>

                    <div>
                      <div className="flex items-center gap-2 mb-0.5 flex-wrap">
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0 border border-white/20"
                          style={{ backgroundColor: course?.color || '#FF4655' }}
                        />
                        <span className="text-[11px] font-tech font-bold text-[#FF4655]">
                          {course?.courseCode || 'SECTOR'}
                        </span>
                        <span
                          className={`text-[9px] uppercase font-tech font-bold px-2 py-0.5 rounded border ${isFinal
                              ? 'bg-rose-500/20 text-rose-300 border-rose-500/40'
                              : 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                            }`}
                        >
                          {isFinal ? 'Final Raid Boss' : 'Major Exam Boss'}
                        </span>
                      </div>

                      <h3 className="font-gaming font-bold text-base text-[#F5EBE0]">
                        {boss.title}
                      </h3>
                    </div>
                  </div>

                  <span className={`px-2.5 py-0.5 rounded text-[10px] font-tech font-bold uppercase border ${isDefeated
                      ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                      : 'bg-rose-500/20 text-rose-300 border-rose-500/40'
                    }`}>
                    {isDefeated ? 'Defeated' : boss.dueDate ? boss.dueDate : 'Date TBA'}
                  </span>
                </div>

                {/* Course Name */}
                <p className="text-xs text-[#FF4655] font-tech font-bold">
                  Sector: {course?.courseName || 'University Course'}
                </p>

                {/* Health Bar Section */}
                <div className="space-y-2 p-4 rounded-xl bg-[#140C0E] border border-white/08">
                  <div className="flex justify-between items-baseline text-xs">
                    <span className="font-gaming font-black flex items-center gap-1.5 text-rose-400">
                      <Heart className="w-3.5 h-3.5 text-rose-400 fill-rose-400" />
                      <span>Boss Health:</span>
                      <span className="font-tech text-[#F5EBE0] font-black">
                        {currentHp} / {maxHp} HP
                      </span>
                    </span>

                    <span className="font-tech text-[11px] text-[#FF4655] font-black">
                      Preparation: {prepPercent}%
                    </span>
                  </div>

                  <ProgressBar
                    value={maxHp - currentHp}
                    max={maxHp}
                    size="md"
                    variant="boss_hp"
                  />

                  <div className="flex justify-between items-center text-[10px] text-[#D7C8B8] font-tech font-bold pt-0.5">
                    <span>
                      {hasWeight
                        ? `Grading Weight: ${boss.weightPercent}% of course`
                        : 'Grading weight not specified (default 200 HP)'}
                    </span>
                    <span>
                      {completedCourseQuests.length} / {courseQuests.length} prep quests
                    </span>
                  </div>
                </div>

                {/* Bottom Actions */}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-2.5 border-t border-white/10">
                  <button
                    type="button"
                    onClick={() => handleLaunchArena(boss, course || null)}
                    className="px-4 py-2 rounded-lg bg-[#FF4655] hover:bg-[#FF5E6D] text-white font-gaming font-black text-xs uppercase tracking-wider shadow-[0_0_14px_rgba(255,70,85,0.6)] transition-all flex items-center gap-1.5 active:scale-95"
                  >
                    <Gamepad2 className="w-3.5 h-3.5 text-white" />
                    <span>{isDefeated ? "Replay Boss Arena" : "Fight in Boss Slayer Arena"}</span>
                  </button>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      className="px-3 py-1.5 rounded-lg border border-white/15 bg-white/5 hover:border-[#FF4655] text-[#F5EBE0] text-xs font-tech font-bold transition-all flex items-center gap-1"
                      onClick={() => navigate('/quests')}
                    >
                      <Swords className="w-3.5 h-3.5 text-[#FF4655]" />
                      <span>Prep Quests</span>
                    </button>

                    {isDefeated && (
                      <span className="flex items-center gap-1.5 px-3 py-1 rounded text-xs font-tech font-black bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Defeated ✓</span>
                      </span>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}


      {/* Syllabus Upload Modal */}
      <SyllabusUploadModal
        isOpen={isUploadModalOpen}
        onClose={() => setIsUploadModalOpen(false)}
      />

      {/* Boss Slayer Interactive RPG Combat Modal */}
      <BossSlayerModal
        isOpen={isArenaOpen}
        onClose={() => setIsArenaOpen(false)}
        selectedBoss={activeArenaBoss}
        selectedCourse={activeArenaCourse}
      />
    </div>
  );
};
