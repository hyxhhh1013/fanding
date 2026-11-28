import { REACTION_DURATION_MS } from "./constants";

export function reactionSecondsLeft(
  startedAt: string | null,
  nowMs: number = Date.now(),
): number {
  if (!startedAt) return 0;
  const end = new Date(startedAt).getTime() + REACTION_DURATION_MS;
  return Math.max(0, Math.ceil((end - nowMs) / 1000));
}

export function canFinalizeReactions(input: {
  startedAt: string | null;
  reactionCount: number;
  playerCount: number;
  nowMs?: number;
}): boolean {
  const { startedAt, reactionCount, playerCount } = input;
  if (!startedAt) return false;
  const nowMs = input.nowMs ?? Date.now();
  const elapsed = nowMs - new Date(startedAt).getTime();
  return elapsed >= REACTION_DURATION_MS || reactionCount >= playerCount;
}
