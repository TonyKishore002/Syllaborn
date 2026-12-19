export interface RedSpellNavigateParams {
  to: string;
  navigate: (to: string) => void;
  originX?: number;
  originY?: number;
}

let pendingGhostSummon = false;
let isNavigating = false;

/**
 * Eagerly preloads the main application shell and home dashboard chunks
 * so transforming from the landing page to home renders without a fallback spinner.
 */
export function preloadHomeAppChunks(): Promise<void> {
  return Promise.all([
    import('../components/layout/AppLayout').catch(() => null),
    import('../pages/DashboardPage').catch(() => null),
  ]).then(() => undefined);
}

/**
 * Marks a one-shot center Swordsman red-ghost/smoke/fog/fire summon on the next Home mount.
 */
export function markSwordsmanGhostSummon(): void {
  pendingGhostSummon = true;
}

/**
 * Consumes the pending Swordsman ghost summon flag (returns true once per transition).
 */
export function consumeSwordsmanGhostSummon(): boolean {
  if (!pendingGhostSummon) return false;
  pendingGhostSummon = false;
  return true;
}

export function resetSpellTransitionState(): void {
  pendingGhostSummon = false;
  isNavigating = false;
}

export function isRedSpellCasting(): boolean {
  return isNavigating;
}

/**
 * Transforms smoothly from the landing page to the target route so the page UI
 * appears normally while the center Swordsman emerges with red ghost, smoke, fog, and fire.
 */
export async function castRedSpellTransition(params: RedSpellNavigateParams): Promise<boolean> {
  if (isNavigating) return false;
  isNavigating = true;

  try {
    markSwordsmanGhostSummon();

    if (params.to === '/dashboard') {
      await Promise.race([
        preloadHomeAppChunks(),
        new Promise<void>((resolve) => globalThis.setTimeout(resolve, 250)),
      ]);
    }

    const doc = typeof document !== 'undefined' ? (document as Document & {
      startViewTransition?: (cb: () => void) => { finished: Promise<void> };
    }) : null;

    if (doc && typeof doc.startViewTransition === 'function') {
      const vt = doc.startViewTransition(() => {
        params.navigate(params.to);
      });
      await vt.finished.catch(() => {});
    } else {
      params.navigate(params.to);
    }

    return true;
  } finally {
    isNavigating = false;
  }
}
