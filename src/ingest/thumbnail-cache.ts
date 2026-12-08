import { existsSync, mkdirSync, readFileSync, writeFileSync, readdirSync, unlinkSync, statSync } from "node:fs";
import { join } from "node:path";
import { cacheDir } from "./cache.ts";
import { THUMBNAILS } from "../config.ts";

/**
 * Directory for cached thumbnail JPEGs.
 * Thumbnails are kept for THUMBNAILS.cacheDays days (spec: design/specs/2026-12-07-thumbnail-patterns.md).
 */
function thumbnailsDir(): string {
  return join(cacheDir(), "thumbnails");
}

/**
 * Path to a cached thumbnail file.
 * Video IDs can contain characters that aren't safe in filenames, so we sanitize them.
 */
function thumbnailFile(id: string): string {
  const safe = id.replace(/[^\w-]/g, "_");
  return join(thumbnailsDir(), `${safe}.jpg`);
}

/**
 * Retrieve cached thumbnail bytes for a video.
 * Returns undefined if not cached or on read error.
 */
export function thumbnailCacheGet(id: string): Uint8Array | undefined {
  try {
    const path = thumbnailFile(id);
    if (!existsSync(path)) return undefined;
    return new Uint8Array(readFileSync(path));
  } catch {
    return undefined;
  }
}

/**
 * Cache thumbnail bytes for a video.
 * Stored as <cacheDir>/thumbnails/<id>.jpg.
 * A cache write failure only makes the next run slower; it doesn't fail the measurement.
 */
export function thumbnailCachePut(id: string, bytes: Uint8Array): void {
  try {
    const dir = thumbnailsDir();
    mkdirSync(dir, { recursive: true });
    writeFileSync(thumbnailFile(id), bytes);
  } catch {
    // A cache that cannot be written is only a slower next run.
  }
}

/**
 * Delete cached thumbnail files older than THUMBNAILS.cacheDays.
 * @param now Current timestamp in milliseconds (passed in for testing; never reads the clock)
 */
export function pruneThumbnailCache(now: number): void {
  try {
    const dir = thumbnailsDir();
    if (!existsSync(dir)) return;
    
    const cutoff = now - THUMBNAILS.cacheDays * 24 * 60 * 60 * 1000;
    const files = readdirSync(dir);
    
    for (const file of files) {
      if (!file.endsWith(".jpg")) continue;
      
      const path = join(dir, file);
      try {
        const stats = statSync(path);
        if (stats.mtimeMs < cutoff) {
          unlinkSync(path);
        }
      } catch {
        // If we can't stat or delete a file, leave it.
      }
    }
  } catch {
    // A cache cleanup failure doesn't block the run.
  }
}
