import { describe, it, expect, vi, afterEach } from 'vitest';
import {
  castRedSpellTransition,
  consumeSwordsmanGhostSummon,
  isRedSpellCasting,
  markSwordsmanGhostSummon,
  resetSpellTransitionState,
} from '../../src/lib/spell-transition';

describe('Landing -> Home Swordsman Ghost Summon Transition', () => {
  afterEach(() => {
    resetSpellTransitionState();
    vi.restoreAllMocks();
  });

  it('queues and consumes the one-shot center Swordsman red ghost summon flag', () => {
    expect(consumeSwordsmanGhostSummon()).toBe(false);

    markSwordsmanGhostSummon();
    expect(consumeSwordsmanGhostSummon()).toBe(true);
    expect(consumeSwordsmanGhostSummon()).toBe(false);
  });

  it('marks the Swordsman ghost summon and invokes navigate cleanly without blocking the page', async () => {
    const navigateSpy = vi.fn();

    const started = await castRedSpellTransition({
      to: '/dashboard',
      navigate: navigateSpy,
      originX: 320,
      originY: 180,
    });

    expect(started).toBe(true);
    expect(navigateSpy).toHaveBeenCalledWith('/dashboard');
    expect(consumeSwordsmanGhostSummon()).toBe(true);
    expect(isRedSpellCasting()).toBe(false);
  });
});
