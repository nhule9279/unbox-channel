import { INFLECTION, OUTPERFORMER, TITLE_FRAMES } from "../config.ts";
import type { ChannelTeardown } from "../teardown.ts";

/**
 * The headline: one sentence chosen by code from fixed templates, the first whose condition holds
 * (spec: design/specs/2026-12-07-html-report.md, section 1). Templates fill in only numbers, counts and
 * code-made phrases, never agent text.
 */

export type TemplateId = "H1" | "H2" | "H3" | "H4" | "H5" | "H6" | "H7";

export interface Headline {
  template: TemplateId;
  text: string;
  /** Rests on the usual level: "Unbox estimate · not YouTube data" is printed under it. */
  estimate: boolean;
}

const prov = (flag: boolean) => (flag ? " (provisional)" : "");

/** Every template, so tests can run them all with every phrase. */
export const TEMPLATES = {
  H1: (n: number, m: number, phrase: string) => `${n} of ${m} channels share this: ${phrase}`,
  H2: (rise: string, where: string) => `This channel's usual level rose about ${rise}× around ${where} and stayed there${prov(INFLECTION.provisional)}`,
  H3: (a: number, b: number, phrase: string, c: number, d: number) => `${a} of the ${b} videos furthest above this channel's usual level ${phrase}, vs ${c} of ${d} others${prov(OUTPERFORMER.provisional)}`,
  H4: (phrase: string, n: number, m: number) => `${phrase}, in ${n} of ${m} videos read · recurrence high (provisional)`,
  H5: (n: number, m: number, pattern: string) => `${n} of ${m} titles share one title frame: "${pattern}"`,
  H6: (m: number, k: number) => `No clear pattern yet: ${m} long-form videos, ${k} at ${OUTPERFORMER.ratio.toFixed(1)}× or more${prov(OUTPERFORMER.provisional)}`,
  H7: (reason: string) => `No clear pattern: ${reason}`,
} as const;

/** The same templates in Vietnamese. `(provisional)` is printed only where the English template prints it. */
export const TEMPLATES_VI = {
  H1: (n: number, m: number, phrase: string) => `${n} trên ${m} kênh có điểm chung này: ${phrase}`,
  H2: (rise: string, where: string) => `Mức thường ngày của kênh này tăng khoảng ${rise}× quanh ${where} và giữ ở mức đó${prov(INFLECTION.provisional)}`,
  H3: (a: number, b: number, phrase: string, c: number, d: number) => `Trong ${b} video đứng xa nhất so với mức thường ngày của kênh, ${a} video ${phrase}, so với ${c} trên ${d} video còn lại${prov(OUTPERFORMER.provisional)}`,
  H4: (phrase: string, n: number, m: number) => `${phrase}, thấy ở ${n} trên ${m} video đã đọc · mức lặp lại cao (provisional)`,
  H5: (n: number, m: number, pattern: string) => `${n} trên ${m} tiêu đề dùng cùng một khung tiêu đề: "${pattern}"`,
  H6: (m: number, k: number) => `Chưa thấy mẫu rõ: ${m} video dài, ${k} video từ ${OUTPERFORMER.ratio.toFixed(1)}× trở lên${prov(OUTPERFORMER.provisional)}`,
  H7: (reason: string) => `Chưa thấy mẫu rõ: ${reason}`,
} as const;

/** The reported trait the headline uses for H3: lowest p, then the largest difference. */
export function reportedTrait(t: ChannelTeardown) {
  return t.topVsRest.traits.filter((x) => x.reported).sort((a, b) => a.p - b.p || b.differencePoints - a.differencePoints || (a.id < b.id ? -1 : 1))[0];
}

export function headline(t: ChannelTeardown, extras: { frame?: { pattern: string; titles: string[]; of: number } } = {}): Headline {
  const inf = t.inflection;
  if (inf.found) {
    const where = `upload ${inf.position} of ${inf.of}${inf.date ? ` (${inf.date})` : ""}`;
    return { template: "H2", text: TEMPLATES.H2(inf.rise!.toFixed(1), where), estimate: true };
  }
  const x = reportedTrait(t);
  if (x) {
    return { template: "H3", text: TEMPLATES.H3(x.top[0], x.top[1], x.phrase, x.rest[0], x.rest[1]), estimate: true };
  }
  const f = extras.frame;
  if (f && f.titles.length >= TITLE_FRAMES.changeLineMinShare * f.of) return { template: "H5", text: TEMPLATES.H5(f.titles.length, f.of, f.pattern), estimate: false };
  if (t.usualLevel.measured) return { template: "H6", text: TEMPLATES.H6(t.videos, t.usualLevel.outperformer.count), estimate: true };
  const reason = (t.usualLevel.notMeasured ?? "no part could be measured").replace(/^Not measured: /, "").replace(/\.$/, "");
  return { template: "H7", text: TEMPLATES.H7(reason), estimate: false };
}
