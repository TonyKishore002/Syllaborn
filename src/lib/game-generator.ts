import { GameMode, GameQuestion, QuestGameConfig } from '../types';

export const MIN_QUESTIONS_PER_QUEST = 5;
export const MAX_QUESTIONS_PER_QUEST = 20;
export const DEFAULT_QUESTIONS_PER_QUEST = 10;

/**
 * Clamp a user-chosen question count cleanly into the allowed [5, 20] range.
 */
export function clampQuestionCount(count?: number | null): number {
  if (typeof count !== 'number' || !Number.isFinite(count)) {
    return DEFAULT_QUESTIONS_PER_QUEST;
  }
  return Math.min(
    MAX_QUESTIONS_PER_QUEST,
    Math.max(MIN_QUESTIONS_PER_QUEST, Math.round(count))
  );
}

/**
 * Applies the user's chosen question count (5..20) to a validated QuestGameConfig
 * without ever inventing fake questions:
 * - When more unique syllabus questions exist than requested, trims to the requested count.
 * - Sets targetQuestionCount so Car Game and Temple Run match the chosen checkpoint count.
 */
export function applyQuestionCountToConfig(
  config: QuestGameConfig,
  requestedCount?: number | null
): QuestGameConfig {
  const targetCount = clampQuestionCount(requestedCount ?? config.targetQuestionCount);
  const questions =
    Array.isArray(config.questions) && config.questions.length > targetCount
      ? config.questions.slice(0, targetCount)
      : config.questions;

  return {
    ...config,
    questions,
    targetQuestionCount: targetCount,
  };
}

/**
 * Normalize accepted game mode identifiers to canonical GameMode ('car-game' | 'temple-run').
 */
export function normalizeGameMode(mode?: string | null): GameMode | null {
  if (mode === 'car-game' || mode === 'car_game') {
    return 'car-game';
  }
  if (mode === 'temple-run' || mode === 'temple_run') {
    return 'temple-run';
  }
  return null;
}

/**
 * Selects the canonical active game mode for Syllaborn checkpoints,
 * honoring a valid preferred mode or defaulting to 'car-game'.
 */
export function selectIntelligentGameMode(
  _topicTitle?: string,
  _description?: string,
  preferredMode?: string | null
): GameMode {
  return normalizeGameMode(preferredMode) || 'car-game';
}

/**
 * Validate that a game config has a valid topic, supported gameMode,
 * real non-empty questions, distinct options, and bounds-checked answer indices.
 */
export function validateGameConfig(config: unknown): config is QuestGameConfig {
  if (!config || typeof config !== 'object') return false;
  const candidate = config as Record<string, unknown>;

  const topic = candidate.topicTitle || candidate.topic;
  if (!topic || typeof topic !== 'string' || topic.trim().length === 0) {
    return false;
  }

  if (!normalizeGameMode(candidate.gameMode as string | undefined)) {
    return false;
  }

  if (!Array.isArray(candidate.questions) || candidate.questions.length === 0) {
    return false;
  }

  for (const rawQ of candidate.questions) {
    if (!rawQ || typeof rawQ !== 'object') return false;
    const q = rawQ as Record<string, unknown>;

    if (!q.question || typeof q.question !== 'string' || q.question.trim().length === 0) {
      return false;
    }

    if (!Array.isArray(q.options) || q.options.length < 2) {
      return false;
    }

    const cleanedOptions = q.options
      .filter((o): o is string => typeof o === 'string' && o.trim().length > 0)
      .map((o) => o.trim());
    if (cleanedOptions.length !== q.options.length) {
      return false;
    }

    const uniqueOptions = new Set(cleanedOptions.map((o) => o.toLowerCase()));
    if (uniqueOptions.size < 2) {
      return false;
    }

    if (
      typeof q.correctAnswerIndex !== 'number' ||
      !Number.isInteger(q.correctAnswerIndex) ||
      q.correctAnswerIndex < 0 ||
      q.correctAnswerIndex >= q.options.length
    ) {
      return false;
    }

    if (!q.explanation || typeof q.explanation !== 'string' || q.explanation.trim().length === 0) {
      return false;
    }
  }

  return true;
}

/**
 * Strictly validate and filter real syllabus questions and config fields.
 * Never fabricates fallback questions, generic options, or guessed answer indices.
 */
export function sanitizeGameConfig(config: QuestGameConfig): {
  valid: boolean;
  errors: string[];
  sanitizedConfig: QuestGameConfig;
} {
  const errors: string[] = [];
  const topic = (config.topicTitle || config.topic || '').trim();
  const normalizedMode = normalizeGameMode(config.gameMode);

  if (!topic) {
    errors.push('Game topic cannot be empty.');
  }

  if (!normalizedMode) {
    errors.push(`Unsupported game mode "${String(config.gameMode || '')}".`);
  }

  const validQuestions: GameQuestion[] = [];

  if (!Array.isArray(config.questions) || config.questions.length === 0) {
    errors.push('No syllabus questions are present for this quest.');
  } else {
    config.questions.forEach((q, idx) => {
      const questionText = typeof q.question === 'string' ? q.question.trim() : '';
      const cleanedOptions = Array.isArray(q.options)
        ? q.options
            .filter((o): o is string => typeof o === 'string' && o.trim().length > 0)
            .map((o) => o.trim())
        : [];
      const uniqueOptions = new Set(cleanedOptions.map((o) => o.toLowerCase()));
      const explanation = typeof q.explanation === 'string' ? q.explanation.trim() : '';
      const correctIdx = q.correctAnswerIndex;

      if (!questionText) {
        errors.push(`Question ${idx + 1} is missing question text.`);
        return;
      }

      if (cleanedOptions.length < 2 || uniqueOptions.size < 2) {
        errors.push(`Question "${questionText.slice(0, 40)}" must have at least 2 distinct options.`);
        return;
      }

      if (
        typeof correctIdx !== 'number' ||
        !Number.isInteger(correctIdx) ||
        correctIdx < 0 ||
        correctIdx >= cleanedOptions.length
      ) {
        errors.push(
          `Question "${questionText.slice(0, 40)}" has an invalid correctAnswerIndex (${String(correctIdx)}).`
        );
        return;
      }

      if (!explanation) {
        errors.push(`Question "${questionText.slice(0, 40)}" is missing an explanation.`);
        return;
      }

      validQuestions.push({
        id: q.id || `q-${idx}-${crypto.randomUUID()}`,
        question: questionText,
        options: cleanedOptions,
        correctAnswerIndex: correctIdx,
        explanation,
        hint: typeof q.hint === 'string' ? q.hint.trim() : '',
        sourceReference: q.sourceReference,
      });
    });
  }

  if (validQuestions.length === 0 && Array.isArray(config.questions) && config.questions.length > 0) {
    errors.push('No valid questions remained after syllabus validation.');
  }

  const sanitizedConfig: QuestGameConfig = {
    questId: config.questId,
    topic,
    topicTitle: topic,
    gameMode: normalizedMode || 'car-game',
    difficulty: config.difficulty || 'easy',
    questions: validQuestions,
    ...(typeof config.targetQuestionCount === 'number' && Number.isFinite(config.targetQuestionCount)
      ? { targetQuestionCount: clampQuestionCount(config.targetQuestionCount) }
      : {}),
    puzzleData: null,
  };

  return {
    valid: errors.length === 0 && topic.length > 0 && validQuestions.length > 0,
    errors,
    sanitizedConfig,
  };
}
