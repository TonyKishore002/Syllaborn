import React, { useState, useMemo, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  FileUp,
  Gamepad2,
  Play,
} from 'lucide-react';
import { SyllabusUploadModal } from '../components/syllabus/SyllabusUploadModal';
import { PlayQuestModal, PlayableQuestItem } from '../components/game/PlayQuestModal';
import { DiceRollModal } from '../components/game/DiceRollModal';
import { QuestionCountPicker } from '../components/game/QuestionCountPicker';
import { SwordsmanGhostStage } from '../components/home/SwordsmanGhostStage';
import { clampQuestionCount } from '../lib/game-generator';
import {
  collectPlayableQuestCandidates,
  rollDiceForQuestLaunch,
  DiceRollOutcome,
} from '../lib/dice-launcher';
import { soundFX } from '../lib/audio-effects';
import { useSyllaborn } from '../hooks/useSyllaborn';
import { CourseTopic } from '../types';

export const DashboardPage: React.FC = () => {
  const navigate = useNavigate();
  const {
    courses,
    milestones,
    units,
    levelInfo,
    settings,
    updateSettings,
  } = useSyllaborn();
  const selectedQuestionCount = clampQuestionCount(settings.preferredQuestionCount);

  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
  const [isPlayModalOpen, setIsPlayModalOpen] = useState(false);
  const [selectedQuestForPlay, setSelectedQuestForPlay] = useState<PlayableQuestItem | null>(null);
  const [playLaunchNonce, setPlayLaunchNonce] = useState(0);
  const [diceOutcome, setDiceOutcome] = useState<DiceRollOutcome | null>(null);
  const [isDiceModalOpen, setIsDiceModalOpen] = useState(false);
  const [diceRollNonce, setDiceRollNonce] = useState(0);

  // Compile all pending quests
  const pendingMilestones = useMemo(
    () => milestones.filter((m) => m.status === 'pending'),
    [milestones]
  );

  const pendingTopics = useMemo(() => {
    const list: { topic: CourseTopic; courseId: string; locationName: string }[] = [];
    units.forEach((u) => {
      u.topics.forEach((t) => {
        if (t.status === 'pending') {
          list.push({ topic: t, courseId: u.courseId, locationName: u.locationName });
        }
      });
    });
    return list;
  }, [units]);

  // Next immediate quest for direct action
  const nextUpQuest = useMemo(() => {
    if (pendingMilestones.length > 0) {
      const sorted = [...pendingMilestones].sort((a, b) => {
        if (!a.dueDate) return 1;
        if (!b.dueDate) return -1;
        return a.dueDate.localeCompare(b.dueDate);
      });
      const m = sorted[0];
      const course = courses.find((c) => c.id === m.courseId);
      return {
        id: m.id,
        kind: 'milestone' as const,
        title: m.title,
        description: m.description || 'Study milestone from syllabus.',
        courseId: m.courseId,
        courseName: course?.courseName || 'Course',
        courseCode: course?.courseCode || 'COURSE',
        xpReward: m.xpReward || 50,
        status: m.status,
      };
    }

    if (pendingTopics.length > 0) {
      const { topic, courseId } = pendingTopics[0];
      const course = courses.find((c) => c.id === courseId);
      return {
        id: topic.id,
        kind: 'topic' as const,
        title: topic.questTitle || topic.title,
        description: topic.description || 'Unit topic study mission.',
        courseId,
        courseName: course?.courseName || 'Course',
        courseCode: course?.courseCode || 'COURSE',
        xpReward: topic.xpReward || 25,
        status: topic.status,
      };
    }

    return null;
  }, [pendingMilestones, pendingTopics, courses]);

  // Next boss encounter
  const nextBoss = useMemo(() => {
    const bossMilestones = milestones.filter(
      (m) =>
        m.status === 'pending' &&
        (m.difficultyCategory === 'boss_fight' ||
          m.difficultyCategory === 'final_raid' ||
          (m.weightPercent && m.weightPercent >= 15))
    );

    if (bossMilestones.length === 0) return null;

    bossMilestones.sort((a, b) => {
      if (!a.dueDate) return 1;
      if (!b.dueDate) return -1;
      return a.dueDate.localeCompare(b.dueDate);
    });

    const boss = bossMilestones[0];
    const course = courses.find((c) => c.id === boss.courseId);
    return { boss, course };
  }, [milestones, courses]);

  // Play quest handler
  const handlePlayQuest = (quest: {
    id: string;
    kind: 'milestone' | 'topic';
    title: string;
    description?: string;
    courseId: string;
    courseName?: string;
    courseCode?: string;
    xpReward: number;
    status: 'pending' | 'completed';
  }) => {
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
    setPlayLaunchNonce((n) => n + 1);
    setIsPlayModalOpen(true);
  };

  const handlePrimaryDeploy = () => {
    if (courses.length === 0) {
      setIsUploadModalOpen(true);
      return;
    }

    const candidates = collectPlayableQuestCandidates(courses, milestones, units);
    const rolled = rollDiceForQuestLaunch(candidates);
    if (!rolled) {
      navigate('/quests');
      return;
    }

    soundFX.playDiceRoll();
    setDiceOutcome(rolled);
    setDiceRollNonce((n) => n + 1);
    setIsDiceModalOpen(true);
  };

  const handleDiceCancel = useCallback(() => {
    setIsDiceModalOpen(false);
    setDiceOutcome(null);
  }, []);

  const handleDiceComplete = useCallback((outcome: DiceRollOutcome) => {
    setIsDiceModalOpen(false);
    setDiceOutcome(null);
    setSelectedQuestForPlay(outcome.quest);
    setPlayLaunchNonce((n) => n + 1);
    setIsPlayModalOpen(true);
  }, []);

  return (
    <div className="relative w-full min-h-screen flex flex-col justify-between p-4 sm:p-8 lg:p-12 pt-2 sm:pt-3 lg:pt-3 pb-20 sm:pb-24 select-none overflow-hidden bg-[#070405] m-0 border-0">
      {/* =================================================================
          VALORANT FIRST STRIKE / OMEN VICTORY HERO STAGE
          Recreated with high-res character cutout & typographic watermark
          ================================================================= */}
      {/* Ambient background depth gradients */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_#12080C_0%,_#070405_80%)] pointer-events-none z-0" />

      {/* Giant "VICTORY" typographic watermark behind the character */}
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none select-none z-0 overflow-hidden">
        <span className="text-[15vw] font-black text-white/[0.08] tracking-widest font-gaming select-none leading-none drop-shadow-[0_0_60px_rgba(255,255,255,0.03)] scale-y-110">
          VICTORY
        </span>
      </div>

      {/* Atmospheric Red Underglow & Embers rising from bottom */}
      <div className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-[#FF4655]/25 via-[#FF4655]/08 to-transparent pointer-events-none z-1" />

      {/* Shadow Swordsman Center Stage (Red Ghost + Smoke + Fog + Fire Summon) */}
      <SwordsmanGhostStage />

      {/* Vignette overlay on sides */}
      <div className="absolute inset-0 bg-gradient-to-r from-[#070405]/80 via-transparent to-[#070405]/80 pointer-events-none z-3" />

      {/* Top Header Block: Decal Texts at the very top, with Brand and Upload Button below */}
      <div className="relative z-20 w-full">
        {/* Top Repeating Decal Ribbon - Full-width symmetrical alignment matching bottom banner */}
        <div className="w-full flex items-center justify-between text-[9px] sm:text-[11px] font-tech text-[#F5EBE0]/80 tracking-[0.25em] uppercase pt-1 pb-1 pointer-events-none select-none">
          <span className="hidden sm:inline">THAT NEW FIRE</span>
          <span>THAT NEW FIRE</span>
          <span className="text-[#FF4655] font-black inline-flex items-center gap-1.5 leading-none">
            <span className="text-[7px] sm:text-[9px] text-[#FF4655]">▲</span>
            <span>SYLLABORN FIRST STRIKE</span>
            <span className="text-[7px] sm:text-[9px] text-[#FF4655]">▲</span>
          </span>
          <span>THAT NEW FIRE</span>
          <span className="hidden sm:inline">THAT NEW FIRE</span>
        </div>

        {/* Top Controls: Brand on Left & Upload Button on Right - shifted down for clear visual breathing room */}
        <div className="w-full flex items-center justify-between gap-4 pt-4 sm:pt-6 lg:pt-7">
          {/* Top-Left: Logo, Syllaborn text, Level text */}
          <div className="flex items-center gap-2.5 sm:gap-3.5 shrink-0">
            <img
              src="/syllaborn-logo.png"
              alt="Syllaborn Logo"
              className="w-10 h-10 sm:w-12 sm:h-12 lg:w-14 lg:h-14 object-contain drop-shadow-[0_0_16px_rgba(255,70,85,0.85)] transition-transform hover:scale-105"
            />
            <div>
              <span className="font-gaming font-extrabold text-sm sm:text-base tracking-wider text-[#F5EBE0] block leading-none">
                SYLLABORN
              </span>
              <span className="text-[10px] sm:text-xs font-tech text-[#A89A8E] tracking-wider block mt-1">
                LVL {levelInfo.level}
              </span>
            </div>
          </div>

          {/* Top-Right: Upload Syllabus PDF Button */}
          <button
            type="button"
            onClick={() => setIsUploadModalOpen(true)}
            className="px-3.5 sm:px-5 py-2 sm:py-2.5 rounded-xl bg-black/75 hover:bg-[#FF4655]/20 text-[#F5EBE0] hover:text-[#FF4655] font-tech font-bold uppercase tracking-wider text-[11px] sm:text-xs transition-all flex items-center gap-2 cursor-pointer shadow-[0_4px_16px_rgba(0,0,0,0.6)] shrink-0"
          >
            <FileUp className="w-4 h-4 text-[#FF4655]" />
            <span>UPLOAD SYLLABUS PDF</span>
          </button>
        </div>
      </div>

      {/* Center Overlays: Left (Syllaborn First Strike) & Right (Versus) */}
      <div className="relative z-10 my-auto flex items-center justify-between w-full pointer-events-none">
        {/* Left Tactical Header */}
        <div className="text-left space-y-1 pointer-events-auto">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-[#FF4655] animate-ping" />
            <span className="text-[10px] sm:text-xs font-tech font-bold text-[#FF4655] tracking-widest uppercase">
              ACADEMIC RAID
            </span>
          </div>
          <div className="font-gaming font-black text-2xl sm:text-4xl lg:text-5xl text-white tracking-wider leading-none">
            SYLLABORN
          </div>
          <div className="font-gaming font-extrabold text-base sm:text-xl lg:text-2xl text-[#FF4655] tracking-widest leading-none drop-shadow-[0_0_12px_rgba(255,70,85,0.8)]">
            FIRST STRIKE
          </div>
          <div className="text-[10px] sm:text-xs font-tech text-[#D7C8B8] pt-1 tracking-wider">
            LVL {levelInfo.level} • {levelInfo.totalXp} XP
          </div>
        </div>

        {/* Right Tactical Matchup Header */}
        <div className="text-right space-y-1 pointer-events-auto">
          <span className="text-[10px] sm:text-xs font-tech font-bold text-[#D7C8B8] tracking-widest uppercase block">
            VERSUS
          </span>
          <div className="font-gaming font-black text-xl sm:text-3xl lg:text-4xl text-white tracking-wider leading-none max-w-[200px] sm:max-w-[340px] truncate">
            {nextBoss ? nextBoss.boss.title.toUpperCase() : 'THE SEMESTER'}
          </div>
          <div className="text-[10px] sm:text-xs font-tech text-[#FF4655] font-bold tracking-widest uppercase">
            {nextBoss ? nextBoss.course?.courseCode || 'FINAL BOSS' : 'FAZE CLAN // RAID'}
          </div>
          <div className="text-[10px] sm:text-xs font-tech text-[#D7C8B8] pt-1 tracking-wider">
            {pendingMilestones.length} MISSIONS REMAINING
          </div>
        </div>
      </div>

      {/* Bottom Control Section: Actions + Minimal Preview */}
      <div className="relative z-10 w-full space-y-4 pt-4">
        {/* Next Mission Preview (Border-Free) */}
        {nextUpQuest && (
          <div className="flex items-center justify-between gap-3 px-4 py-2 rounded-xl bg-black/78 max-w-xl mx-auto shadow-[0_4px_20px_rgba(0,0,0,0.8)]">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-2 h-2 rounded-full bg-[#FF4655] shrink-0 shadow-[0_0_8px_#FF4655]" />
              <span className="text-[10px] font-tech text-[#FF4655] font-bold uppercase tracking-widest shrink-0">
                NEXT TARGET:
              </span>
              <span className="font-gaming text-xs sm:text-sm text-[#F5EBE0] font-bold truncate">
                {nextUpQuest.title}
              </span>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <span className="text-[10px] font-tech font-black text-[#FF4655]">
                +{nextUpQuest.xpReward} XP
              </span>
              <button
                type="button"
                onClick={() => handlePlayQuest(nextUpQuest)}
                className="flex items-center gap-1 px-2.5 py-1 rounded bg-[#FF4655] hover:bg-[#FF5E6D] text-white text-[10px] font-tech font-bold uppercase tracking-wider transition-colors shadow-[0_0_8px_rgba(255,70,85,0.7)]"
              >
                <Gamepad2 className="w-3 h-3" />
                <span>Play</span>
              </button>
            </div>
          </div>
        )}

        {/* Question Count Selector + Tactical Action Button */}
        <div className="flex flex-col items-center justify-center gap-2.5">
          <QuestionCountPicker
            variant="compact"
            tone="valorant"
            label="Questions (5–20)"
            value={selectedQuestionCount}
            onChange={(next) => updateSettings({ preferredQuestionCount: next })}
          />
          <button
            type="button"
            onClick={handlePrimaryDeploy}
            className="btn-valorant-primary text-xs sm:text-sm px-8 sm:px-10 py-2.5 sm:py-3 cursor-pointer shadow-[0_0_24px_rgba(255,70,85,0.8)]"
          >
            <Play className="w-4 h-4 fill-current mr-2" />
            <span>LET'S BEGIN</span>
          </button>
        </div>

        {/* Bottom Repeated Decal Banner (Border-Free) - slightly shifted up */}
        <div className="w-full flex items-center justify-between text-[9px] sm:text-[11px] font-tech text-[#F5EBE0]/60 tracking-[0.25em] uppercase pt-2 -translate-y-2.5 sm:-translate-y-4 lg:-translate-y-5">
          <span className="hidden sm:inline">THAT NEW FIRE</span>
          <span>THAT NEW FIRE</span>
          <span className="text-[#FF4655] font-black">NEW FIRE</span>
          <span>THAT NEW FIRE</span>
          <span className="hidden sm:inline">THAT NEW FIRE</span>
        </div>
      </div>

      {/* Syllabus Upload Modal */}
      <SyllabusUploadModal
        isOpen={isUploadModalOpen}
        onClose={() => setIsUploadModalOpen(false)}
      />

      {/* Dice Roll Game/Quest Randomizer Modal */}
      <DiceRollModal
        isOpen={isDiceModalOpen}
        outcome={diceOutcome}
        rollNonce={diceRollNonce}
        questionCount={selectedQuestionCount}
        onCancel={handleDiceCancel}
        onComplete={handleDiceComplete}
      />

      {/* Interactive Mini-Game Quest Play Modal */}
      <PlayQuestModal
        key={playLaunchNonce}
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
