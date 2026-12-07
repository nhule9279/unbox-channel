import { INFLECTION, OUTPERFORMER } from "../config.ts";
import type { Report } from "./build.ts";

/** Inline SVG timeline: views per video, the usual level as a line, outperformers highlighted, the inflection marked. No script. */

const W = 1100;
const H = 380;
const L = 60;
const R = 20;
const T = 30;
const B = 40;

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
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

export function timelineSvg(tl: Report["timeline"]): string {
  const pts = tl.points;
  if (pts.length === 0) return `<svg viewBox="0 0 ${W} 60" role="img"><title>No videos with views to plot</title></svg>`;
  const xs = xValues(tl);
  const [x0, x1] = [Math.min(...xs), Math.max(...xs)];
  const X = (x: number) => L + ((x - x0) / Math.max(1, x1 - x0)) * (W - L - R);
  const maxV = Math.max(...pts.map((p) => p.views), 1);
  const minV = Math.max(1, Math.min(...pts.map((p) => p.views)));
  const Y = tl.log
    ? (v: number) => T + (1 - (Math.log10(Math.max(v, 1)) - Math.log10(minV)) / Math.max(1e-9, Math.log10(maxV) - Math.log10(minV))) * (H - T - B)
    : (v: number) => T + (1 - v / maxV) * (H - T - B);
  const out: string[] = [];
  out.push(`<svg viewBox="0 0 ${W} ${H}" role="img" aria-labelledby="tl-title" font-family="system-ui,sans-serif" font-size="13">`);
  out.push(`<title id="tl-title">Views per video by ${tl.axis === "date" ? "upload date" : "upload order"}; the line is the usual level</title>`);
  out.push(`<text x="${L}" y="18" fill="currentColor" font-size="16" font-weight="600">Views per video, by ${tl.axis === "date" ? "upload date" : "upload order"}${tl.log ? " (log scale)" : ""}</text>`);
  const provisional = OUTPERFORMER.provisional ? ", provisional" : "";
  out.push(`<text x="${W - R}" y="18" text-anchor="end" fill="#a9b6dc">line: usual level · hollow: no ratio · highlighted: ${OUTPERFORMER.ratio.toFixed(1)}× or more${provisional}</text>`);
  // Axis ticks.
  for (const k of [0, 0.5, 1]) {
    const v = tl.log ? 10 ** (Math.log10(minV) + k * (Math.log10(maxV) - Math.log10(minV))) : k * maxV;
    out.push(`<line x1="${L}" x2="${W - R}" y1="${Y(v).toFixed(1)}" y2="${Y(v).toFixed(1)}" stroke="#2b3f80" stroke-width="1"/><text x="${L - 8}" y="${(Y(v) + 4).toFixed(1)}" text-anchor="end" fill="#a9b6dc">${short(v)}</text>`);
  }
  out.push(`<text x="${L}" y="${H - 10}" fill="#a9b6dc">${tl.axis === "date" ? esc(pts.find((p) => p.date)?.date ?? "") : "upload 1"}</text><text x="${W - R}" y="${H - 10}" text-anchor="end" fill="#a9b6dc">${tl.axis === "date" ? esc([...pts].reverse().find((p) => p.date)?.date ?? "") : `upload ${pts.length}`}</text>`);
  // Usual level line through measured videos.
  const lvl = pts.map((p, i) => (p.usualLevel !== undefined ? `${X(xs[i]!).toFixed(1)},${Y(p.usualLevel).toFixed(1)}` : null)).filter((s): s is string => s !== null);
  if (lvl.length > 1) out.push(`<polyline points="${lvl.join(" ")}" fill="none" stroke="#5fe0a8" stroke-width="2"/>`);
  // Inflection marker.
  const at = pts.findIndex((p) => p.id === tl.inflectionAt);
  if (at >= 0) out.push(`<line x1="${X(xs[at]!).toFixed(1)}" x2="${X(xs[at]!).toFixed(1)}" y1="${T}" y2="${H - B}" stroke="#ffd166" stroke-dasharray="4 4"/><text x="${(X(xs[at]!) + 4).toFixed(1)}" y="${T + 12}" fill="#ffd166">inflection${INFLECTION.provisional ? " (provisional)" : ""}</text>`);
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
    out.push(`<line x1="${x}" x2="${x}" y1="${Y(tl.log ? minV : 0).toFixed(1)}" y2="${y}" stroke="${hot ? "#e8175d" : "#5b6fb5"}" stroke-width="${hot ? 3 : 1}"/>`);
    out.push(`<circle cx="${x}" cy="${y}" r="${hot ? 7 : 5}" fill="${p.ratio === undefined ? "none" : hot ? "#e8175d" : "#8fa2e6"}" stroke="${hot ? "#e8175d" : "#8fa2e6"}" stroke-width="2"><title>${esc(p.title)}: ${p.views.toLocaleString("en-US")} views${p.ratio !== undefined ? `, ${p.ratio.toFixed(1)}×` : ", no ratio"}</title></circle>`);
    if (labelled.has(p.id)) out.push(`<text x="${(+x + 10).toFixed(1)}" y="${(+y + 4).toFixed(1)}" fill="currentColor" font-weight="700">${p.ratio!.toFixed(1)}× ${esc(cut(p.title))}${OUTPERFORMER.provisional ? " (provisional)" : ""}</text>`);
  });
  out.push("</svg>");
  return out.join("");
}
