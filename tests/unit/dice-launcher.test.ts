import { describe, it, expect } from 'vitest';
import {
  collectPlayableQuestCandidates,
  rollDiceForQuestLaunch,
} from '../../src/lib/dice-launcher';
import { Course, CourseUnit, Milestone } from '../../src/types';

const makeQuestions = (id: string) => [
  {
    id,
    question: 'Which data structure supports FIFO ordering?',
    options: ['Stack', 'Queue', 'Heap', 'Trie'],
    correctAnswerIndex: 1,
    explanation: 'A Queue processes elements First-In, First-Out.',
    hint: 'Think of waiting in line.',
  },
];

describe('Dice Launcher: Random Game & Quest Selection', () => {
  const course: Course = {
    id: 'c-1',
    courseName: 'Algorithms',
    courseCode: 'CS-201',
    color: '#8b5cf6',
    createdAt: '2026-10-01T00:00:00.000Z',
    updatedAt: '2026-10-01T00:00:00.000Z',
  };

  const units: CourseUnit[] = [
    {
      id: 'u-1',
      courseId: 'c-1',
      unitNumber: 1,
      title: 'Linear Structures',
      locationName: 'Queue Bridge',
      topics: [
        {
          id: 't-pending',
          unitId: 'u-1',
          courseId: 'c-1',
          title: 'Stacks and Queues',
          questTitle: 'Crossing Queue Bridge',
          xpReward: 40,
          status: 'pending',
          gameConfig: {
            questId: 't-pending',
            topic: 'Stacks and Queues',
            gameMode: 'car-game',
            questions: makeQuestions('q-t-pending'),
          },
        },
        {
          id: 't-done',
          unitId: 'u-1',
          courseId: 'c-1',
          title: 'Arrays',
          questTitle: 'Array Bastion',
          xpReward: 30,
          status: 'completed',
          gameConfig: {
            questId: 't-done',
            topic: 'Arrays',
            gameMode: 'car-game',
            questions: makeQuestions('q-t-done'),
          },
        },
      ],
    },
  ];

  const milestones: Milestone[] = [
    {
      id: 'm-pending',
      courseId: 'c-1',
      title: 'Midterm Exam',
      milestoneType: 'midterm',
      dueDate: '2026-11-01',
      difficultyCategory: 'boss_fight',
      bossHp: 200,
      xpReward: 200,
      status: 'pending',
      sourceType: 'ai_extracted',
      gameConfig: {
        questId: 'm-pending',
        topic: 'Midterm Exam',
        gameMode: 'temple-run',
        questions: makeQuestions('q-m-pending'),
      },
      createdAt: '2026-10-01T00:00:00.000Z',
      updatedAt: '2026-10-01T00:00:00.000Z',
    },
  ];

  it('prioritizes pending quests with valid syllabus questions', () => {
    const candidates = collectPlayableQuestCandidates([course], milestones, units);
    expect(candidates.map((c) => c.id)).toEqual(['m-pending', 't-pending']);
  });

  it('maps odd die faces (1,3,5) to car-game and even die faces (2,4,6) to temple-run', () => {
    const candidates = collectPlayableQuestCandidates([course], milestones, units);

    // randomFn returns 0.0 -> rollIndex = 0 (face 1, odd -> car-game), quest index 0
    const oddRoll = rollDiceForQuestLaunch(candidates, () => 0.0);
    expect(oddRoll).not.toBeNull();
    expect(oddRoll?.diceValue).toBe(1);
    expect(oddRoll?.gameMode).toBe('car-game');
    expect(oddRoll?.quest.gameConfig?.gameMode).toBe('car-game');
    expect(oddRoll?.quest.id).toBe('m-pending');

    // randomFn returns 0.25 -> rollIndex = 1 (face 2, even -> temple-run), quest index 0
    const evenRoll = rollDiceForQuestLaunch(candidates, () => 0.25);
    expect(evenRoll).not.toBeNull();
    expect(evenRoll?.diceValue).toBe(2);
    expect(evenRoll?.gameMode).toBe('temple-run');
    expect(evenRoll?.quest.gameConfig?.gameMode).toBe('temple-run');

    // randomFn returns 0.99 -> rollIndex = 5 (face 6, even -> temple-run), quest index 1
    const highRoll = rollDiceForQuestLaunch(candidates, () => 0.99);
    expect(highRoll?.diceValue).toBe(6);
    expect(highRoll?.gameMode).toBe('temple-run');
    expect(highRoll?.quest.id).toBe('t-pending');
  });

  it('falls back to completed playable quests when all quests are completed, and returns null when empty', () => {
    const completedOnly = collectPlayableQuestCandidates(
      [course],
      [],
      [
        {
          ...units[0],
          topics: [units[0].topics[1]],
        },
      ]
    );
    expect(completedOnly.map((c) => c.id)).toEqual(['t-done']);
    expect(rollDiceForQuestLaunch([])).toBeNull();
  });
});
