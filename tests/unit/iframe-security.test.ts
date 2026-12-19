import { describe, it, expect } from 'vitest';
import { validateIframeCompletionEvent } from '../../src/lib/iframe-security';

describe('Iframe postMessage Completion Security', () => {
  const expectedSource = { id: 'iframe-window' } as unknown as MessageEventSource;
  const attackerSource = { id: 'other-window' } as unknown as MessageEventSource;

  const basePayload = {
    type: 'GAME_COMPLETE',
    gameMode: 'car-game',
    questId: 'quest-algorithms-1',
    sessionToken: 'token-abc-123',
    score: 400,
    questionsAnswered: 4,
    totalQuestions: 4,
    completed: true,
  };

  it('accepts a strictly validated completion message matching origin, source, token, questId, and mastery count', () => {
    const result = validateIframeCompletionEvent({
      origin: 'https://syllaborn.app',
      source: expectedSource,
      data: basePayload,
      expectedOrigin: 'https://syllaborn.app',
      expectedSource,
      expectedQuestId: 'quest-algorithms-1',
      expectedSessionToken: 'token-abc-123',
      expectedTotalQuestions: 4,
    });

    expect(result.valid).toBe(true);
    if (result.valid) {
      expect(result.score).toBe(400);
      expect(result.questionsAnswered).toBe(4);
    }
  });

  it('rejects forged messages from untrusted origins', () => {
    const result = validateIframeCompletionEvent({
      origin: 'https://evil.example',
      source: expectedSource,
      data: basePayload,
      expectedOrigin: 'https://syllaborn.app',
      expectedSource,
      expectedQuestId: 'quest-algorithms-1',
      expectedSessionToken: 'token-abc-123',
      expectedTotalQuestions: 4,
    });

    expect(result.valid).toBe(false);
  });

  it('rejects forged messages from unexpected window sources', () => {
    const result = validateIframeCompletionEvent({
      origin: 'https://syllaborn.app',
      source: attackerSource,
      data: basePayload,
      expectedOrigin: 'https://syllaborn.app',
      expectedSource,
      expectedQuestId: 'quest-algorithms-1',
      expectedSessionToken: 'token-abc-123',
      expectedTotalQuestions: 4,
    });

    expect(result.valid).toBe(false);
  });

  it('rejects messages with mismatched session tokens or questIds', () => {
    const badToken = validateIframeCompletionEvent({
      origin: 'https://syllaborn.app',
      source: expectedSource,
      data: { ...basePayload, sessionToken: 'forged-token' },
      expectedOrigin: 'https://syllaborn.app',
      expectedSource,
      expectedQuestId: 'quest-algorithms-1',
      expectedSessionToken: 'token-abc-123',
      expectedTotalQuestions: 4,
    });
    expect(badToken.valid).toBe(false);

    const badQuest = validateIframeCompletionEvent({
      origin: 'https://syllaborn.app',
      source: expectedSource,
      data: { ...basePayload, questId: 'wrong-quest' },
      expectedOrigin: 'https://syllaborn.app',
      expectedSource,
      expectedQuestId: 'quest-algorithms-1',
      expectedSessionToken: 'token-abc-123',
      expectedTotalQuestions: 4,
    });
    expect(badQuest.valid).toBe(false);
  });

  it('rejects incomplete runs where fewer than totalQuestions were mastered', () => {
    const incomplete = validateIframeCompletionEvent({
      origin: 'https://syllaborn.app',
      source: expectedSource,
      data: { ...basePayload, questionsAnswered: 2 },
      expectedOrigin: 'https://syllaborn.app',
      expectedSource,
      expectedQuestId: 'quest-algorithms-1',
      expectedSessionToken: 'token-abc-123',
      expectedTotalQuestions: 4,
    });

    expect(incomplete.valid).toBe(false);
  });

  it('rejects manipulated scores outside permitted bounds', () => {
    const overMax = validateIframeCompletionEvent({
      origin: 'https://syllaborn.app',
      source: expectedSource,
      data: { ...basePayload, score: 999999 },
      expectedOrigin: 'https://syllaborn.app',
      expectedSource,
      expectedQuestId: 'quest-algorithms-1',
      expectedSessionToken: 'token-abc-123',
      expectedTotalQuestions: 4,
    });
    expect(overMax.valid).toBe(false);

    const negative = validateIframeCompletionEvent({
      origin: 'https://syllaborn.app',
      source: expectedSource,
      data: { ...basePayload, score: -50 },
      expectedOrigin: 'https://syllaborn.app',
      expectedSource,
      expectedQuestId: 'quest-algorithms-1',
      expectedSessionToken: 'token-abc-123',
      expectedTotalQuestions: 4,
    });
    expect(negative.valid).toBe(false);
  });

  it('validates temple-run completions cleanly and rejects mode mismatches', () => {
    const validTempleRun = validateIframeCompletionEvent({
      origin: 'https://syllaborn.app',
      source: expectedSource,
      data: { ...basePayload, gameMode: 'temple-run' },
      expectedOrigin: 'https://syllaborn.app',
      expectedSource,
      expectedQuestId: 'quest-algorithms-1',
      expectedSessionToken: 'token-abc-123',
      expectedTotalQuestions: 4,
      expectedGameMode: 'temple-run',
    });
    expect(validTempleRun.valid).toBe(true);
    if (validTempleRun.valid) {
      expect(validTempleRun.gameMode).toBe('temple-run');
    }

    const modeMismatch = validateIframeCompletionEvent({
      origin: 'https://syllaborn.app',
      source: expectedSource,
      data: { ...basePayload, gameMode: 'car-game' },
      expectedOrigin: 'https://syllaborn.app',
      expectedSource,
      expectedQuestId: 'quest-algorithms-1',
      expectedSessionToken: 'token-abc-123',
      expectedTotalQuestions: 4,
      expectedGameMode: 'temple-run',
    });
    expect(modeMismatch.valid).toBe(false);
  });
});
