import { INFLECTION } from "../config.ts";
import { median } from "../stats.ts";
import type { ChannelSnapshot, Video } from "../types.ts";
import type { Trait } from "./traits.ts";
import { eligibleVideos } from "./usual-level.ts";

/**
 * Inflection point (PRD R1): where the channel's usual level rose clearly and stayed up.
 * Spec: design/specs/2026-12-07-inflection-point.md. Pure: snapshot, reference time and traits in, numbers out.
 * Rises only. Provisional until calibration (#17).
 */

export interface InflectionChange {
  id: string;
  label: string;
  judgment: boolean;
  before: [number, number];
  after: [number, number];
}

export interface Inflection {
  found: boolean;
  /** Why there is no point, in plain words. */
  reason?: string;
  /** Set when the rule could not run at all (for example no reference time), in plain words. */
  notMeasured?: string;
  /** Eligible videos looked at. */
  of: number;
  /** 1-based position in upload order among eligible videos (oldest = 1) of the first video after the rise. */
  position?: number;
  videoId?: string;
  date?: string;
  /** When the point has no date: the nearest dated videos on each side. */
  dateBetween?: [string, string];
  /** Usual level before and after (medians of 10 videos each side). */
  before?: number;
  after?: number;
  rise?: number;
  /** Other separate rises that pass the rule. */
  otherRises: number[];
  /** Compared sides: videos on each side, median gap in days (when dated), median length. */
  sides?: { beforeVideos: number; afterVideos: number; gapDays: [number | undefined, number | undefined]; lengthSeconds: [number | undefined, number | undefined] };
  changes: InflectionChange[];
}

type Cfg = typeof INFLECTION;
const dateOf = (s: string | undefined) => (s === undefined || Number.isNaN(Date.parse(s)) ? undefined : Date.parse(s));

export function inflection(snapshot: ChannelSnapshot, now: number, traits: Trait[], cfg: Cfg = INFLECTION): Inflection {
  const vids = eligibleVideos(snapshot, now).eligible.slice().reverse(); // oldest first
  const n = vids.length;
  const none = (reason: string): Inflection => ({ found: false, reason, of: n, otherRises: [], changes: [] });
  if (n < cfg.minEligible) return none(`${n} eligible videos, ${cfg.minEligible} needed.`);
  const v = vids.map((x) => x.views!);
  const med = (a: number, b: number) => median(v.slice(a, b))!;
  const B = (p: number) => med(p - cfg.before, p);
  const passes = (p: number) => {
    if (p < cfg.minBefore || p + cfg.heldFor - 1 + cfg.rolling - 1 > n - 1) return false;
    const b = B(p);
    if (b < cfg.minLevel) return false;
    for (let i = p; i < p + cfg.heldFor; i++) if (med(i, i + cfg.rolling) < cfg.minRise * b) return false;
    return med(p, n) >= cfg.minRise * b;
  };
  const A = (p: number) => med(p, Math.min(p + cfg.before, n));
  const cost = (p: number) => {
    const [b, a] = [Math.log(B(p)), Math.log(A(p))];
    let c = 0;
    for (let i = p - cfg.before; i < p; i++) c += Math.abs(Math.log(Math.max(v[i]!, 1)) - b);
    for (let i = p; i < Math.min(p + cfg.before, n); i++) c += Math.abs(Math.log(Math.max(v[i]!, 1)) - a);
    return c;
  };
  // Runs of consecutive passing positions; one position per run, the best split, ties to the earliest.
  const runs: number[][] = [];
  for (let p = 0; p < n; p++) if (passes(p)) (runs.at(-1)?.at(-1) === p - 1 ? runs.at(-1)! : runs[runs.push([]) - 1]!).push(p);
  if (runs.length === 0) return none(`the usual level never rose ${cfg.minRise}× and held for ${cfg.heldFor} videos (${n} eligible videos).`);
  const picks = runs.map((run) => run.reduce((best, p) => (cost(p) < cost(best) - 1e-12 ? p : best)));
  const p = picks.reduce((best, q) => (A(q) / B(q) > A(best) / B(best) + 1e-12 ? q : best));
  const before = B(p);
  const after = A(p);
  const video = vids[p]!;
  const out: Inflection = {
    found: true,
    of: n,
    position: p + 1,
    videoId: video.id,
    before,
    after,
    rise: after / before,
    otherRises: picks.filter((q) => q !== p).map((q) => q + 1),
    changes: [],
  };
  const d = dateOf(video.publishedAt);
  if (d !== undefined) out.date = new Date(d).toISOString().slice(0, 10);
  else {
    const prev = vids.slice(0, p).reverse().find((x) => dateOf(x.publishedAt) !== undefined);
    const next = vids.slice(p + 1).find((x) => dateOf(x.publishedAt) !== undefined);
    if (prev && next) out.dateBetween = [new Date(dateOf(prev.publishedAt)!).toISOString().slice(0, 10), new Date(dateOf(next.publishedAt)!).toISOString().slice(0, 10)];
  }

  const beforeSide = vids.slice(Math.max(0, p - cfg.compareWindow), p);
  const afterSide = vids.slice(p, p + cfg.compareWindow);
  const gap = (side: Video[]) => medianGapDays(side.map((x) => dateOf(x.publishedAt)), cfg.datedShareForCadence);
  const len = (side: Video[]) => median(side.map((x) => x.durationSeconds).filter((x): x is number => x !== undefined));
  out.sides = { beforeVideos: beforeSide.length, afterVideos: afterSide.length, gapDays: [gap(beforeSide), gap(afterSide)], lengthSeconds: [len(beforeSide), len(afterSide)] };

  const count = (t: Trait, side: Video[]): [number, number] => {
    const a = side.map((x) => t.has(x)).filter((x) => x !== undefined);
    return [a.filter(Boolean).length, a.length];
  };
  const share = ([h, k]: [number, number]) => (k ? h / k : 0);
  out.changes = traits
    .map((t) => ({ id: t.id, label: t.label, judgment: t.judgment === true, before: count(t, beforeSide), after: count(t, afterSide) }))
    .filter((c) => {
      const diff = (share(c.after) - share(c.before)) * 100;
      const more = diff >= 0 ? c.after[0] : c.before[0];
      return Math.abs(diff) >= cfg.minChangePoints - 1e-9 && more >= cfg.minChangeVideos;
    })
    .sort((x, y) => Math.abs(share(y.after) - share(y.before)) - Math.abs(share(x.after) - share(x.before)) || (x.id < y.id ? -1 : x.id > y.id ? 1 : 0))
    .slice(0, cfg.maxChanges);
  return out;
}

