// Channels and videos are invented. No real channel or video is named.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { loadSnapshot } from "../src/ingest/files.ts";
import { median, renderMarkdown, SHORTS_MAX_SECONDS, teardownChannel } from "../src/teardown.ts";
import type { ChannelSnapshot, Video } from "../src/types.ts";

const EXAMPLE = "examples/channels/fictional-channel.json";
const video = (i: number, over: Partial<Video> = {}): Video => ({ id: `vid${String(i).padStart(8, "0")}`, title: `Fictional video ${i}`, durationSeconds: 600 + i, views: 1000 * (i + 1), publishedAt: new Date(Date.UTC(2026, 10, 30 - i)).toISOString(), ...over });
const snap = (videos: Video[], notes?: string[]): ChannelSnapshot => ({ channel: { id: "UCfictional0000000000000", title: "Fictional" }, source: "file", videos, ...(notes ? { notes } : {}) });

test("median of odd, even and empty lists", () => {
  assert.equal(median([3, 1, 2]), 2);
  assert.equal(median([4, 1, 3, 2]), 2.5);
  assert.equal(median([]), undefined);
});

test("Shorts are left out and counted; a video with no length is kept", () => {
  const t = teardownChannel(snap([video(0), video(1, { durationSeconds: SHORTS_MAX_SECONDS }), video(2, { durationSeconds: undefined }), video(3, { durationSeconds: SHORTS_MAX_SECONDS + 1 })]));
  assert.equal(t.videos, 3);
  assert.deepEqual(t.excluded, { shorts: 1, unknownLength: 1 });
  assert.ok(!t.newest.some((v) => v.id === "vid00000001"));
});

test("most viewed is sorted by views, ties by id, and newest keeps upload order", () => {
  const t = teardownChannel(snap([video(0, { views: 50 }), video(1, { views: 900 }), video(2, { views: 900 }), video(3, { views: undefined }), video(4, { views: 10 })]), { top: 3 });
  assert.deepEqual(t.mostViewed.map((v) => v.id), ["vid00000001", "vid00000002", "vid00000000"]);
  assert.deepEqual(t.newest.map((v) => v.id), ["vid00000000", "vid00000001", "vid00000002"]);
  assert.ok(t.limits.includes("1 of 5 videos have no public view count."));
});

test("first upload is the earliest exact date, and missing dates are reported", () => {
  const t = teardownChannel(snap([video(0), video(1), video(2, { publishedAt: undefined })]));
  assert.equal(t.firstUpload, video(1).publishedAt);
  assert.equal(t.dated, 2);
  assert.ok(t.limits.some((l) => /Only 2 of 3 videos have an exact upload date/.test(l)));
  assert.match(renderMarkdown(t), /Earliest dated upload: 2026-11-29/);
});

test("an empty channel is reported as not measured, and the reader's notes are kept", () => {
  const t = teardownChannel(snap([], ["The upload history could not be read."]));
  assert.equal(t.videos, 0);
  assert.equal(t.firstUpload, undefined);
  assert.deepEqual(t.limits, ["No long-form videos were found.", "The upload history could not be read."]);
  const md = renderMarkdown(t);
  assert.match(md, /First upload: Not measured\. Median length: Not measured\./);
  assert.match(md, /Unbox estimate · not YouTube data\./);
});

test("the example channel is fictional and gives the same teardown every run", () => {
  const raw = readFileSync(EXAMPLE, "utf8");
  for (const url of raw.match(/https?:\/\/[^\s"]+/g) ?? []) assert.match(new URL(url).hostname, /\.example$/, url);
  const t = teardownChannel(loadSnapshot(EXAMPLE));
  assert.equal(t.videos, 14);
  assert.equal(t.excluded.shorts, 2);
  assert.equal(t.mostViewed[0]!.title, "The last wooden shipyard on the coast");
  assert.deepEqual(teardownChannel(loadSnapshot(EXAMPLE)), t);
});

test("the CLI reads a snapshot file, prints Markdown or JSON, and exits 2 on bad usage", () => {
  const md = execFileSync(process.execPath, ["src/cli.ts", "channel", "--from", EXAMPLE], { encoding: "utf8" });
  assert.match(md, /^# Channel teardown: Tidepool Atlas \(fictional\)/);
  const json = JSON.parse(execFileSync(process.execPath, ["src/cli.ts", "channel", "--from", EXAMPLE, "--json", "--top", "2"], { encoding: "utf8" }));
  assert.equal(json.mostViewed.length, 2);
  assert.throws(() => execFileSync(process.execPath, ["src/cli.ts", "nope"], { stdio: "pipe" }), (e: { status: number }) => e.status === 2);
  for (const bad of ["abc", "0", "-1", "2.5", ""])
    assert.throws(() => execFileSync(process.execPath, ["src/cli.ts", "channel", "--from", EXAMPLE, `--top=${bad}`], { stdio: "pipe" }), (e: { status: number; stderr: Buffer }) => e.status === 2 && /--top needs a whole number/.test(e.stderr.toString()), bad);
  assert.match(execFileSync(process.execPath, ["src/cli.ts", "--help"], { encoding: "utf8" }), /--top <n>/);
});
