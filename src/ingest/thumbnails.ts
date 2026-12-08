// Copied from unslop-channel@53cd10c (src/ingest/thumbnails.ts). Changes for Unbox are listed in NOTICE.
import jpeg from "jpeg-js";
import { perceptualHash } from "../phash.ts";
import { measureThumbnail } from "../signals/thumbnail-measure.ts";
import type { ChannelSnapshot, Video } from "../types.ts";
import { decodeImage } from "./image.ts";
import { pruneThumbnailCache, thumbnailCacheGet, thumbnailCachePut } from "./thumbnail-cache.ts";

/**
 * Reads each video's public thumbnail from YouTube's image host and keeps a 64-bit perceptual hash of it and the
 * numbers measured from it (spec: design/specs/2026-12-07-thumbnail-patterns.md). No key is needed. With the cache on,
 * the picture is kept in this machine's cache for 7 days, so a second run within the week reads nothing again; it is
 * never written anywhere else.
 */

export type ImageFetcher = (url: string) => Promise<Uint8Array | null>;

export const thumbnailUrl = (videoId: string) => `https://i.ytimg.com/vi/${encodeURIComponent(videoId)}/mqdefault.jpg`;

export const defaultImageFetcher: ImageFetcher = async (url) => {
  const res = await fetch(url, { headers: { "user-agent": "unbox-channel" }, signal: AbortSignal.timeout(10_000) });
  if (!res.ok) return null;
  return new Uint8Array(await res.arrayBuffer());
};

/** The hash of one JPEG, or undefined when the bytes are not a picture that can be read. */
export function hashJpeg(bytes: Uint8Array): string | undefined {
  try {
    // A thumbnail is 320 x 180. The limits stop a broken or hostile file from using much memory.
    const img = jpeg.decode(bytes, { useTArray: true, formatAsRGBA: false, maxResolutionInMP: 4, maxMemoryUsageInMB: 64 });
    return perceptualHash(img.data, img.width, img.height, 3);
  } catch {
    return undefined;
  }
}

/** The hash and the measured numbers of one picture, or undefined when the bytes are not a picture that can be read. */
export async function measureJpeg(bytes: Uint8Array): Promise<Video["thumbnail"] | undefined> {
  const hash = hashJpeg(bytes);
  const pixels = hash ? await decodeImage(bytes) : undefined;
  if (!hash || !pixels) return undefined;
  return { hash, ...measureThumbnail(pixels) };
}

export interface ThumbnailOptions {
  concurrency?: number;
  /** Keep the pictures in this machine's cache for 7 days and read them from there. Default false. */
  cache?: boolean;
  /** The run's clock, in ms, for the 7-day expiry. Default Date.now(). */
  now?: number;
}

/**
 * Adds thumbnailHash and thumbnail to every video whose thumbnail can be read. A thumbnail that
 * fails to load is skipped: the measures then run on the ones that did.
 */
export async function attachThumbnailHashes(snapshot: ChannelSnapshot, fetcher: ImageFetcher = defaultImageFetcher, opts: ThumbnailOptions | number = {}): Promise<ChannelSnapshot> {
  const o: ThumbnailOptions = typeof opts === "number" ? { concurrency: opts } : opts;
  const concurrency = o.concurrency ?? 6;
  if (o.cache) pruneThumbnailCache(o.now ?? Date.now());
  const videos = snapshot.videos.map((v) => ({ ...v }));
  let next = 0;
  const worker = async () => {
    while (next < videos.length) {
      const v = videos[next++]!;
      if (v.thumbnail || !v.id) continue;
      try {
        let bytes = o.cache ? thumbnailCacheGet(v.id) : undefined;
        let m = bytes ? await measureJpeg(bytes) : undefined;
        // A cached file that cannot be measured is read again once.
        const cached = m !== undefined;
        if (!m) {
          bytes = (await fetcher(thumbnailUrl(v.id))) ?? undefined;
          m = bytes ? await measureJpeg(bytes) : undefined;
        }
        if (m) {
          v.thumbnailHash = m.hash;
          v.thumbnail = m;
          if (o.cache && !cached) thumbnailCachePut(v.id, bytes!);
        }
      } catch {
        // Offline, blocked or timed out: leave this video without a hash.
      }
    }
  };
  await Promise.all(Array.from({ length: Math.min(concurrency, videos.length) }, worker));
  return { ...snapshot, videos };
}
