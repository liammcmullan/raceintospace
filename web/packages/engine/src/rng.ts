/**
 * Deterministic Mulberry32 PRNG so every campaign, mission roll, undo,
 * and multiplayer sync is 100% reproducible.
 */
export interface RngResult<T> {
  value: T;
  nextState: number;
}

export function nextFloat(state: number): RngResult<number> {
  let t = (state + 0x6d2b79f5) | 0;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  const value = ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  return { value, nextState: (state + 0x6d2b79f5) | 0 };
}

export function nextInt(state: number, min: number, max: number): RngResult<number> {
  const { value, nextState } = nextFloat(state);
  const intVal = Math.floor(value * (max - min + 1)) + min;
  return { value: intVal, nextState };
}

/** Roll 1..100 inclusive */
export function rollPercent(state: number): RngResult<number> {
  return nextInt(state, 1, 100);
}
