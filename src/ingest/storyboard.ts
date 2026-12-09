// Copied from unslop-channel@53cd10c (src/ingest/storyboard.ts). Changes for Unbox are listed in NOTICE.
import { perceptualHash } from "../phash.ts";
import { measureThumbnail } from "../signals/thumbnail-measure.ts";
import { decodeImage } from "./image.ts";

/**
 * YouTube shows small preview pictures when a viewer hovers over the progress bar.
 * They are served as public "storyboard" sheets from the image host: one picture (WebP, sometimes JPEG) holding
 * a grid of frames a few seconds apart. Reading them gives hundreds of frames of a video
 * without downloading the video. Each frame is reduced to a 64-bit hash; no picture is kept.
 */

export interface StoryboardLevel {
  index: number;
  width: number;
  height: number;
  /** Frames in the whole video at this level. */
  count: number;
  cols: number;
  rows: number;
  intervalSeconds: number;
  sheets: number;
  urlFor(sheet: number): string;
}

/** The levels described by a storyboard spec string, smallest pictures first. An unreadable spec gives []. */
export function parseStoryboardSpec(spec: string): StoryboardLevel[] {
  const [base, ...rest] = spec.split("|");
  if (!base || !/^https:\/\/i\d*\.ytimg\.com\//.test(base)) return [];
  const levels: StoryboardLevel[] = [];
  rest.forEach((part, index) => {
    const f = part.split("#");
    const [width, height, count, cols, rows, intervalMs] = f.slice(0, 6).map(Number) as [number, number, number, number, number, number];
    const name = f[6];
    const sigh = f[7];
    if (!name || !sigh || ![width, height, count, cols, rows].every((n) => Number.isInteger(n) && n > 0) || !Number.isFinite(intervalMs)) return;
    levels.push({
      index,
      width,
      height,
      count,
      cols,
      rows,
      intervalSeconds: intervalMs / 1000,
      sheets: Math.ceil(count / (cols * rows)),
      urlFor: (sheet) => `${base.replace("$L", String(index)).replace("$N", name.replace("$M", String(sheet)))}&sigh=${encodeURIComponent(sigh)}`,
    });
  });
  return levels;
}

/**
 * The sharpest level that fits in maxSheets requests and has a real interval between frames.
 * When even the coarsest needs more, that one is used and its sheets are sampled evenly.
 */
export function pickLevel(levels: StoryboardLevel[], maxSheets: number): StoryboardLevel | undefined {
  const timed = levels.filter((l) => l.intervalSeconds > 0);
  const fits = timed.filter((l) => l.sheets <= maxSheets).sort((a, b) => b.width - a.width)[0];
  return fits ?? [...timed].sort((a, b) => a.sheets - b.sheets || b.width - a.width)[0];
}

/** Which sheets to read: all of them, or maxSheets spread evenly over the video. */
export function sheetsToRead(level: StoryboardLevel, maxSheets: number): number[] {
  if (level.sheets <= maxSheets) return Array.from({ length: level.sheets }, (_, i) => i);
  return Array.from({ length: maxSheets }, (_, i) => Math.floor((i * level.sheets) / maxSheets));
}

/** How many frames sheet number `sheet` holds: full, except the last one. */
export function framesInSheet(level: StoryboardLevel, sheet: number): number {
  const per = level.cols * level.rows;
  return Math.max(0, Math.min(per, level.count - sheet * per));
}

/**
 * The hash of every frame on one sheet, in time order. A frame that is one flat colour
 * (black card, fade) gives "", so that it never matches another video's black card.
 * Returns [] when the bytes are not a picture that can be read.
 */
export async function hashSheet(bytes: Uint8Array, level: Pick<StoryboardLevel, "cols" | "rows">, frames: number): Promise<string[]> {
  const img = await decodeImage(bytes);
  if (!img) return [];
  const ch = img.channels;
  const w = Math.floor(img.width / level.cols);
  const h = Math.floor(img.height / level.rows);
  if (w < 8 || h < 8) return [];
  const out: string[] = [];
  const cell = new Uint8Array(w * h * ch);
  for (let k = 0; k < Math.min(frames, level.cols * level.rows); k++) {
    const x0 = (k % level.cols) * w;
    const y0 = Math.floor(k / level.cols) * h;
    let sum = 0;
    let sumSq = 0;
    for (let y = 0; y < h; y++) {
      const from = ((y0 + y) * img.width + x0) * ch;
      cell.set(img.data.subarray(from, from + w * ch), y * w * ch);
      for (let x = 0; x < w; x++) {
        const p = from + x * ch;
        const lum = 0.299 * img.data[p]! + 0.587 * img.data[p + 1]! + 0.114 * img.data[p + 2]!;
        sum += lum;
        sumSq += lum * lum;
      }
    }
    const mean = sum / (w * h);
    const spread = Math.sqrt(Math.max(0, sumSq / (w * h) - mean * mean));
    out.push(spread < 6 ? "" : perceptualHash(cell, w, h, ch));
  }
  return out;
}

/** One preview frame: the same hash hashSheet returns, plus the thumbnail measures of that cell. The picture is not kept. */
export interface MeasuredFrame {
  hash: string;
  brightness: number;
  contrast: number;
  textShare: number;
  nearBlack: boolean;
  hues: { name: string; share: number }[];
}

/**
 * Hash and measure every frame on one sheet, in time order.
 * A flat frame (spread under 6) is the empty hash, the same rule as hashSheet.
 * Returns [] when the bytes are not a picture that can be read.
 * nearBlack is the thumbnail measure's dark bucket.
 */
export async function measureSheet(bytes: Uint8Array, level: Pick<StoryboardLevel, "cols" | "rows">, frames: number): Promise<MeasuredFrame[]> {
  const img = await decodeImage(bytes);
  if (!img) return [];
  const ch = img.channels;
  const w = Math.floor(img.width / level.cols);
  const h = Math.floor(img.height / level.rows);
  if (w < 8 || h < 8) return [];
  const out: MeasuredFrame[] = [];
  const cell = new Uint8Array(w * h * ch);
  const limit = Math.min(frames, level.cols * level.rows);
  for (let k = 0; k < limit; k++) {
    const x0 = (k % level.cols) * w;
    const y0 = Math.floor(k / level.cols) * h;
    let sum = 0;
    let sumSq = 0;
    for (let y = 0; y < h; y++) {
      const from = ((y0 + y) * img.width + x0) * ch;
      cell.set(img.data.subarray(from, from + w * ch), y * w * ch);
      for (let x = 0; x < w; x++) {
        const p = from + x * ch;
        const lum = 0.299 * img.data[p]! + 0.587 * img.data[p + 1]! + 0.114 * img.data[p + 2]!;
        sum += lum;
        sumSq += lum * lum;
      }
    }
    const mean = sum / (w * h);
    const spread = Math.sqrt(Math.max(0, sumSq / (w * h) - mean * mean));
    const measured = measureThumbnail({ data: cell, width: w, height: h, channels: ch });
    out.push({
      hash: spread < 6 ? "" : perceptualHash(cell, w, h, ch),
      brightness: measured.brightness,
      contrast: measured.contrast,
      textShare: measured.textShare,
      nearBlack: measured.hues.some((bucket) => bucket.name === "dark"),
      hues: measured.hues.map((bucket) => ({ name: bucket.name, share: bucket.share })),
    });
  }
  return out;
}
