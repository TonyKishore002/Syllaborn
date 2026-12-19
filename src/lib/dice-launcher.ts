import { Course, CourseUnit, GameMode, Milestone } from '../types';
import { PlayableQuestItem } from '../components/game/PlayQuestModal';
import { validateGameConfig } from './game-generator';

export interface DiceRollOutcome {
  diceValue: 1 | 2 | 3 | 4 | 5 | 6;
  gameMode: GameMode;
  quest: PlayableQuestItem;
}

/**
 * Builds PlayableQuestItem candidates for random dice launch.
 * Prioritizes pending quests that have validated syllabus questions,
 * falling back to completed playable quests, then any pending quests.
 */
export function collectPlayableQuestCandidates(
  courses: Course[],
  milestones: Milestone[],
  units: CourseUnit[]
): PlayableQuestItem[] {
  const courseById = new Map(courses.map((c) => [c.id, c]));
  const allItems: PlayableQuestItem[] = [];

  for (const m of milestones) {
    const course = courseById.get(m.courseId);
    allItems.push({
      id: m.id,
      kind: 'milestone',
      title: m.title,
      description: m.description || 'Study milestone from course syllabus.',
      courseId: m.courseId,
      courseCode: course?.courseCode,
      courseName: course?.courseName,
      xpReward: m.xpReward || 50,
      status: m.status,
      gameConfig: m.gameConfig,
      weightPercent: m.weightPercent,
      bossHp: m.bossHp,
      isBoss:
        m.difficultyCategory === 'boss_fight' ||
        m.difficultyCategory === 'final_raid' ||
        Boolean(m.weightPercent && m.weightPercent >= 15),
    });
  }

  for (const u of units) {
    const course = courseById.get(u.courseId);
    for (const t of u.topics) {
      allItems.push({
        id: t.id,
        kind: 'topic',
        title: t.questTitle || t.title,
        description: t.description || `Unit study mission for ${u.locationName}.`,
        courseId: u.courseId,
        courseCode: course?.courseCode,
        courseName: course?.courseName,
        xpReward: t.xpReward || 25,
        status: t.status,
        gameConfig: t.gameConfig,
      });
    }
  }

  const pendingWithQuestions = allItems.filter(
    (item) => item.status === 'pending' && validateGameConfig(item.gameConfig)
  );
  if (pendingWithQuestions.length > 0) return pendingWithQuestions;

  const anyWithQuestions = allItems.filter((item) => validateGameConfig(item.gameConfig));
  if (anyWithQuestions.length > 0) return anyWithQuestions;

  const pendingAny = allItems.filter((item) => item.status === 'pending');
  return pendingAny.length > 0 ? pendingAny : allItems;
}

/**
 * Rolls a 6-sided die to choose both game mode and playable quest randomly.
 * Odd faces (1, 3, 5) select 'car-game'; even faces (2, 4, 6) select 'temple-run'.
 */
export function rollDiceForQuestLaunch(
  candidates: PlayableQuestItem[],
  randomFn: () => number = Math.random
): DiceRollOutcome | null {
  if (!candidates || candidates.length === 0) return null;

  const rollIndex = Math.min(5, Math.max(0, Math.floor(randomFn() * 6)));
  const diceValue = (rollIndex + 1) as 1 | 2 | 3 | 4 | 5 | 6;
  const gameMode: GameMode = diceValue % 2 === 1 ? 'car-game' : 'temple-run';

  const questIndex = Math.min(
    candidates.length - 1,
    Math.max(0, Math.floor(randomFn() * candidates.length))
  );
  const picked = candidates[questIndex];

  const quest: PlayableQuestItem = {
    ...picked,
    gameConfig: picked.gameConfig
      ? {
          ...picked.gameConfig,
          gameMode,
        }
      : undefined,
  };

  return {
    diceValue,
    gameMode,
    quest,
  };
}
