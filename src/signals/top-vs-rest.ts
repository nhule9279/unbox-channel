import { TOP_VS_REST } from "../config.ts";
import { holm, mulberry32, shuffle } from "../stats.ts";
import type { ChannelSnapshot, Video } from "../types.ts";
import type { Trait } from "./traits.ts";
import type { UsualLevel } from "./usual-level.ts";

/**
 * Top videos vs the rest (PRD section 7). Spec: design/specs/2026-12-07-top-vs-rest-and-length.md.
 * Top videos are the measured videos labelled "outperformer (provisional)"; the rest are the other measured videos.
 * A trait is "more common among top videos (provisional)" when at least 3 top videos have it, the difference in
 * shares is at least 20 points, and it passes a permutation test corrected for the number of traits tried (Holm).
 * Pure: snapshot, usual level and traits in, numbers out. The shuffles come from a fixed seed.
 */

export interface TraitResult {
  id: string;
  label: string;
  phrase: string;
  judgment: boolean;
  /** [videos with the trait, videos whose answer is known] among top videos. */
  top: [number, number];
  rest: [number, number];
  differencePoints: number;
  p: number;
  reported: boolean;
  /** Top videos that have the trait, by ratio descending. */
  evidence: string[];
}

export interface TopVsRest {
  measured: boolean;
  notMeasured?: string;
  top: number;
  rest: number;
  /** Measured-or-not videos that have no ratio and are in neither group. */
  noRatio: number;
  tried: number;
  shuffles: number;
  /** Every tried trait, in the order given; only `reported` ones reach the report. */
  traits: TraitResult[];
}

/** Numeric floors are `number` so comment themes can pass minRest 5. The default stays TOP_VS_REST, whose minRest is 10. */
type Cfg = { [K in keyof typeof TOP_VS_REST]: (typeof TOP_VS_REST)[K] extends number ? number : (typeof TOP_VS_REST)[K] };

export function topVsRest(snapshot: ChannelSnapshot, usual: UsualLevel, traits: Trait[], cfg: Cfg = TOP_VS_REST): TopVsRest {
  const byId = new Map(snapshot.videos.map((v) => [v.id, v] as const));
  const ratioIds = new Set(usual.videos.map((v) => v.id));
  // Compared videos in snapshot order, so the shuffles depend only on the seed and that order.
  const compared: { video: Video; isTop: boolean; ratio: number }[] = [];
  const ratioOf = new Map(usual.videos.map((v) => [v.id, v] as const));
  for (const v of snapshot.videos) {
    const line = ratioOf.get(v.id);
    if (line) compared.push({ video: byId.get(v.id)!, isTop: line.outperformer, ratio: line.ratio });
  }
  const top = compared.filter((c) => c.isTop).length;
  const rest = compared.length - top;
  const base = { top, rest, noRatio: snapshot.videos.length - ratioIds.size, tried: 0, shuffles: 0, traits: [] as TraitResult[] };
  if (!usual.measured) return { ...base, measured: false, notMeasured: `Not measured: ${usual.notMeasured ?? "views relative to the usual level are not measured."}` };
  if (top < cfg.minTop || rest < cfg.minRest)
    return { ...base, measured: false, notMeasured: `Not measured: ${top} top videos and ${rest} others, ${cfg.minTop} and ${cfg.minRest} needed.` };

  // Answers per trait; a trait answered the same for every known video cannot differ and is not tried.
  const answers = traits
    .map((t) => ({ t, a: compared.map((c) => t.has(c.video)) }))
    .filter(({ a }) => {
      const known = a.filter((x) => x !== undefined);
      return known.some((x) => x) && known.some((x) => !x);
    });
  const m = answers.length;
  const shuffles = Math.max(cfg.minShuffles, cfg.shufflesPerTrait * m);

  const diff = (a: (boolean | undefined)[], labels: boolean[]) => {
    let th = 0, tk = 0, rh = 0, rk = 0;
    for (let i = 0; i < a.length; i++) {
      if (a[i] === undefined) continue;
      if (labels[i]) {
        tk++;
        if (a[i]) th++;
      } else {
        rk++;
        if (a[i]) rh++;
      }
    }
    return { th, tk, rh, rk, d: tk && rk ? th / tk - rh / rk : Number.NaN };
  };

  const labels = compared.map((c) => c.isTop);
  const real = answers.map(({ a }) => diff(a, labels));
  const atLeast = new Array<number>(m).fill(0);
  const rand = mulberry32(cfg.seed);
  for (let s = 0; s < shuffles; s++) {
    const shuffled = shuffle(labels, rand);
    for (let k = 0; k < m; k++) if (diff(answers[k]!.a, shuffled).d >= real[k]!.d - 1e-12) atLeast[k]!++;
  }
  const ps = atLeast.map((n) => (1 + n) / (1 + shuffles));
  const passes = holm(ps, cfg.alpha);

  const results: TraitResult[] = answers.map(({ t, a }, k) => {
    const r = real[k]!;
    const differencePoints = Number.isNaN(r.d) ? 0 : Math.round(r.d * 1000) / 10;
    const reported = r.th >= cfg.minTopWithTrait && r.d * 100 >= cfg.minDifferencePoints - 1e-9 && passes[k]!;
    const evidence = compared
      .filter((c, i) => c.isTop && a[i] === true)
      .sort((x, y) => y.ratio - x.ratio || (x.video.id < y.video.id ? -1 : 1))
      .map((c) => c.video.id);
    return { id: t.id, label: t.label, phrase: t.phrase, judgment: t.judgment === true, top: [r.th, r.tk], rest: [r.rh, r.rk], differencePoints, p: ps[k]!, reported, evidence };
  });
  return { ...base, measured: true, tried: m, shuffles, traits: results };
}

/** Markdown lines for the comparison. "(provisional)" is always printed with a reported trait. */
export function topVsRestLines(r: TopVsRest, titleOf: (id: string) => string): string[] {
  if (!r.measured) return [r.notMeasured!];
  const out: string[] = [];
  for (const t of r.traits.filter((x) => x.reported)) {
    out.push(`- ${t.label}: ${t.top[0]} of ${t.top[1]} top videos vs ${t.rest[0]} of ${t.rest[1]} others · more common among top videos (provisional)${t.judgment ? " · judgment" : ""}`);
    out.push(`  Evidence: ${t.evidence.map(titleOf).join("; ")}`);
  }
  const n = r.traits.filter((x) => x.reported).length;
  out.push(
    n
      ? `${r.tried} traits tried, ${n} more common among top videos (significance corrected for ${r.tried} tries, ${r.shuffles.toLocaleString("en-US")} shuffles).`
      : `No trait is clearly more common among top videos (${r.tried} tried).`,
  );
  if (r.noRatio) out.push(`${r.noRatio} videos have no ratio and are not compared.`);
  return out;
}
