export const REVEAL_TAP_WINDOW_MS = 5000;
export const REVEAL_TAP_MIN_COUNT = 2;

export function minTapRequired(playerCount: number): number {
  return Math.min(REVEAL_TAP_MIN_COUNT, playerCount);
}

export function revealTapSecondsLeft(
  startedAt: string | null,
  nowMs: number = Date.now(),
): number {
  if (!startedAt) return Math.ceil(REVEAL_TAP_WINDOW_MS / 1000);
  const end = new Date(startedAt).getTime() + REVEAL_TAP_WINDOW_MS;
  return Math.max(0, Math.ceil((end - nowMs) / 1000));
}

export function isRevealTapWindowOpen(
  startedAt: string | null,
  nowMs: number = Date.now(),
): boolean {
  if (!startedAt) return false;
  return nowMs < new Date(startedAt).getTime() + REVEAL_TAP_WINDOW_MS;
}

export function evaluateRevealTap(input: {
  tapCount: number;
  playerCount: number;
  startedAt: string | null;
  nowMs?: number;
}): {
  canReveal: boolean;
  perfect: boolean;
  windowOpen: boolean;
  secondsLeft: number;
} {
  const nowMs = input.nowMs ?? Date.now();
  const { tapCount, playerCount, startedAt } = input;
  const minRequired = minTapRequired(playerCount);
  const windowOpen = isRevealTapWindowOpen(startedAt, nowMs);
  const secondsLeft = revealTapSecondsLeft(startedAt, nowMs);
  const perfect = tapCount >= playerCount && playerCount > 0;

  if (!startedAt) {
    return { canReveal: false, perfect: false, windowOpen: false, secondsLeft };
  }

  const windowClosed = !windowOpen;
  const canReveal =
    tapCount >= minRequired && (perfect || windowClosed || (windowOpen && tapCount >= minRequired));

  return { canReveal, perfect, windowOpen, secondsLeft };
}
