// Copied from unslop-channel@53cd10c (src/ingest/thumbnails.ts). Changes for Unbox are listed in NOTICE.
import jpeg from "jpeg-js";
import { perceptualHash } from "../phash.ts";
import type { ChannelSnapshot } from "../types.ts";

/**
 * Reads each video's public thumbnail from YouTube's image host and keeps only a
 * 64-bit perceptual hash of it. No key is needed and the picture itself is not stored.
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

/**
 * Adds thumbnailHash to every video whose thumbnail can be read. A thumbnail that
 * fails to load is skipped: the check then runs on the ones that did.
 */
export async function attachThumbnailHashes(snapshot: ChannelSnapshot, fetcher: ImageFetcher = defaultImageFetcher, concurrency = 6): Promise<ChannelSnapshot> {
  const videos = snapshot.videos.map((v) => ({ ...v }));
  let next = 0;
  const worker = async () => {
    while (next < videos.length) {
      const v = videos[next++]!;
      if (v.thumbnailHash || !v.id) continue;
      try {
        const bytes = await fetcher(thumbnailUrl(v.id));
        const hash = bytes ? hashJpeg(bytes) : undefined;
        if (hash) v.thumbnailHash = hash;
      } catch {
        // Offline, blocked or timed out: leave this video without a hash.
      }
    }
  };
  await Promise.all(Array.from({ length: Math.min(concurrency, videos.length) }, worker));
  return { ...snapshot, videos };
}
