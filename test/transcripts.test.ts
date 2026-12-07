// Transcript reader for Unbox (#3): segments keep their start time, and are cached on this machine for 7 days.
// Every line of text below is made up for these tests.
import assert from "node:assert/strict";
import { mkdtempSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { attachTranscripts, captionsToSegments } from "../src/ingest/files.ts";
import { attachFetchedTranscripts, parseJson3, parseTranscriptPanel, segmentsToText, type BrowserReader } from "../src/ingest/transcripts.ts";
import type { ChannelSnapshot } from "../src/types.ts";

const words = (n: number, from = 0) => Array.from({ length: n }, (_, i) => `word${from + i}`).join(" ");

test("caption track (json3): one segment per caption event, with its start in seconds", () => {
  const body = JSON.stringify({
    events: [
      { tStartMs: 0, dDurationMs: 1000 },
      { tStartMs: 1200, dDurationMs: 2000, segs: [{ utf8: "Tide pools " }, { utf8: "fill twice a day" }] },
      { tStartMs: 3400, segs: [{ utf8: "\n" }] },
      { tStartMs: 65_500, segs: [{ utf8: "[Music]" }] },
      { tStartMs: 66_000, segs: [{ utf8: "and empty   again" }] },
    ],
  });
  assert.deepEqual(parseJson3(body), [
    { startSeconds: 1.2, text: "Tide pools fill twice a day" },
    { startSeconds: 66, text: "and empty again" },
  ]);
  assert.deepEqual(parseJson3("not json"), []);
});

test("transcript panel, older shape: startMs gives the start", () => {
  const json = {
    actions: [
      {
        transcriptSegmentRenderer: { startMs: "0", endMs: "2000", startTimeText: { simpleText: "0:00" }, snippet: { runs: [{ text: "Welcome back " }, { text: "to the shore" }] } },
      },
      { transcriptSegmentRenderer: { startMs: "125400", startTimeText: { simpleText: "2:05" }, snippet: { simpleText: "Low tide now" } } },
    ],
  };
  assert.deepEqual(parseTranscriptPanel(json), [
    { startSeconds: 0, text: "Welcome back to the shore" },
    { startSeconds: 125.4, text: "Low tide now" },
  ]);
});

test("transcript panel, newer shape: the time stamp gives the start, even when fields are renamed", () => {
  const json = {
    items: [
      { transcriptSegmentViewModel: { timestamp: "0:07", simpleText: "Crabs hide under rocks" } },
      // Renamed fields: the stamp and the spoken line are found by their shape.
      { transcriptSegmentViewModel: { someTime: { content: "1:02:03" }, words: { content: "Anemones close when the water leaves" }, stampInWords: { content: "1 hour, 2 minutes, 3 seconds" } } },
    ],
  };
  assert.deepEqual(parseTranscriptPanel(json), [
    { startSeconds: 7, text: "Crabs hide under rocks" },
    { startSeconds: 3723, text: "Anemones close when the water leaves" },
  ]);
});

test("a user's .srt or .vtt file keeps its cue start times", () => {
  const srt = "1\n00:00:01,500 --> 00:00:03,000\nFirst line\n\n2\n00:01:05,000 --> 00:01:07,000\n<i>Second</i> line\n";
  assert.deepEqual(captionsToSegments(srt), [
    { startSeconds: 1.5, text: "First line" },
    { startSeconds: 65, text: "Second line" },
  ]);
  const vtt = "WEBVTT\n\n00:02.250 --> 00:04.000 align:start\nShort cue\n\n01:00:00.000 --> 01:00:02.000\nAn hour in\n";
  assert.deepEqual(captionsToSegments(vtt), [
    { startSeconds: 2.25, text: "Short cue" },
    { startSeconds: 3600, text: "An hour in" },
  ]);
  assert.equal(segmentsToText(captionsToSegments(srt)), "First line Second line");
});

const snapshot = (n: number): ChannelSnapshot => ({
  channel: { id: "UCfictional", title: "Tidepool Atlas" },
  source: "file",
  videos: Array.from({ length: n }, (_, i) => ({ id: `vid${i}`, title: `Video ${i}`, captions: "locked" as const })),
});

function fakeBrowser(byId: Record<string, { segments?: { startSeconds: number; text: string }[]; reason?: string }>) {
  let reads = 0;
  const reader: BrowserReader = {
    async read(id) {
      reads++;
      return byId[id] ?? { reason: "no transcript came back" };
    },
    async close() {},
  };
  return { open: async () => reader, reads: () => reads };
}

function filesUnder(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    return statSync(p).isDirectory() ? filesUnder(p) : [p];
  });
}

const NO_PAGES = async () => ({ ok: false, status: 404, text: async () => "" });
const DEC7 = Date.parse("2026-12-07T10:00:00Z");
const DAY = 86_400_000;
const SEGMENTS = [
  { startSeconds: 0, text: words(15) },
  { startSeconds: 12.5, text: words(15, 15) },
];

async function inCache(fn: (dir: string) => Promise<void>) {
  const dir = mkdtempSync(join(tmpdir(), "unbox-transcripts-"));
  process.env.UNBOX_CACHE_DIR = dir;
  try {
    await fn(dir);
  } finally {
    delete process.env.UNBOX_CACHE_DIR;
    rmSync(dir, { recursive: true, force: true });
  }
}

