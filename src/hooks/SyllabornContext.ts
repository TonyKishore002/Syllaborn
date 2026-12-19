import { createContext } from 'react';
import {
  Achievement,
  ActivityEvent,
  ApplicationSettings,
  Course,
  CourseTopic,
  CourseUnit,
  GradingCategory,
  Milestone,
  PlayerProfile,
  ProcessingJob,
  SyllabusDocument,
  SyllabornDataDocument,
  QuestGameConfig,
} from '../types';
import { PlayerLevelInfo } from '../lib/gamification';

export interface SyllabornContextValue {
  data: SyllabornDataDocument;
  profile: PlayerProfile | null;
  courses: Course[];
  units: CourseUnit[];
  milestones: Milestone[];
  activities: ActivityEvent[];
  achievements: Achievement[];
  settings: ApplicationSettings;
  levelInfo: PlayerLevelInfo;
  saveProfile: (profile: PlayerProfile) => void;
  saveCourse: (course: Course) => void;
  deleteCourse: (id: string) => void;
  saveUnits: (units: CourseUnit[]) => void;
  toggleTopic: (id: string) => { topic: CourseTopic; xpAwarded: number } | null;
  saveMilestone: (milestone: Milestone) => void;
  deleteMilestone: (id: string) => void;
  toggleMilestone: (id: string) => { milestone: Milestone; xpAwarded: number } | null;
  completeQuestWithGame: (
    questId: string,
    kind: 'topic' | 'milestone',
    details?: { gameMode?: string; score?: number }
  ) => { success: boolean; xpAwarded: number; alreadyCompleted: boolean; title: string } | null;
  saveTopicGameConfig: (topicId: string, config: QuestGameConfig) => void;
  saveMilestoneGameConfig: (milestoneId: string, config: QuestGameConfig) => void;
  saveGradingCategories: (categories: GradingCategory[]) => void;
  saveDocument: (doc: SyllabusDocument) => void;
  saveJob: (job: ProcessingJob) => void;
  logActivity: (event: Omit<ActivityEvent, 'id' | 'createdAt'>) => void;
  updateSettings: (settings: Partial<ApplicationSettings>) => void;
  resetData: () => void;
  refresh: () => void;
}

export const SyllabornContext = createContext<SyllabornContextValue | null>(null);
