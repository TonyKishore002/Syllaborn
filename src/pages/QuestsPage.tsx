import React, { useState, useMemo } from 'react';
import {
  Swords,
  Clock,
  Plus,
  FileUp,
  Search,
  Gamepad2,
  RotateCcw,
} from 'lucide-react';
import { EmptyState } from '../components/ui/EmptyState';
import { SyllabusUploadModal } from '../components/syllabus/SyllabusUploadModal';
import { MilestoneModal } from '../components/quests/MilestoneModal';
import { PlayQuestModal, PlayableQuestItem } from '../components/game/PlayQuestModal';
import { QuestionCountPicker } from '../components/game/QuestionCountPicker';
import { clampQuestionCount } from '../lib/game-generator';
import { useSyllaborn } from '../hooks/useSyllaborn';
import { Milestone } from '../types';

interface DisplayQuest {
  id: string;
  kind: 'milestone' | 'topic';
  title: string;
  description: string;
  courseId: string;
  courseName: string;
  courseCode: string;
  courseColor: string;
  timeEstimate: string;
  difficulty: 'Easy' | 'Medium' | 'Hard';
  xpReward: number;
  dueDate?: string | null;
  status: 'pending' | 'completed';
}

export const QuestsPage: React.FC = () => {
  const {
    courses,
    milestones,
    units,
    settings,
    updateSettings,
  } = useSyllaborn();
  const selectedQuestionCount = clampQuestionCount(settings.preferredQuestionCount);

  const [activeTab, setActiveTab] = useState<'active' | 'completed'>('active');
  const [selectedCourseId, setSelectedCourseId] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
  const [isMilestoneModalOpen, setIsMilestoneModalOpen] = useState(false);
  const [selectedMilestoneForEdit, setSelectedMilestoneForEdit] = useState<Milestone | null>(null);
  const [isPlayModalOpen, setIsPlayModalOpen] = useState(false);
  const [selectedQuestForPlay, setSelectedQuestForPlay] = useState<PlayableQuestItem | null>(null);

  // Combine Milestones and Unit Topics into clean Game Quests
  const allQuests = useMemo(() => {
    const list: DisplayQuest[] = [];

    // Add Course Milestones
    milestones.forEach((m) => {
      const course = courses.find((c) => c.id === m.courseId);
      let diff: 'Easy' | 'Medium' | 'Hard' = 'Easy';
      if (m.difficultyCategory === 'final_raid' || m.difficultyCategory === 'boss_fight') {
        diff = 'Hard';
      } else if (
        m.difficultyCategory === 'elite_encounter' ||
        (m.weightPercent && m.weightPercent >= 10)
      ) {
        diff = 'Medium';
      }

      list.push({
        id: m.id,
        kind: 'milestone',
        title: m.title,
        description: m.description || 'Study milestone from course syllabus.',
        courseId: m.courseId,
        courseName: course?.courseName || 'Course',
        courseCode: course?.courseCode || 'COURSE',
        courseColor: course?.color || '#8b5cf6',
        timeEstimate:
          m.milestoneType === 'reading'
            ? '25 mins'
            : m.milestoneType === 'quiz'
            ? '35 mins'
            : m.milestoneType === 'project'
            ? '90 mins'
            : '45 mins',
        difficulty: diff,
        xpReward: m.xpReward || 50,
        dueDate: m.dueDate,
        status: m.status,
      });
    });

    // Add Unit Topics
    units.forEach((u) => {
      const course = courses.find((c) => c.id === u.courseId);
      u.topics.forEach((t) => {
        list.push({
          id: t.id,
          kind: 'topic',
          title: t.questTitle || t.title,
          description: t.description || `Study task for ${u.locationName}.`,
          courseId: u.courseId,
          courseName: course?.courseName || 'Course',
          courseCode: course?.courseCode || 'COURSE',
          courseColor: course?.color || '#06b6d4',
          timeEstimate: '25 mins',
          difficulty: 'Easy',
          xpReward: t.xpReward || 25,
          status: t.status,
        });
      });
    });

    return list;
  }, [milestones, units, courses]);

  // Filtered by status, course, search
  const filteredQuests = useMemo(() => {
    return allQuests.filter((q) => {
      const matchesStatus =
        activeTab === 'active' ? q.status === 'pending' : q.status === 'completed';
      const matchesCourse =
        selectedCourseId === 'all' || q.courseId === selectedCourseId;
      const matchesSearch =
        !searchQuery ||
        q.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        q.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
        q.courseName.toLowerCase().includes(searchQuery.toLowerCase());

      return matchesStatus && matchesCourse && matchesSearch;
    });
  }, [allQuests, activeTab, selectedCourseId, searchQuery]);

  // Group filtered quests by Course
  const questsByCourse = useMemo(() => {
    const map = new Map<string, { courseName: string; courseCode: string; color: string; quests: DisplayQuest[] }>();

    filteredQuests.forEach((q) => {
      if (!map.has(q.courseId)) {
        map.set(q.courseId, {
          courseName: q.courseName,
          courseCode: q.courseCode,
          color: q.courseColor,
          quests: [],
        });
      }
      map.get(q.courseId)!.quests.push(q);
    });

    return Array.from(map.entries());
  }, [filteredQuests]);

  const activeCount = useMemo(
    () => allQuests.filter((q) => q.status === 'pending').length,
    [allQuests]
  );
  const completedCount = useMemo(
    () => allQuests.filter((q) => q.status === 'completed').length,
    [allQuests]
  );

  const handlePlayQuest = (quest: DisplayQuest) => {
    let gameConfig = undefined;
    if (quest.kind === 'milestone') {
      const m = milestones.find((item) => item.id === quest.id);
      gameConfig = m?.gameConfig;
    } else {
      for (const u of units) {
        const t = u.topics.find((item) => item.id === quest.id);
        if (t) {
          gameConfig = t.gameConfig;
          break;
        }
      }
    }

    setSelectedQuestForPlay({
      id: quest.id,
      kind: quest.kind,
      title: quest.title,
      description: quest.description,
      courseId: quest.courseId,
      courseCode: quest.courseCode,
      courseName: quest.courseName,
      xpReward: quest.xpReward,
      status: quest.status,
      gameConfig,
    });
    setIsPlayModalOpen(true);
  };

  return (
    <div className="space-y-6 w-full mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <Swords className="w-6 h-6 text-[#FF4655]" />
            <h1 className="text-2xl sm:text-3xl font-gaming font-black text-[#F5EBE0] tracking-wide uppercase">
              Mission Dossier &amp; Tactical Quests
            </h1>
            <span className="text-xs font-tech font-black px-3 py-0.5 rounded bg-[#140C0E] text-[#FF4655] border border-red-500/40 shadow-[0_0_12px_rgba(255,70,85,0.4)]">
              {activeCount} Active
            </span>
          </div>
          <p className="text-xs text-[#BCAAA4] mt-1 font-tech">
            // VALORANT FIRST STRIKE: Complete your syllabus combat tasks to earn XP and level up.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setIsUploadModalOpen(true)}
            className="btn-valorant-primary text-xs py-2 px-4"
          >
            <FileUp className="w-4 h-4 mr-1 text-white" />
            <span>Upload Syllabus</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setSelectedMilestoneForEdit(null);
              setIsMilestoneModalOpen(true);
            }}
            className="btn-valorant-outline text-xs py-2 px-3.5"
          >
            <Plus className="w-4 h-4 mr-1 text-[#FF4655]" />
            <span>New Quest</span>
          </button>
        </div>
      </div>

      {/* Tabs & Controls - Tactical Ribbon */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-white/10">
        {/* Status Tabs */}
        <div className="p-1 rounded-xl bg-[#0F0A0C] border border-red-500/20 flex items-center gap-1">
          <button
            type="button"
            onClick={() => setActiveTab('active')}
            className={`px-5 py-2 rounded-lg text-xs font-tech font-bold uppercase tracking-wider transition-all ${
              activeTab === 'active'
                ? 'bg-[#FF4655] text-white shadow-[0_0_16px_rgba(255,70,85,0.7)]'
                : 'text-[#D7C8B8] hover:text-[#F5EBE0] hover:bg-white/5'
            }`}
          >
            Active Missions ({activeCount})
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('completed')}
            className={`px-5 py-2 rounded-lg text-xs font-tech font-bold uppercase tracking-wider transition-all ${
              activeTab === 'completed'
                ? 'bg-[#FF4655] text-white shadow-[0_0_16px_rgba(255,70,85,0.7)]'
                : 'text-[#D7C8B8] hover:text-[#F5EBE0] hover:bg-white/5'
            }`}
          >
            Completed ({completedCount})
          </button>
        </div>

        {/* Course Filter, Question Count & Search */}
        <div className="flex flex-wrap items-center gap-2.5">
          <QuestionCountPicker
            variant="compact"
            tone="valorant"
            label="Qns (5–20)"
            value={selectedQuestionCount}
            onChange={(next) => updateSettings({ preferredQuestionCount: next })}
          />
          {courses.length > 0 && (
            <select
              value={selectedCourseId}
              onChange={(e) => setSelectedCourseId(e.target.value)}
              className="bg-[#0F0A0C] border border-red-500/20 text-xs font-tech font-bold text-[#F5EBE0] rounded-xl px-4 py-2 focus:outline-none focus:border-[#FF4655]"
            >
              <option value="all">All Sectors ({courses.length})</option>
              {courses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.courseCode} — {c.courseName}
                </option>
              ))}
            </select>
          )}

          <div className="relative">
            <Search className="w-3.5 h-3.5 text-[#D7C8B8] absolute left-3.5 top-2.5" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search missions..."
              className="bg-[#0F0A0C] border border-red-500/20 text-xs font-tech text-[#F5EBE0] rounded-xl pl-9 pr-4 py-1.5 focus:outline-none focus:border-[#FF4655] w-36 sm:w-52 placeholder:text-[#A8988A]"
            />
          </div>
        </div>
      </div>

      {/* Quests Display */}
      {courses.length === 0 ? (
        <EmptyState
          icon={<Swords className="w-8 h-8 text-[#FACC15]" />}
          title="No Quests Yet"
          description="Upload your course syllabus PDF to automatically generate study quests and turn your topics into adventure tasks."
          actionLabel="Upload Syllabus PDF"
          onAction={() => setIsUploadModalOpen(true)}
        />
      ) : filteredQuests.length === 0 ? (
        <div className="p-12 text-center rounded-2xl gaming-card space-y-2">
          <p className="text-[#F5EBE0] font-gaming text-base font-bold">
            {activeTab === 'active'
              ? 'No active quests found!'
              : 'No completed quests in this view.'}
          </p>
          <p className="text-xs text-[#BCAAA4] font-tech font-medium">
            {activeTab === 'active'
              ? 'Great job! You have cleared all pending quests in this filter.'
              : 'Complete active quests to populate your conquest history.'}
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {questsByCourse.map(([courseId, group]) => (
            <div key={courseId} className="space-y-3">
              {/* Course Group Header */}
              <div className="flex items-center gap-2.5 px-1">
                <span
                  className="w-3.5 h-3.5 rounded-full shrink-0 border border-white/20"
                  style={{ backgroundColor: group.color }}
                />
                <h3 className="font-gaming font-bold text-base text-[#F5EBE0]">
                  {group.courseName}
                </h3>
                <span className="text-[11px] font-tech font-bold text-[#FACC15]">
                  ({group.courseCode})
                </span>
                <span className="text-xs font-tech font-black px-2.5 py-0.5 rounded-full bg-[#140D09] text-[#FACC15] border border-[#FACC15]/40 ml-auto">
                  {group.quests.length} {group.quests.length === 1 ? 'quest' : 'quests'}
                </span>
              </div>

              {/* Grid of Quest Cards */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {group.quests.map((quest) => (
                  <div
                    key={quest.id}
                    className="p-5 rounded-2xl bg-[#0F0A0C]/90 border border-red-500/20 hover:border-[#FF4655] flex flex-col justify-between gap-3 group transition-all shadow-lg"
                  >
                    <div>
                      {/* Top Badges */}
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span
                            className="text-[10px] font-tech font-black px-2 py-0.5 rounded border border-white/20"
                            style={{
                              backgroundColor: quest.courseColor,
                              color: '#ffffff',
                            }}
                          >
                            {quest.courseCode}
                          </span>

                          <span className="text-[10px] text-[#D7C8B8] flex items-center gap-1 font-tech font-bold">
                            <Clock className="w-3 h-3 text-[#D7C8B8]" />
                            {quest.timeEstimate}
                          </span>

                          <span
                            className={`text-[9px] uppercase font-tech font-black px-2 py-0.5 rounded border ${
                              quest.difficulty === 'Easy'
                                ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                                : quest.difficulty === 'Medium'
                                ? 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                                : 'bg-rose-500/15 text-rose-300 border-rose-500/30'
                            }`}
                          >
                            {quest.difficulty}
                          </span>
                        </div>

                        <span className="text-xs font-tech font-black text-[#FF4655] shrink-0">
                          +{quest.xpReward} XP
                        </span>
                      </div>

                      {/* Quest Title & Description */}
                      <h4 className="font-gaming font-bold text-base text-[#F5EBE0] group-hover:text-[#FF4655] transition-colors">
                        {quest.title}
                      </h4>
                      <p className="text-xs text-[#D7C8B8] mt-1 line-clamp-2 leading-relaxed font-tech">
                        {quest.description}
                      </p>
                    </div>

                    {/* Bottom Action Footer */}
                    <div className="pt-2.5 border-t border-white/10 flex items-center justify-between gap-2">
                      <span className="text-[10px] text-[#D7C8B8] font-tech font-bold">
                        {quest.dueDate ? `Due: ${quest.dueDate}` : 'Self-paced'}
                      </span>

                      {quest.status === 'pending' ? (
                        <button
                          type="button"
                          onClick={() => handlePlayQuest(quest)}
                          className="px-4 py-1.5 rounded-lg bg-[#FF4655] hover:bg-[#FF5E6D] text-white font-gaming font-black text-xs uppercase tracking-wider shadow-[0_0_14px_rgba(255,70,85,0.6)] transition-all flex items-center gap-1.5 group active:scale-95"
                        >
                          <Gamepad2 className="w-3.5 h-3.5 text-white group-hover:scale-110 transition-transform" />
                          <span>Deploy Quest</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handlePlayQuest(quest)}
                          className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg border border-white/15 bg-white/5 hover:border-[#FF4655] text-[#F5EBE0] text-xs font-tech font-bold transition-all"
                          title="Replay in practice mode (0 duplicate XP)"
                        >
                          <RotateCcw className="w-3.5 h-3.5 text-[#FF4655]" />
                          <span>Replay</span>
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}


      {/* Syllabus Upload Modal */}
      <SyllabusUploadModal
        isOpen={isUploadModalOpen}
        onClose={() => setIsUploadModalOpen(false)}
      />

      {/* Manual Milestone Quest Creation Modal */}
      <MilestoneModal
        isOpen={isMilestoneModalOpen}
        onClose={() => setIsMilestoneModalOpen(false)}
        milestoneToEdit={selectedMilestoneForEdit}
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
