import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, unlinkSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { VISUAL_STYLE } from "../config.ts";
import { cacheDir } from "./cache.ts";

/**
 * Sheet bytes for public storyboard preview frames.
 * They live under <cache dir>/frames/sheets/ for VISUAL_STYLE.cacheDays days.
 * The hash JSON already stored under frames/*.txt is not these bytes, and this cache does not write it.
 * The clock is passed in. A cleanup failure does not fail the measurement.
 */

function sheetsRoot(): string {
  return join(cacheDir(), "frames", "sheets");
}

function safeId(id: string): string {
  return id.replace(/[^\w-]/g, "_");
}

function sheetPath(videoId: string, level: number, sheet: number): string {
  return join(sheetsRoot(), safeId(videoId), `${level}-${sheet}`);
}

/** Delete sheet files older than VISUAL_STYLE.cacheDays. `now` is the run's clock, in ms. */
export function pruneFrameCache(now: number): void {
  const root = sheetsRoot();
  if (!existsSync(root)) return;
  const cutoff = now - VISUAL_STYLE.cacheDays * 24 * 60 * 60 * 1000;
  let videos: string[];
  try {
    videos = readdirSync(root);
  } catch {
    return;
  }
  for (const video of videos) {
    const dir = join(root, video);
    let names: string[];
    try {
      if (!statSync(dir).isDirectory()) continue;
      names = readdirSync(dir);
    } catch {
      continue;
    }
    for (const name of names) {
      const path = join(dir, name);
      try {
        if (statSync(path).mtimeMs < cutoff) unlinkSync(path);
      } catch {
        // A file that cannot be removed stays until the next use.
      }
    }
  }
}

/** Cached sheet bytes, or undefined when this sheet is not in the cache. Using the cache prunes expired sheets. */
export function frameCacheGet(videoId: string, level: number, sheet: number, now: number): Uint8Array | undefined {
  pruneFrameCache(now);
  try {
    const path = sheetPath(videoId, level, sheet);
    if (!existsSync(path)) return undefined;
    return new Uint8Array(readFileSync(path));
  } catch {
    return undefined;
  }
}

/** Keep one sheet's bytes. A write failure only makes the next run slower. */
export function frameCachePut(videoId: string, level: number, sheet: number, bytes: Uint8Array, now: number): void {
  pruneFrameCache(now);
  try {
    const path = sheetPath(videoId, level, sheet);
    mkdirSync(join(sheetsRoot(), safeId(videoId)), { recursive: true });
    writeFileSync(path, bytes);
  } catch {
    // A cache that cannot be written is only a slower next run.
  }
}
