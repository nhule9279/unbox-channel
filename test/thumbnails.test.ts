// Copied from unbox-channel@53cd10c (test/thumbnails.test.ts). Changes for Unbox are listed in NOTICE.
import assert from "node:assert/strict";
import { test } from "node:test";
import jpeg from "jpeg-js";
import { attachThumbnailHashes, hashJpeg, thumbnailUrl } from "../src/ingest/thumbnails.ts";
import { fetchChannel } from "../src/ingest/youtube.ts";
import { hashDistance, perceptualHash } from "../src/phash.ts";
import type { ChannelSnapshot, Video } from "../src/types.ts";

// Invented pictures, drawn in code: no real thumbnail is stored in this repository.
const W = 320;
const H = 180;
type Rect = [x: number, y: number, w: number, h: number, grey: number];

function picture(background: (x: number, y: number) => number, rects: Rect[] = []): Uint8Array {
  const px = new Uint8Array(W * H * 4);
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      let g = background(x, y);
      for (const [rx, ry, rw, rh, c] of rects) if (x >= rx && x < rx + rw && y >= ry && y < ry + rh) g = c;
      px.set([g, g, g, 255], (y * W + x) * 4);
    }
  return px;
}
const toJpeg = (px: Uint8Array, quality = 85) => new Uint8Array(jpeg.encode({ data: px, width: W, height: H }, quality).data);
const hashOf = (px: Uint8Array) => perceptualHash(px, W, H, 4);

// One template: the same background and the same big panel on every video, with only a short caption changed.
const template = (i: number) =>
  picture((x, y) => 60 + 90 * Math.sin(x / 40) + 60 * Math.cos(y / 30) + (x * 40) / W, [[170, 30, 120, 110, 235], [20, 130, 44 + (i % 3) * 6, 12, i % 2 ? 250 : 225]]);
// Different pictures that share only the brand: the same logo in a corner and the same bar along the bottom.
// Each background is a different mix of slow waves, drawn from a fixed seed, so every run sees the same pictures.
function scene(seed: number): (x: number, y: number) => number {
  let state = seed * 7919 + 17;
  const next = () => ((state = (state * 1103515245 + 12345) % 2147483648) / 2147483648);
  const waves = Array.from({ length: 6 }, () => ({ a: 15 + next() * 30, fx: (next() - 0.5) / 12, fy: (next() - 0.5) / 8, ph: next() * 6.28 }));
  return (x, y) => Math.max(0, Math.min(255, 128 + waves.reduce((sum, w) => sum + w.a * Math.sin(x * w.fx + y * w.fy + w.ph), 0)));
}
const BACKGROUNDS = Array.from({ length: 8 }, (_, i) => scene(i + 1));
const branded = (i: number) => picture(BACKGROUNDS[i % BACKGROUNDS.length]!, [[8, 8, 28, 28, 255], [0, 166, W, 14, 10]]);

// Unslop's default thumbnail-similarity threshold, kept here so the hash keeps its tested behaviour.
const SAME_LAYOUT_MAX_DISTANCE = 10;
const videos = (hashes: (string | undefined)[]): Video[] => hashes.map((thumbnailHash, i) => ({ id: `v${String(i).padStart(10, "0")}`, title: `Video ${i}`, thumbnailHash }));

test("the hash is the same for the same picture and close for a re-compressed one", () => {
  const px = template(0);
  assert.equal(hashOf(px), hashOf(px));
  assert.match(hashOf(px), /^[0-9a-f]{16}$/);
  const high = hashJpeg(toJpeg(px, 95))!;
  const low = hashJpeg(toJpeg(px, 40))!;
  assert.ok(hashDistance(high, low) <= 4, `distance ${hashDistance(high, low)}`);
  assert.ok(hashDistance(hashOf(px), high) <= 4);
});

test("one template with a detail changed stays within the threshold, different pictures do not", () => {
  const t = [0, 1, 2, 3, 4, 5].map((i) => hashOf(template(i)));
  for (const h of t) assert.ok(hashDistance(t[0]!, h) <= SAME_LAYOUT_MAX_DISTANCE, `template distance ${hashDistance(t[0]!, h)}`);
  const b = BACKGROUNDS.map((_, i) => hashOf(branded(i)));
  for (let i = 0; i < b.length; i++)
    for (let j = i + 1; j < b.length; j++) assert.ok(hashDistance(b[i]!, b[j]!) > SAME_LAYOUT_MAX_DISTANCE, `pictures ${i} and ${j}: distance ${hashDistance(b[i]!, b[j]!)}`);
});

test("bytes that are not a picture give no hash", () => {
  assert.equal(hashJpeg(new Uint8Array([1, 2, 3, 4])), undefined);
  assert.equal(hashJpeg(new TextEncoder().encode("<html>not found</html>")), undefined);
});

test("thumbnails are read once per video and a failed download is skipped", async () => {
  const bytes = toJpeg(template(0));
  const asked: string[] = [];
  const snapshot: ChannelSnapshot = { channel: { id: "UCfictionalFetch000000000", title: "Fictional" }, source: "rss", videos: videos([undefined, undefined, undefined, "00000000000000ff"]) };
  const out = await attachThumbnailHashes(snapshot, async (url) => {
    asked.push(url);
    if (url.includes("v0000000001")) return null;
    if (url.includes("v0000000002")) throw new Error("offline");
    return bytes;
  });
  // A video with a hash from an older run but no measures is read again, so it gets measured.
  assert.deepEqual(asked.sort(), [0, 1, 2, 3].map((i) => thumbnailUrl(`v000000000${i}`)));
  assert.equal(out.videos[0]!.thumbnailHash, hashJpeg(bytes));
  assert.equal(out.videos[1]!.thumbnailHash, undefined);
  assert.equal(out.videos[2]!.thumbnailHash, undefined);
  assert.equal(out.videos[3]!.thumbnailHash, hashJpeg(bytes));
  assert.ok(out.videos[3]!.thumbnail);
  assert.equal(snapshot.videos[0]!.thumbnailHash, undefined, "the input snapshot is not changed");
});

test("fetching a channel adds thumbnail hashes, and a stand-in page fetcher alone reads none", async () => {
  const feed = `<feed><yt:channelId>fictional0000000000000</yt:channelId><title>Fictional</title><entry><yt:videoId>abcdefghijk</yt:videoId><title>One</title></entry></feed>`;
  const fetcher = async () => ({ ok: true, status: 200, text: async () => feed });
  const plain = await fetchChannel("UCfictional0000000000000", { fetcher });
  assert.equal(plain.videos[0]!.thumbnailHash, undefined);
  const bytes = toJpeg(template(2));
  const withThumbs = await fetchChannel("UCfictional0000000000000", { fetcher, imageFetcher: async () => bytes });
  assert.equal(withThumbs.videos[0]!.thumbnailHash, hashJpeg(bytes));
});