const clock = (s: number) => `${Math.floor(Math.round(s) / 60)}:${String(Math.round(s) % 60).padStart(2, "0")}`;
const about = (x: number) => `about ${Number(x.toPrecision(2)).toLocaleString("en-US")}`;
const provisional = () => (INFLECTION.provisional ? " (provisional)" : "");

/**
 * Median gap in days between uploads, from dates in upload order (undefined = no date).
 * A gap between two dated uploads that has undated uploads in between is divided by the
 * number of uploads it spans, so a skipped upload does not read as a gap twice as long.
 * Undefined when fewer than `minDatedShare` of the uploads are dated.
 */
export function medianGapDays(dates: (number | undefined)[], minDatedShare: number): number | undefined {
  if (dates.filter((x) => x !== undefined).length < minDatedShare * dates.length) return undefined;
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
  return gaps.length ? median(gaps) : undefined;
}

/** Markdown lines. Every line is relative to the usual level and says so. */
export function inflectionLines(r: Inflection): string[] {
  if (r.notMeasured) return [`Not measured: ${r.notMeasured}`];
  if (!r.found) return [`No clear inflection: ${r.reason}`];
  const where = `upload ${r.position} of ${r.of}${r.date ? ` (${r.date})` : r.dateBetween ? ` (between ${r.dateBetween[0]} and ${r.dateBetween[1]})` : ""}`;
  const out = [
    `Unbox estimate · not YouTube data. The usual level rose about ${r.rise!.toFixed(1)}× around ${where} and stayed there${provisional()}: ${about(r.before!)} views before, ${about(r.after!)} after.`,
  ];
  if (r.otherRises.length) out.push(`${r.otherRises.length} other rise${r.otherRises.length === 1 ? "" : "s"} pass${r.otherRises.length === 1 ? "es" : ""} the rule (upload ${r.otherRises.join(", ")}).`);
  const s = r.sides!;
  out.push("", `Around this point (${s.beforeVideos} videos before, ${s.afterVideos} after; seen around the point, not tested; correlation, not cause):`);
  for (const c of r.changes) out.push(`- ${c.label}: before ${c.before[0]} of ${c.before[1]}, after ${c.after[0]} of ${c.after[1]}${c.judgment ? " · judgment" : ""}`);
  const lenOf = (x: number | undefined) => (x === undefined ? "n/a" : clock(x));
  out.push(`- Median length: before ${lenOf(s.lengthSeconds[0])}, after ${lenOf(s.lengthSeconds[1])}`);
  const gapOf = (x: number | undefined) => (x === undefined ? `n/a (fewer than ${Math.round(INFLECTION.datedShareForCadence * 100)}% of the videos on that side are dated)` : `${Math.round(x)} days`);
  out.push(`- Upload gap: before ${gapOf(s.gapDays[0])}, after ${gapOf(s.gapDays[1])}`);
  return out;
}
