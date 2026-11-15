import { describe, it, expect } from 'vitest';
import {
  selectIntelligentGameMode,
  validateGameConfig,
  generateFallbackGameConfig,
  generateFallbackQuestions,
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

describe('Game Generator Engine: Fallback Configuration', () => {
  it('generates fully populated fallback game config with 7 questions for extended duration', () => {
    const config = generateFallbackGameConfig('Graph Traversals', 'CS-201', 'car-game');
    expect(config.gameMode).toBe('car-game');
    expect(config.topicTitle).toBe('Graph Traversals');
    expect(config.questions.length).toBe(7);

    config.questions.forEach((q) => {
      expect(q.options.length).toBeGreaterThanOrEqual(3);
      expect(q.correctAnswerIndex).toBeGreaterThanOrEqual(0);
      expect(q.correctAnswerIndex).toBeLessThan(q.options.length);
      expect(q.explanation.length).toBeGreaterThan(0);
    });
  });

  it('generates fully populated fallback config for boss milestone in car-game', () => {
    const config = generateFallbackGameConfig('Final Exam Boss', 'CS-201');
    expect(config.gameMode).toBe('car-game');
    expect(config.questions.length).toBeGreaterThanOrEqual(3);
  });
});
