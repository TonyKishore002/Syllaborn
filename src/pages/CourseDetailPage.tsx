import React, { useState, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Clock,
  Plus,
  FileUp,
  Trash2,
  Edit,
  Swords,
  Sparkles,
  Percent,
  Gamepad2,
  RotateCcw,
} from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { ProgressBar } from '../components/ui/ProgressBar';
import { MilestoneModal } from '../components/quests/MilestoneModal';
import { CourseModal } from '../components/courses/CourseModal';
import { SyllabusUploadModal } from '../components/syllabus/SyllabusUploadModal';
import { PlayQuestModal, PlayableQuestItem } from '../components/game/PlayQuestModal';
import { QuestionCountPicker } from '../components/game/QuestionCountPicker';
import { clampQuestionCount } from '../lib/game-generator';
import { useSyllaborn } from '../hooks/useSyllaborn';
import { Milestone } from '../types';

export const CourseDetailPage: React.FC = () => {
  const { courseId } = useParams<{ courseId: string }>();
  const navigate = useNavigate();
  const { data, courses, milestones, deleteCourse, settings, updateSettings } = useSyllaborn();
  const selectedQuestionCount = clampQuestionCount(settings.preferredQuestionCount);

  const [selectedMilestone, setSelectedMilestone] = useState<Milestone | null>(null);
  const [isMilestoneModalOpen, setIsMilestoneModalOpen] = useState(false);
  const [isCourseModalOpen, setIsCourseModalOpen] = useState(false);
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
  const [isDeleteConfirmOpen, setIsDeleteConfirmOpen] = useState(false);
  const [isPlayModalOpen, setIsPlayModalOpen] = useState(false);
  const [selectedQuestForPlay, setSelectedQuestForPlay] = useState<PlayableQuestItem | null>(null);

  const course = useMemo(() => courses.find((c) => c.id === courseId), [courses, courseId]);

  const courseMilestones = useMemo(
    () => milestones.filter((m) => m.courseId === courseId),
    [milestones, courseId]
  );

  const gradingCategories = useMemo(
    () => data.gradingCategories.filter((g) => g.courseId === courseId),
    [data.gradingCategories, courseId]
  );

  // Group milestones: routine quests vs boss encounters
  const routineQuests = useMemo(
    () =>
      courseMilestones.filter(
        (m) => m.difficultyCategory !== 'boss_fight' && m.difficultyCategory !== 'final_raid'
      ),
    [courseMilestones]
  );

  const bossEncounters = useMemo(
    () =>
      courseMilestones.filter(
        (m) => m.difficultyCategory === 'boss_fight' || m.difficultyCategory === 'final_raid'
      ),
    [courseMilestones]
  );

  const completedCount = courseMilestones.filter((m) => m.status === 'completed').length;
  const progressPercent =
    courseMilestones.length > 0
      ? Math.round((completedCount / courseMilestones.length) * 100)
      : 0;

  const totalGradingWeight = useMemo(() => {
    return gradingCategories.reduce((acc, c) => acc + c.weightPercent, 0);
  }, [gradingCategories]);

  if (!course) {
    return (
      <div className="text-center py-20 space-y-4">
        <h2 className="text-xl font-fantasy text-[#F5EBE0]">Course Realm Not Found</h2>
        <p className="text-xs text-[#BCAAA4]">
          This course may have been removed or does not exist.
        </p>
        <Button variant="primary" onClick={() => navigate('/courses')}>
          Return to Courses
        </Button>
      </div>
    );
  }

  const handlePlayMilestone = (e: React.MouseEvent, milestone: Milestone, isBoss = false) => {
    e.stopPropagation();
    setSelectedQuestForPlay({
      id: milestone.id,
      kind: 'milestone',
      title: milestone.title,
      description: milestone.description || undefined,
      courseId: milestone.courseId,
      courseCode: course?.courseCode,
      courseName: course?.courseName,
      xpReward: milestone.xpReward,
      status: milestone.status,
      gameConfig: milestone.gameConfig,
      bossHp: milestone.bossHp,
      weightPercent: milestone.weightPercent,
      isBoss,
    });
    setIsPlayModalOpen(true);
  };

  const handleDeleteCourse = () => {
    deleteCourse(course.id);
    navigate('/courses');
  };

  return (
    <div className="space-y-8 w-full mx-auto">
      {/* Top Breadcrumb & Controls */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <button
          type="button"
          onClick={() => navigate('/courses')}
          className="inline-flex items-center gap-1.5 text-xs text-[#BCAAA4] hover:text-[#FF4655] transition-colors font-tech uppercase"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>&lt; Back to All Sectors</span>
        </button>

        <div className="flex items-center gap-2">
          <Button variant="ghost" size="sm" onClick={() => setIsCourseModalOpen(true)}>
            <Edit className="w-3.5 h-3.5 mr-1" />
            <span>Edit Sector</span>
          </Button>

          <button
            type="button"
            onClick={() => setIsUploadModalOpen(true)}
            className="btn-valorant-primary text-xs py-1.5 px-3"
          >
            <FileUp className="w-3.5 h-3.5 mr-1 text-white" />
            <span>Upload Syllabus</span>
          </button>

          <Button
            variant="danger"
            size="sm"
            onClick={() => setIsDeleteConfirmOpen(true)}
            title="Delete Sector"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </Button>
        </div>
      </div>

      {/* Course Realm Header Banner */}
      <div className="p-6 sm:p-8 rounded-2xl bg-[#0F0A0C]/90 border border-red-500/25 relative overflow-hidden shadow-2xl">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6 relative z-10">
          <div>
            <div className="flex items-center gap-2.5 mb-2">
              <span
                className="w-3.5 h-3.5 rounded-full border border-white/20"
                style={{ backgroundColor: course.color }}
              />
              <span className="font-tech text-sm font-black text-[#FF4655]">
                {course.courseCode}
              </span>
              {course.semester && (
                <span className="text-xs text-[#D7C8B8] font-tech font-bold">
                  • {course.semester}
                </span>
              )}
            </div>

            <h1 className="text-2xl sm:text-3xl font-gaming font-black text-[#F5EBE0] uppercase">
              {course.courseName}
            </h1>

            {course.instructorName && (
              <p className="text-xs text-[#D7C8B8] mt-1 font-tech font-bold">
                Instructor: {course.instructorName}
              </p>
            )}

            {course.description && (
              <p className="text-xs text-[#BCAAA4] mt-2 max-w-2xl leading-relaxed font-tech">
                {course.description}
              </p>
            )}
          </div>

          <div className="sm:text-right shrink-0">
            <span className="text-xs font-tech font-bold text-[#D7C8B8] uppercase tracking-wider block mb-1">
              Sector Conquest
            </span>
            <div className="text-3xl font-tech font-black text-[#FF4655]">
              {progressPercent}%
            </div>
            <span className="text-[11px] font-tech text-[#BCAAA4] font-bold">
              {completedCount} / {courseMilestones.length} missions completed
            </span>
          </div>
        </div>

        <div className="mt-6 pt-4 border-t border-white/10">
          <ProgressBar value={progressPercent} size="md" variant="cyan" />
        </div>
      </div>

      {/* Grading Structure Box if available */}
      {gradingCategories.length > 0 && (
        <Card className="space-y-3 shadow-neu-raised">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Percent className="w-4 h-4 text-[#D97706]" />
              <h3 className="font-fantasy font-black text-sm text-[#F5EBE0]">
                Syllabus Grading Weights Structure
              </h3>
            </div>
            <span className="text-xs font-mono text-[#D97706] font-black">
              Total Weight: {totalGradingWeight}%
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
            {gradingCategories.map((cat) => (
              <div
                key={cat.id}
                className="p-3.5 rounded-2xl bg-[#17100D] border border-[#F5EBE0]/10 shadow-neu-inset text-xs font-bold"
              >
                <span className="text-[#D7C8B8] block truncate">{cat.name}</span>
                <span className="font-mono text-sm font-black text-[#D97706]">
                  {cat.weightPercent}%
                </span>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Boss Encounters Section */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Swords className="w-5 h-5 text-rose-400" />
            <h2 className="text-xl font-fantasy font-black text-[#F5EBE0]">
              Major Boss Battles ({bossEncounters.length})
            </h2>
          </div>
        </div>

        {bossEncounters.length === 0 ? (
          <div className="p-6 rounded-3xl bg-[#1A120E] border border-[#F5EBE0]/08 shadow-neu-inset-sm text-center text-xs text-[#BCAAA4] font-medium">
            No boss examinations registered for this course yet.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {bossEncounters.map((boss) => (
              <div
                key={boss.id}
                onClick={() => {
                  setSelectedMilestone(boss);
                  setIsMilestoneModalOpen(true);
                }}
                className={`p-5 rounded-3xl border border-[#F5EBE0]/15 fx-liquid-glass-card fx-bevel-emboss hover:fx-drop-shadow hover:border-[#D97706]/50 transition-all cursor-pointer space-y-3 ${
                  boss.status === 'completed'
                    ? 'opacity-80'
                    : ''
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <div
                      className={`w-8 h-8 rounded-full border shadow-neu-raised-sm flex items-center justify-center shrink-0 mt-0.5 text-xs font-black ${
                        boss.status === 'completed'
                          ? 'bg-[#2A1D16] text-[#D97706] border-[#D97706]/40'
                          : 'bg-[#D97706]/25 text-[#D97706] border-[#D97706]/40'
                      }`}
                    >
                      {boss.status === 'completed' ? '✓' : '⚔️'}
                    </div>
                    <div>
                      <span className="text-[10px] font-mono text-[#D97706] uppercase font-black tracking-wider block">
                        {boss.difficultyCategory === 'final_raid' ? 'Final Raid' : 'Boss Fight'}
                      </span>
                      <h4
                        className={`text-sm font-black font-fantasy ${
                          boss.status === 'completed'
                            ? 'line-through text-[#BCAAA4]'
                            : 'text-[#F5EBE0]'
                        }`}
                      >
                        {boss.title}
                      </h4>
                    </div>
                  </div>

                  {boss.bossHp !== null && (
                    <div className="text-right shrink-0">
                      <span className="font-mono text-sm font-black text-rose-400 block">
                        {boss.bossHp} HP
                      </span>
                      <span className="text-[10px] text-[#BCAAA4] font-mono font-bold">
                        {boss.weightPercent}% Weight
                      </span>
                    </div>
                  )}
                </div>

                {boss.bossHp !== null && (
                  <ProgressBar
                    value={boss.status === 'completed' ? 0 : boss.bossHp}
                    max={boss.bossHp}
                    size="sm"
                    variant="boss_hp"
                  />
                )}

                <div className="flex items-center justify-between text-xs text-[#D7C8B8] pt-2.5 border-t border-[#F5EBE0]/10">
                  <span className="flex items-center gap-1.5 font-mono font-bold">
                    <Clock className="w-3.5 h-3.5 text-[#BCAAA4]" />
                    <span>{boss.dueDate || 'Date TBD'}</span>
                  </span>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-[#D97706] font-black mr-1">
                      +{boss.xpReward} XP
                    </span>
                    {boss.status === 'pending' ? (
                      <button
                        type="button"
                        onClick={(e) => handlePlayMilestone(e, boss, true)}
                        className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-2xl fx-liquid-glass-amber fx-bevel-emboss-btn text-white font-fantasy font-black text-xs border border-[#F5EBE0]/20 fx-outer-glow transition-all active:translate-y-0.5"
                      >
                        <Gamepad2 className="w-3.5 h-3.5 text-white" />
                        <span>Fight Boss</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={(e) => handlePlayMilestone(e, boss, true)}
                        className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-2xl fx-liquid-glass-pill hover:bg-[#131a2e] text-[#F5EBE0] text-xs font-black font-fantasy border border-[#F5EBE0]/10 shadow-neu-raised-sm hover:shadow-neu-raised active:shadow-neu-inset-sm transition-all active:translate-y-0.5"
                        title="Replay in practice mode"
                      >
                        <RotateCcw className="w-3.5 h-3.5 text-white" />
                        <span>Replay Battle</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Routine Quests Section */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-[#D97706]" />
            <h2 className="text-xl font-fantasy font-black text-[#F5EBE0]">
              Assignments &amp; Quests ({routineQuests.length})
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <QuestionCountPicker
              variant="compact"
              tone="valorant"
              label="Qns (5–20)"
              value={selectedQuestionCount}
              onChange={(next) => updateSettings({ preferredQuestionCount: next })}
            />
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                setSelectedMilestone(null);
                setIsMilestoneModalOpen(true);
              }}
            >
              <Plus className="w-4 h-4 mr-1 text-[#D97706]" />
              <span>Add Quest</span>
            </Button>
          </div>
        </div>

        {routineQuests.length === 0 ? (
          <div className="p-8 rounded-3xl bg-[#1A120E] border border-[#F5EBE0]/08 shadow-neu-inset-sm text-center text-xs text-[#BCAAA4] font-medium">
            No routine quests recorded. Click "Add Quest" to inscribe an assignment or quiz.
          </div>
        ) : (
          <div className="space-y-2.5">
            {routineQuests.map((quest) => (
              <div
                key={quest.id}
                onClick={() => {
                  setSelectedMilestone(quest);
                  setIsMilestoneModalOpen(true);
                }}
                className={`p-4 rounded-2xl border border-[#F5EBE0]/15 fx-liquid-glass-card hover:border-[#D97706]/40 transition-all cursor-pointer flex items-center justify-between gap-4 ${
                  quest.status === 'completed'
                    ? 'opacity-75'
                    : ''
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className={`w-7 h-7 rounded-full border shadow-neu-raised-sm flex items-center justify-center shrink-0 text-xs font-black ${
                      quest.status === 'completed'
                        ? 'bg-[#2A1D16] text-[#D97706] border-[#D97706]/40'
                        : 'bg-[#1A120E] text-[#D7C8B8] border-white/10'
                    }`}
                  >
                    {quest.status === 'completed' ? '✓' : '🎯'}
                  </div>

                  <div className="min-w-0">
                    <h4
                      className={`text-sm font-bold truncate ${
                        quest.status === 'completed'
                          ? 'line-through text-[#BCAAA4]'
                          : 'text-[#F5EBE0]'
                      }`}
                    >
                      {quest.title}
                    </h4>
                    <div className="flex items-center gap-2 text-[11px] text-[#BCAAA4] mt-0.5 font-mono font-medium">
                      <span className="capitalize">{quest.milestoneType}</span>
                      {quest.weightPercent !== null && (
                        <span>• {quest.weightPercent}% weight</span>
                      )}
                      {quest.sourceExcerpt && (
                        <span className="italic text-[#BCAAA4] truncate max-w-xs">
                          • {quest.sourceExcerpt}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-3 shrink-0 text-right">
                  <div>
                    <span className="text-xs font-mono font-bold text-[#F5EBE0] block">
                      {quest.dueDate || 'TBD'}
                    </span>
                    <span className="text-[10px] font-mono font-black text-[#D97706]">
                      +{quest.xpReward} XP
                    </span>
                  </div>
                  {quest.status === 'pending' ? (
                    <button
                      type="button"
                      onClick={(e) => handlePlayMilestone(e, quest, false)}
                      className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-2xl fx-liquid-glass-amber fx-bevel-emboss-btn text-white font-fantasy font-black text-xs border border-[#F5EBE0]/20 fx-outer-glow transition-all active:translate-y-0.5 group"
                    >
                      <Gamepad2 className="w-3.5 h-3.5 text-white group-hover:scale-110 transition-transform" />
                      <span>Play</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={(e) => handlePlayMilestone(e, quest, false)}
                      className="flex items-center gap-1 px-3.5 py-1.5 rounded-2xl fx-liquid-glass-pill hover:bg-[#131a2e] text-[#F5EBE0] text-xs font-black font-fantasy border border-[#F5EBE0]/10 shadow-neu-raised-sm hover:shadow-neu-raised active:shadow-neu-inset-sm transition-all active:translate-y-0.5"
                      title="Replay in practice mode"
                    >
                      <RotateCcw className="w-3 h-3 text-[#F5EBE0]" />
                      <span>Replay</span>
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Delete Confirmation Modal */}
      {isDeleteConfirmOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-3xl bg-[#2F231D] border border-[#F5EBE0]/10 shadow-neu-raised-lg p-6 space-y-4 text-[#F5EBE0]">
            <h3 className="text-lg font-black font-fantasy text-rose-400">
              Disband Course Realm?
            </h3>
            <p className="text-xs text-[#D7C8B8] leading-relaxed font-medium">
              Are you sure you want to delete <span className="font-bold text-white">"{course.courseName}"</span>? All quests, boss encounters, and grading structures will be removed.
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="ghost" size="sm" onClick={() => setIsDeleteConfirmOpen(false)}>
                Cancel
              </Button>
              <Button variant="danger" size="md" onClick={handleDeleteCourse}>
                Delete Course
              </Button>
            </div>
          </div>
        </div>
      )}


      {/* Modals */}
      <MilestoneModal
        isOpen={isMilestoneModalOpen}
        onClose={() => setIsMilestoneModalOpen(false)}
        milestoneToEdit={selectedMilestone}
        defaultCourseId={course.id}
      />

      <CourseModal
        isOpen={isCourseModalOpen}
        onClose={() => setIsCourseModalOpen(false)}
        courseToEdit={course}
      />

      <SyllabusUploadModal
        isOpen={isUploadModalOpen}
        onClose={() => setIsUploadModalOpen(false)}
        defaultCourseId={course.id}
      />

      {/* Interactive Quest Play Modal */}
      <PlayQuestModal
        isOpen={isPlayModalOpen}
        onClose={() => {
          setIsPlayModalOpen(false);
          setSelectedQuestForPlay(null);
        }}
        quest={selectedQuestForPlay}
      />
    </div>
  );
};
