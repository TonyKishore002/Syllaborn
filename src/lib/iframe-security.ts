import { GameMode } from '../types';

export interface IframeCompletionValidationInput {
  origin: string;
  source: MessageEventSource | null;
  data: unknown;
  expectedOrigin: string;
  expectedSource: MessageEventSource | null;
  expectedQuestId: string;
  expectedSessionToken: string;
  expectedTotalQuestions: number;
  expectedGameMode?: GameMode;
}

export type IframeCompletionValidationResult =
  | {
      valid: true;
      gameMode: GameMode;
      score: number;
      questId: string;
      questionsAnswered: number;
      totalQuestions: number;
    }
  | { valid: false; reason: string };

function normalizeCompletedGameMode(rawMode: unknown): GameMode | null {
  if (rawMode === 'car-game' || rawMode === 'car_game') return 'car-game';
  if (rawMode === 'temple-run' || rawMode === 'temple_run') return 'temple-run';
  return null;
}

/**
 * Validates incoming GAME_COMPLETE messages sent by Syllaborn game iframes.
 * Rejects untrusted origins, unexpected sources, mismatched game modes,
 * mismatched quest/session IDs, incomplete question runs, or manipulated scores.
 */
export function validateIframeCompletionEvent(
  input: IframeCompletionValidationInput
): IframeCompletionValidationResult {
  if (!input.expectedOrigin || input.origin !== input.expectedOrigin) {
    return { valid: false, reason: 'Untrusted origin' };
  }

  if (!input.expectedSource || input.source !== input.expectedSource) {
    return { valid: false, reason: 'Unexpected message source' };
  }

  if (!input.data || typeof input.data !== 'object') {
    return { valid: false, reason: 'Empty message payload' };
  }

  const payload = input.data as Record<string, unknown>;
  if (payload.type !== 'GAME_COMPLETE') {
    return { valid: false, reason: 'Unsupported message type' };
  }

  const normalizedMode = normalizeCompletedGameMode(payload.gameMode);
  const expectedMode: GameMode = input.expectedGameMode || 'car-game';
  if (!normalizedMode || normalizedMode !== expectedMode) {
    return { valid: false, reason: 'Mismatched game mode' };
  }

  if (typeof payload.questId !== 'string' || payload.questId !== input.expectedQuestId) {
    return { valid: false, reason: 'Mismatched quest identifier' };
  }

  if (
    typeof payload.sessionToken !== 'string' ||
    !input.expectedSessionToken ||
    payload.sessionToken !== input.expectedSessionToken
  ) {
    return { valid: false, reason: 'Invalid or mismatched session token' };
  }

  if (payload.completed !== true) {
    return { valid: false, reason: 'Run not marked completed' };
  }

  if (
    typeof payload.totalQuestions !== 'number' ||
    !Number.isInteger(payload.totalQuestions) ||
    input.expectedTotalQuestions <= 0 ||
    payload.totalQuestions !== input.expectedTotalQuestions
  ) {
    return { valid: false, reason: 'Invalid question total' };
  }

  if (
    typeof payload.questionsAnswered !== 'number' ||
    !Number.isInteger(payload.questionsAnswered) ||
    payload.questionsAnswered !== payload.totalQuestions
  ) {
    return { valid: false, reason: 'Not all syllabus questions mastered' };
  }

  const maxAllowedScore = input.expectedTotalQuestions * 1000;
  if (
    typeof payload.score !== 'number' ||
    !Number.isFinite(payload.score) ||
    payload.score < 0 ||
    payload.score > maxAllowedScore
  ) {
    return { valid: false, reason: 'Invalid completion score' };
  }

  return {
    valid: true,
    gameMode: normalizedMode,
    score: Math.round(payload.score),
    questId: payload.questId,
    questionsAnswered: payload.questionsAnswered,
    totalQuestions: payload.totalQuestions,
  };
}