test("fetched transcripts keep their segments; a second run within 7 days takes them, with their times, from this machine's cache", async () => {
  await inCache(async () => {
    const browser = fakeBrowser({ vid0: { segments: SEGMENTS }, vid1: { segments: SEGMENTS } });
    const opts = { sample: 2, cache: true, direct: false, browser: true, openBrowser: browser.open, now: DEC7 };
    const first = await attachFetchedTranscripts(snapshot(2), NO_PAGES, opts);
    assert.deepEqual(first.videos[0]!.transcriptSegments, SEGMENTS);
    assert.equal(first.videos[0]!.transcript, `${words(15)} ${words(15, 15)}`);
    assert.equal(first.videos[0]!.transcriptSource, "browser");
    const second = await attachFetchedTranscripts(snapshot(2), NO_PAGES, { ...opts, now: DEC7 + 6 * DAY });
    assert.equal(browser.reads(), 2);
    assert.deepEqual(second.videos[1]!.transcriptSegments, SEGMENTS);
    assert.equal(second.videos[1]!.transcriptSource, "cache");
    assert.match(second.notes!.join(" "), /2 from this machine's cache \(read within the last 7 days; run with --no-cache/);
  });
});

test("transcript cache: an entry older than 7 days, of another version or broken is not used", async () => {
  await inCache(async (dir) => {
    const browser = fakeBrowser({ vid0: { segments: SEGMENTS }, vid1: { segments: SEGMENTS }, vid2: { segments: SEGMENTS } });
    const opts = { sample: 3, cache: true, direct: false, browser: true, openBrowser: browser.open, now: DEC7 };
    await attachFetchedTranscripts(snapshot(3), NO_PAGES, opts);
    writeFileSync(join(dir, "transcripts", "vid1.txt"), words(30)); // Unslop's plain-text entry
    writeFileSync(join(dir, "transcripts", "vid2.txt"), "{broken");
    const later = await attachFetchedTranscripts(snapshot(3), NO_PAGES, { ...opts, now: DEC7 + 7 * DAY });
    assert.equal(browser.reads(), 6);
    assert.ok(later.videos.every((v) => v.transcriptSource === "browser"));
  });
});

test("transcript cache: with the cache off nothing is read from it or written to it", async () => {
  await inCache(async (dir) => {
    const browser = fakeBrowser({ vid0: { segments: SEGMENTS } });
    const opts = { sample: 1, cache: false, direct: false, browser: true, openBrowser: browser.open, now: DEC7 };
    await attachFetchedTranscripts(snapshot(1), NO_PAGES, opts);
    await attachFetchedTranscripts(snapshot(1), NO_PAGES, opts);
    assert.equal(browser.reads(), 2);
    assert.deepEqual(filesUnder(dir), []);
  });
});

test("a transcript that cannot be read is marked, and the note points to the user's own file", async () => {
  const browser = fakeBrowser({ vid0: { reason: "the transcript panel stayed empty" } });
  const out = await attachFetchedTranscripts(snapshot(1), async () => ({ ok: false, status: 404, text: async () => "" }), { sample: 1, cache: false, direct: false, browser: true, openBrowser: browser.open });
  assert.equal(out.videos[0]!.transcriptStatus, "could-not-fetch");
  assert.equal(out.videos[0]!.transcriptSegments, undefined);
  assert.match(out.notes!.join(" "), /could not be read.*--transcripts/);
});

test("a segment whose time cannot be read keeps its text, with the start marked unknown (null)", () => {
  const json = {
    items: [
      { transcriptSegmentViewModel: { timestamp: "0:03", simpleText: "Starfish move slowly" } },
      { transcriptSegmentViewModel: { stampSomewhereElse: "three seconds later", simpleText: "but they do move" } },
    ],
  };
  assert.deepEqual(parseTranscriptPanel(json), [
    { startSeconds: 3, text: "Starfish move slowly" },
    { startSeconds: null, text: "but they do move" },
  ]);
  const untimed = { items: [{ transcriptSegmentViewModel: { simpleText: "No stamp at all" } }] };
  assert.deepEqual(parseTranscriptPanel(untimed), [{ startSeconds: null, text: "No stamp at all" }]);
});

test("a folder of the user's files: .srt keeps cue times, .txt gives text only, a video with no file is left as it was", () => {
  const dir = mkdtempSync(join(tmpdir(), "unbox-files-"));
  try {
    writeFileSync(join(dir, "vid0.srt"), "1\n00:00:02,000 --> 00:00:04,000\nMade-up first line\n\n2\n00:00:05,000 --> 00:00:06,000\nMade-up second line\n");
    writeFileSync(join(dir, "vid1.txt"), "Plain made-up text with no times");
    const out = attachTranscripts(snapshot(3), dir);
    assert.deepEqual(out.videos[0]!.transcriptSegments, [
      { startSeconds: 2, text: "Made-up first line" },
      { startSeconds: 5, text: "Made-up second line" },
    ]);
    assert.equal(out.videos[0]!.transcript, "Made-up first line Made-up second line");
    assert.equal(out.videos[0]!.transcriptSource, "file");
    assert.equal(out.videos[1]!.transcript, "Plain made-up text with no times");
    assert.equal(out.videos[1]!.transcriptSegments, undefined);
    assert.equal(out.videos[1]!.transcriptSource, "file");
    assert.deepEqual(out.videos[2], snapshot(3).videos[2]);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("a .vtt file's NOTE blocks and cue identifiers are not read as spoken lines", () => {
  const vtt = "WEBVTT\n\nNOTE made-up comment\nthat spans two lines\n\nintro-cue\n00:00:01.000 --> 00:00:02.000\nSpoken made-up line\n";
  assert.deepEqual(captionsToSegments(vtt), [{ startSeconds: 1, text: "Spoken made-up line" }]);
});
