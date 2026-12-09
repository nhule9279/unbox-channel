import { INFLECTION, OUTPERFORMER } from "../config.ts";
import type { Report } from "./build.ts";
import { esc, TIMELINE_EN, TIMELINE_VI } from "./wording.ts";

/** Inline SVG timeline: views per video, the usual level as a line, outperformers highlighted, the inflection marked. No script. */

const W = 1100;
const H = 400;
const L = 64;
const R = 24;
const T = 58;
const B = 36;

/** Drawn on the white chart card. Ordinary marks are dark enough to read there; standouts stay magenta. */
const LABEL = "#5c6578";
const GRID = "#d4cdc2";
const STEM = "#6b7486";
const POINT = "#4a5568";
const LEVEL = "#1b7a45";
const HOT = "#e8175d";
const TURN = "#8a5a12";

const short = (x: number) => (x >= 1e6 ? `${+(x / 1e6).toFixed(1)}M` : x >= 1e3 ? `${+(x / 1e3).toFixed(1)}k` : String(Math.round(x)));
const cut = (s: string, n = 40) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);

/**
 * x value of each point: its upload order, or on the date axis its date in ms. On the date axis an
 * undated point is placed between its dated neighbours in upload order (evenly, by order), or at the
 * nearest dated neighbour when it has one on one side only, so it never lands off the date scale.
 */
export function xValues(tl: Report["timeline"]): number[] {
  const pts = tl.points;
  if (tl.axis !== "date") return pts.map((p) => p.order);
  const d = pts.map((p) => (p.date && !Number.isNaN(Date.parse(p.date)) ? Date.parse(p.date) : undefined));
  return d.map((x, i) => {
    if (x !== undefined) return x;
    let a = i - 1;
    while (a >= 0 && d[a] === undefined) a--;
    let b = i + 1;
    while (b < d.length && d[b] === undefined) b++;
    if (a >= 0 && b < d.length) return d[a]! + ((d[b]! - d[a]!) * (i - a)) / (b - a);
    return a >= 0 ? d[a]! : b < d.length ? d[b]! : pts[i]!.order;
  });
}

export function timelineSvg(tl: Report["timeline"], lang: "en" | "vi" = "en"): string {
  const copy = lang === "vi" ? TIMELINE_VI : TIMELINE_EN;
  const pts = tl.points;
  if (pts.length === 0) return `<svg viewBox="0 0 ${W} 60" role="img"><title>${copy.empty}</title></svg>`;
  const xs = xValues(tl);
  const [x0, x1] = [Math.min(...xs), Math.max(...xs)];
  const X = (x: number) => L + ((x - x0) / Math.max(1, x1 - x0)) * (W - L - R);
  const maxV = Math.max(...pts.map((p) => p.views), 1);
  const minV = Math.max(1, Math.min(...pts.map((p) => p.views)));
  const Y = tl.log
    ? (v: number) => T + (1 - (Math.log10(Math.max(v, 1)) - Math.log10(minV)) / Math.max(1e-9, Math.log10(maxV) - Math.log10(minV))) * (H - T - B)
    : (v: number) => T + (1 - v / maxV) * (H - T - B);
  const out: string[] = [];
  const byDate = tl.axis === "date";
  out.push(`<svg viewBox="0 0 ${W} ${H}" role="img" aria-labelledby="tl-title-${lang}" font-family="system-ui,sans-serif" font-size="13">`);
  out.push(`<title id="tl-title-${lang}">${byDate ? copy.titleDate : copy.titleOrder}</title>`);
  out.push(`<text x="${L}" y="22" fill="currentColor" font-size="15" font-weight="600">${byDate ? copy.headingDate : copy.headingOrder}${tl.log ? ` (${copy.log})` : ""}</text>`);
  out.push(`<text x="${W - R}" y="22" text-anchor="end" fill="${LABEL}">${copy.legend(OUTPERFORMER.ratio.toFixed(1), OUTPERFORMER.provisional)}</text>`);
  // Axis ticks.
  for (const k of [0, 0.5, 1]) {
    const v = tl.log ? 10 ** (Math.log10(minV) + k * (Math.log10(maxV) - Math.log10(minV))) : k * maxV;
    out.push(`<line x1="${L}" x2="${W - R}" y1="${Y(v).toFixed(1)}" y2="${Y(v).toFixed(1)}" stroke="${GRID}" stroke-width="1"/><text x="${L - 8}" y="${(Y(v) + 4).toFixed(1)}" text-anchor="end" fill="${LABEL}">${short(v)}</text>`);
  }
  out.push(`<text x="${L}" y="${H - 10}" fill="${LABEL}">${byDate ? esc(pts.find((p) => p.date)?.date ?? "") : copy.upload1}</text><text x="${W - R}" y="${H - 10}" text-anchor="end" fill="${LABEL}">${byDate ? esc([...pts].reverse().find((p) => p.date)?.date ?? "") : copy.uploadN(pts.length)}</text>`);
  // Usual level line through measured videos.
  const lvl = pts.map((p, i) => (p.usualLevel !== undefined ? `${X(xs[i]!).toFixed(1)},${Y(p.usualLevel).toFixed(1)}` : null)).filter((s): s is string => s !== null);
  if (lvl.length > 1) out.push(`<polyline points="${lvl.join(" ")}" fill="none" stroke="${LEVEL}" stroke-width="2.5"/>`);
  // Inflection marker.
  const at = pts.findIndex((p) => p.id === tl.inflectionAt);
  if (at >= 0) out.push(`<line x1="${X(xs[at]!).toFixed(1)}" x2="${X(xs[at]!).toFixed(1)}" y1="${T}" y2="${H - B}" stroke="${TURN}" stroke-dasharray="4 4"/><text x="${(X(xs[at]!) + 4).toFixed(1)}" y="${T + 12}" fill="${TURN}">${copy.inflection(INFLECTION.provisional)}</text>`);
  // Points: stems and dots; top 5 outperformers labelled.
  const labelled = new Set(
    pts
      .filter((p) => p.outperformer)
      .sort((a, b) => b.ratio! - a.ratio! || (a.id < b.id ? -1 : 1))
      .slice(0, 5)
      .map((p) => p.id),
  );
  pts.forEach((p, i) => {
    const x = X(xs[i]!).toFixed(1);
    const y = Y(p.views).toFixed(1);
    const hot = p.outperformer;
    out.push(`<line x1="${x}" x2="${x}" y1="${Y(tl.log ? minV : 0).toFixed(1)}" y2="${y}" stroke="${hot ? HOT : STEM}" stroke-width="${hot ? 3 : 1.5}"/>`);
    out.push(`<circle cx="${x}" cy="${y}" r="${hot ? 7 : 5}" fill="${p.ratio === undefined ? "none" : hot ? HOT : POINT}" stroke="${hot ? HOT : POINT}" stroke-width="2"><title>${copy.point(esc(p.title), p.views.toLocaleString("en-US"), p.ratio !== undefined ? p.ratio.toFixed(1) : undefined)}</title></circle>`);
    if (labelled.has(p.id)) out.push(`<text x="${(+x + 10).toFixed(1)}" y="${(+y + 4).toFixed(1)}" fill="currentColor" font-weight="700">${p.ratio!.toFixed(1)}× ${esc(cut(p.title))}${OUTPERFORMER.provisional ? " (provisional)" : ""}</text>`);
  });
  out.push("</svg>");
  return out.join("");
}
