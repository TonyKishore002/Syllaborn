import { describe, it, expect } from 'vitest';
import {
  MIN_QUESTIONS_PER_QUEST,
  MAX_QUESTIONS_PER_QUEST,
  applyQuestionCountToConfig,
  clampQuestionCount,
  normalizeGameMode,
  sanitizeGameConfig,
  selectIntelligentGameMode,
  validateGameConfig,
} from '../../src/lib/game-generator';
import { QuestGameConfig } from '../../src/types';

describe('Game Generator Engine: Intelligent Game Mode Selection', () => {
  it('selects car-game for curriculum topics', () => {
    expect(selectIntelligentGameMode('Bubble Sort and Quick Sort Algorithms')).toBe('car-game');
    expect(selectIntelligentGameMode('Binary Search Tree Traversal Steps')).toBe('car-game');
    expect(selectIntelligentGameMode('Database Normalization Pipeline')).toBe('car-game');
    expect(selectIntelligentGameMode('Cell Division Mitosis Phases')).toBe('car-game');
    expect(selectIntelligentGameMode('Vocabulary and Terminology Drill')).toBe('car-game');
    expect(selectIntelligentGameMode('Python Syntax & Quick Operators')).toBe('car-game');
  });
});

describe('Game Generator Engine: Game Config Validation', () => {
  it('validates correct game configuration', () => {
    const validConfig: QuestGameConfig = {
      gameMode: 'car-game',
      questions: [
        {
          id: 'q1',
          question: 'What is the time complexity of binary search?',
          options: ['O(1)', 'O(n)', 'O(log n)', 'O(n^2)'],
          correctAnswerIndex: 2,
          explanation: 'Binary search divides the search space in half each step.',
          hint: 'Think logarithmic.',
        },
      ],
      topicTitle: 'Binary Search',
    };

    expect(validateGameConfig(validConfig)).toBe(true);
  });

  it('rejects game config with empty questions array', () => {
    const emptyConfig: QuestGameConfig = {
      gameMode: 'car-game',
      questions: [],
      topicTitle: 'Empty Topic',
    };

    expect(validateGameConfig(emptyConfig)).toBe(false);
  });

  it('rejects game config with invalid correctAnswerIndex', () => {
    const invalidIndexConfig: QuestGameConfig = {
      gameMode: 'car-game',
      questions: [
        {
          id: 'q1',
          question: 'What is 2 + 2?',
          options: ['3', '4'],
          correctAnswerIndex: 5, // Out of bounds!
          explanation: '2 + 2 = 4',
        },
      ],
      topicTitle: 'Math',
    };

    expect(validateGameConfig(invalidIndexConfig)).toBe(false);
  });

  it('rejects game config with fewer than 2 options', () => {
    const singleOptionConfig: QuestGameConfig = {
      gameMode: 'car-game',
      questions: [
        {
          id: 'q1',
          question: 'Single Option Question',
          options: ['Only one option'],
          correctAnswerIndex: 0,
          explanation: 'Invalid because no choice exists',
        },
      ],
      topicTitle: 'Broken',
    };

    expect(validateGameConfig(singleOptionConfig)).toBe(false);
  });
});

describe('Game Generator Engine: Mode Normalization & Sanitization (Zero Mock Fallbacks)', () => {
  it('accepts car-game and temple-run variants and rejects removed legacy modes', () => {
    expect(normalizeGameMode('car-game')).toBe('car-game');
    expect(normalizeGameMode('car_game')).toBe('car-game');
    expect(normalizeGameMode('temple-run')).toBe('temple-run');
    expect(normalizeGameMode('temple_run')).toBe('temple-run');
    expect(normalizeGameMode('do-or-die')).toBeNull();
    expect(normalizeGameMode('puzzle-quest')).toBeNull();
    expect(selectIntelligentGameMode('Algorithms Survival', '', 'temple-run')).toBe('temple-run');
  });

  it('drops invalid questions without fabricating generic fallback questions', () => {
    const result = sanitizeGameConfig({
      topic: 'Operating Systems Scheduling',
      gameMode: 'car-game',
      questions: [
        {
          id: 'valid-q',
          question: 'Which scheduler prevents starvation cleanly using dynamic priority aging?',
          options: ['Priority scheduling with aging', 'Pure LIFO stack'],
          correctAnswerIndex: 0,
          explanation: 'Aging gradually boosts waiting processes.',
        },
        {
          id: 'broken-bounds-q',
          question: 'Invalid out-of-bounds answer index question',
          options: ['Choice A', 'Choice B'],
          correctAnswerIndex: 5,
          explanation: 'Out of bounds index.',
        },
      ],
    });

    expect(result.valid).toBe(false);
    expect(result.sanitizedConfig.questions).toHaveLength(1);
    expect(result.sanitizedConfig.questions[0].id).toBe('valid-q');
    expect(validateGameConfig(result.sanitizedConfig)).toBe(true);
  });

  it('marks config invalid with 0 questions when no valid questions remain', () => {
    const result = sanitizeGameConfig({
      topic: 'Empty Syllabus Topic',
      gameMode: 'car-game',
      questions: [
        {
          id: 'bad-q',
          question: 'Duplicate options',
          options: ['Same', 'Same'],
          correctAnswerIndex: 0,
          explanation: 'Duplicate options are not valid.',
        },
      ],
    });

    expect(result.valid).toBe(false);
    expect(result.sanitizedConfig.questions).toHaveLength(0);
    expect(validateGameConfig(result.sanitizedConfig)).toBe(false);
  });

  it('clamps user question count strictly between 5 and 20 and applies it to configs', () => {
    expect(MIN_QUESTIONS_PER_QUEST).toBe(5);
    expect(MAX_QUESTIONS_PER_QUEST).toBe(20);
    expect(clampQuestionCount(1)).toBe(5);
    expect(clampQuestionCount(5)).toBe(5);
    expect(clampQuestionCount(12.6)).toBe(13);
    expect(clampQuestionCount(20)).toBe(20);
    expect(clampQuestionCount(50)).toBe(20);
    expect(clampQuestionCount(undefined)).toBe(10);

    const twentyQuestions = Array.from({ length: 20 }, (_, i) => ({
      id: `q-${i + 1}`,
      question: `Syllabus question #${i + 1}?`,
      options: ['Option A', 'Option B'],
      correctAnswerIndex: 0,
      explanation: `Explanation #${i + 1}`,
    }));

    const baseConfig: QuestGameConfig = {
      questId: 'quest-bounded',
      topic: 'Systems Architecture',
      gameMode: 'temple-run',
      difficulty: 'medium',
      questions: twentyQuestions,
    };

    const slicedToMin = applyQuestionCountToConfig(baseConfig, 2);
    expect(slicedToMin.targetQuestionCount).toBe(5);
    expect(slicedToMin.questions).toHaveLength(5);

    const fullMax = applyQuestionCountToConfig(baseConfig, 35);
    expect(fullMax.targetQuestionCount).toBe(20);
    expect(fullMax.questions).toHaveLength(20);

    const shorterSource: QuestGameConfig = {
      ...baseConfig,
      questions: twentyQuestions.slice(0, 6),
    };
    const requestedFifteen = applyQuestionCountToConfig(shorterSource, 15);
    expect(requestedFifteen.targetQuestionCount).toBe(15);
    expect(requestedFifteen.questions).toHaveLength(6);
  });
});
