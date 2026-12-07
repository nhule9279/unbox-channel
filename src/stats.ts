export function median(xs: number[]): number | undefined {
  if (xs.length === 0) return undefined;
  const s = [...xs].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 ? s[mid]! : (s[mid - 1]! + s[mid]!) / 2;
}

/** A ratio as the report prints it: one decimal, half away from zero. The outperformer label is decided on this number. */
export function ratioShown(x: number): number {
  return (Math.sign(x) * Math.round(Math.abs(x) * 10 + 1e-9)) / 10;
}

/** The q-th quantile (0–1) with linear interpolation between order statistics (the usual "type 7"). */
export function quantile(xs: number[], q: number): number | undefined {
  if (xs.length === 0) return undefined;
  const s = [...xs].sort((a, b) => a - b);
  const pos = (s.length - 1) * q;
  const lo = Math.floor(pos);
  const hi = Math.ceil(pos);
  return s[lo]! + (s[hi]! - s[lo]!) * (pos - lo);
}

/** A small seeded random generator (mulberry32). The same seed always gives the same sequence. */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Fisher–Yates shuffle of a copy, driven by `rand`. */
export function shuffle<T>(xs: readonly T[], rand: () => number): T[] {
  const out = [...xs];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [out[i], out[j]] = [out[j]!, out[i]!];
  }
  return out;
}

/**
 * Holm's step-down correction: which p-values pass at family-wise level alpha.
 * Sorted ascending, the i-th of m (from 0) passes when p ≤ alpha / (m − i) and every smaller one passed.
 * Ties keep their input order, so the result is stable.
 */
export function holm(ps: number[], alpha: number): boolean[] {
  const order = ps.map((p, i) => [p, i] as const).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const pass = new Array<boolean>(ps.length).fill(false);
  for (let k = 0; k < order.length; k++) {
    if (order[k]![0] > alpha / (order.length - k)) break;
    pass[order[k]![1]] = true;
  }
  return pass;
}

/**
 * Gaps in days between uploads, from dates in upload order, oldest first (undefined = no date).
 * A gap between two dated uploads with undated uploads in between is divided by the number of
 * uploads it spans and counted once per upload, so a skipped upload does not read as a long gap.
 */
export function uploadGapsDays(dates: (number | undefined)[]): number[] {
  const gaps: number[] = [];
  let last: number | undefined;
  dates.forEach((d, i) => {
    if (d === undefined) return;
    if (last !== undefined) {
      const span = i - last;
      for (let k = 0; k < span; k++) gaps.push((d - dates[last]!) / span / 86_400_000);
    }
    last = i;
  });
  return gaps;
}
