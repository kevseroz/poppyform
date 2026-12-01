/**
 * A small seeded random generator (mulberry32). Seeded, so every demo account gets the
 * same believable data and a bug in it can be reproduced.
 */
export function rng(seed: number) {
  let a = seed >>> 0
  const next = () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
  const int = (min: number, max: number) => min + Math.floor(next() * (max - min + 1))
  const pick = <T>(items: readonly T[]): T => items[Math.floor(next() * items.length)]!
  /** Picks a value with probability proportional to its weight. */
  const weighted = <T>(entries: readonly (readonly [T, number])[]): T => {
    let roll = next() * entries.reduce((sum, [, w]) => sum + w, 0)
    for (const [value, w] of entries) if ((roll -= w) < 0) return value
    return entries.at(-1)![0]
  }
  const chance = (p: number) => next() < p
  /** Each item is kept with its own probability; at least `min` are kept. */
  const some = <T>(entries: readonly (readonly [T, number])[], min = 1): T[] => {
    const kept = entries.filter(([, p]) => next() < p).map(([v]) => v)
    while (kept.length < min) {
      const v = pick(entries)[0]
      if (!kept.includes(v)) kept.push(v)
    }
    return kept
  }
  return { next, int, pick, weighted, chance, some }
}

export type Rng = ReturnType<typeof rng>
