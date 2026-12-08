import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { REPORT } from "../config.ts";
import type { Report } from "./build.ts";

/**
 * The share card (PRD R8, spec: design/specs/2026-12-07-html-report.md, section 6): what the user learned and their
 * own angle, never a rating of the reference channel. `buildCard` takes only the fields allowed on the card, so the
 * renderers cannot show anything else. The card is drawn by Unbox from text; it holds no YouTube image.
 */

export const CARD_FOOTER = "Counts from public data · patterns, not causes · not a rating of any channel";
export const ANGLE_MAX = 120;

export interface Card {
  title: string;
  keep: string[];
  change: string[];
  angle?: string;
  footer: string;
  mark: string;
}

const cut = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);

export function buildCard(r: Report, opts: { angle?: string; showName?: boolean } = {}): Card {
  // Keep lines on the card come only from the transcript breakdown (counts over videos read). Lines that rest on the
  // outperformer grouping ("more common among top videos") never go on the card.
  const keep = r.keep.filter((l) => !l.id.startsWith("trait:") && l.count).map((l) => `${l.text} · ${l.count![0]} of ${l.count![1]}`);
  const change = r.change.filter((l) => l.count).map((l) => `${l.text} · ${l.count![0]} of ${l.count![1]}`);
  const angle = opts.angle?.replace(/\s+/g, " ").trim();
  return {
    title: opts.showName ? `What I learned from ${r.channel.title}` : "What I learned from a channel in my niche",
    keep: keep.slice(0, REPORT.maxLines),
    change: change.slice(0, REPORT.maxLines),
    ...(angle ? { angle: cut(angle, ANGLE_MAX) } : {}),
    footer: CARD_FOOTER,
    mark: "Made with Unbox",
  };
}

/** The text version, for pasting. */
export function cardText(c: Card): string {
  const out = [c.title, ""];
  out.push("Keep:", ...(c.keep.length ? c.keep.map((k) => `- ${k}`) : ["- run a breakdown first"]), "");
  if (c.change.length) out.push("Change to stand apart:", ...c.change.map((k) => `- ${k}`), "");
  if (c.angle) out.push(`My angle: ${c.angle}`, "");
  out.push(c.footer, c.mark);
  return out.join("\n") + "\n";
}

const W = 1200;
const H = 630;
const esc = (s: string) => s.replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch]!);

/** Greedy word wrap with a fixed average glyph width (0.5 em), so the layout is the same on every machine. */
function wrap(s: string, size: number, width: number): string[] {
  const per = Math.max(8, Math.floor(width / (size * 0.5)));
  const lines: string[] = [];
  let cur = "";
  for (const w of s.split(" ")) {
    if (cur && (cur + " " + w).length > per) {
      lines.push(cur);
      cur = w;
    } else cur = cur ? `${cur} ${w}` : w;
  }
  if (cur) lines.push(cur);
  return lines;
}

export function renderCardSvg(c: Card): string {
  const F = "Inter, sans-serif";
  const out: string[] = [`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">`, `<rect width="${W}" height="${H}" fill="#0d1f4a"/>`];
  let y = 90;
  for (const l of wrap(c.title, 46, W - 120).slice(0, 2)) {
    out.push(`<text x="60" y="${y}" font-family="${F}" font-size="46" font-weight="600" fill="#ffffff">${esc(l)}</text>`);
    y += 56;
  }
  const col = (x: number, head: string, color: string, items: string[], empty: string) => {
    let yy = y + 30;
    out.push(`<rect x="${x}" y="${yy - 34}" width="510" height="6" fill="${color}"/>`, `<text x="${x}" y="${yy + 6}" font-family="${F}" font-size="28" font-weight="600" fill="#ffffff">${esc(head)}</text>`);
    yy += 50;
    if (!items.length) out.push(`<text x="${x}" y="${yy}" font-family="${F}" font-size="22" fill="#a9b6dc">${esc(empty)}</text>`);
    for (const it of items) {
      // Keep "· N of M" together on one line.
      for (const l of wrap(it.replace(/ · (\d+) of (\d+)$/, "\u00a0·\u00a0$1\u00a0of\u00a0$2"), 22, 500).slice(0, 2)) {
        out.push(`<text x="${x}" y="${yy}" font-family="${F}" font-size="22" fill="#e6ebff">${esc(l)}</text>`);
        yy += 30;
      }
      yy += 12;
    }
  };
  col(60, "Keep", "#1f8a4c", c.keep, "Run a breakdown first");
  col(630, "Change to stand apart", "#e8175d", c.change, "Nothing found yet");
  if (c.angle) for (const [i, l] of wrap(`My angle: ${c.angle}`, 24, W - 120).slice(0, 2).entries()) out.push(`<text x="60" y="${510 + i * 32}" font-family="${F}" font-size="24" font-weight="600" fill="#ffd166">${esc(l)}</text>`);
  out.push(`<text x="60" y="${H - 34}" font-family="${F}" font-size="18" fill="#a9b6dc">${esc(c.footer)}</text>`);
  out.push(`<text x="${W - 60}" y="${H - 34}" text-anchor="end" font-family="${F}" font-size="18" fill="#a9b6dc">${esc(c.mark)}</text>`);
  out.push("</svg>");
  return out.join("");
}

let ready: Promise<typeof import("@resvg/resvg-wasm")> | undefined;
const require = createRequire(import.meta.url);

/** PNG from the SVG, rendered on this machine with resvg and the bundled Inter font (SIL OFL, see NOTICE). */
export async function renderCardPng(svg: string): Promise<Uint8Array> {
  const mod = await (ready ??= (async () => {
    const m = await import("@resvg/resvg-wasm");
    await m.initWasm(readFileSync(require.resolve("@resvg/resvg-wasm/index_bg.wasm")));
    return m;
  })());
  const font = new Uint8Array(readFileSync(new URL("../../assets/fonts/Inter-SemiBold.ttf", import.meta.url)));
  const r = new mod.Resvg(svg, { font: { fontBuffers: [font], defaultFontFamily: "Inter", sansSerifFamily: "Inter" }, fitTo: { mode: "original" } });
  return r.render().asPng();
}
