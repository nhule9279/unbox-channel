// Every example channel is invented. These tests check that the snapshots stay fictional, load,
// and keep the shape each one was made to show (R1 edge cases).
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { loadSnapshot } from "../src/ingest/files.ts";
import { median, teardownChannel } from "../src/teardown.ts";

const DIR = "examples/channels";
const path = (name: string) => `${DIR}/${name}`;

test("every example channel loads, is marked fictional and uses only *.example URLs", () => {
  const files = readdirSync(DIR).filter((f) => f.endsWith(".json")).sort();
  for (const name of ["fictional-channel.json", "flat-channel.json", "no-dates-channel.json", "outliers-channel.json", "rising-channel.json", "small-channel.json"]) assert.ok(files.includes(name), name);
  for (const name of files) {
    const raw = readFileSync(path(name), "utf8");
    for (const url of raw.match(/https?:\/\/[^\s"]+/g) ?? []) assert.match(new URL(url).hostname, /\.example$/, `${name}: ${url}`);
    const s = loadSnapshot(path(name));
    assert.match(s.channel.title, /\(fictional\)$/, name);
    assert.ok(s.notes?.some((n) => /invented/.test(n)), `${name} says it is invented`);
    assert.equal(new Set(s.videos.map((v) => v.id)).size, s.videos.length, `${name}: video ids are unique`);
    assert.deepEqual(teardownChannel(s), teardownChannel(loadSnapshot(path(name))), `${name} gives the same teardown every run`);
  }
});

test("the small channel has fewer long-form videos than the 10-video minimum", () => {
  const t = teardownChannel(loadSnapshot(path("small-channel.json")));
  assert.equal(t.videos, 6);
  assert.equal(t.excluded.shorts, 1);
  assert.ok(t.videos < 10);
});

test("the flat channel has every long-form video within 25% of its median views", () => {
  const t = teardownChannel(loadSnapshot(path("flat-channel.json")), { top: 100 });
  assert.ok(t.videos >= 10);
  const views = t.mostViewed.map((v) => v.views!);
  assert.equal(views.length, t.videos);
  const m = median(views)!;
  for (const v of views) assert.ok(Math.abs(v - m) / m <= 0.25, `${v} vs median ${m}`);
});

test("the rising channel's newer half has at least 3 times the median views of its older half", () => {
  const s = loadSnapshot(path("rising-channel.json"));
  const t = teardownChannel(s, { top: 100 });
  assert.ok(t.videos >= 10);
  assert.equal(t.dated, t.videos);
  const byDate = [...t.mostViewed].sort((a, b) => Date.parse(a.publishedAt!) - Date.parse(b.publishedAt!));
  const half = Math.floor(byDate.length / 2);
  const older = median(byDate.slice(0, half).map((v) => v.views!))!;
  const newer = median(byDate.slice(byDate.length - half).map((v) => v.views!))!;
  assert.ok(newer >= 3 * older, `newer ${newer} vs older ${older}`);
});

test("the channel without dates has no exact upload date and says so", () => {
  const t = teardownChannel(loadSnapshot(path("no-dates-channel.json")));
  assert.ok(t.videos >= 10);
  assert.equal(t.dated, 0);
  assert.equal(t.firstUpload, undefined);
  const reason = `Not measured: the oldest long-form video has no exact date (0 of ${t.cadence.longForm} long-form videos have one).`;
  assert.equal(t.cadence.firstUploadNotMeasured, reason);
  assert.equal(t.cadence.measured, false);
  assert.equal(t.cadence.notMeasured, "Not measured: no long-form video has an exact date. Set YOUTUBE_API_KEY (free) to read exact dates: https://github.com/nhule9279/unbox-channel#try-it");
  assert.ok(t.limits.includes(reason));
  assert.ok(!t.limits.some((l) => /earliest of those/.test(l)));
});

test("the outliers channel has 20+ videos old enough for a usual level, and three clear outliers", () => {
  const s = loadSnapshot(path("outliers-channel.json"));
  assert.ok(s.fetchedAt, "fetchedAt is the reference time for video age");
  const now = Date.parse(s.fetchedAt!);
  // Long-form, views known, at least 28 days old: the eligibility rules of the usual-level spec.
  const eligible = s.videos.filter((v) => v.durationSeconds! > 180 && typeof v.views === "number" && now - Date.parse(v.publishedAt!) >= 28 * 86400000);
  assert.ok(eligible.length >= 20, `${eligible.length} eligible`);
  assert.ok(s.videos.length > eligible.length, "a Short or a recent video is there to be left out");
  // Up to 10 eligible neighbours each side by upload order, at least 5: videos at 2x or more of that median.
  const high = eligible.flatMap((v, i) => {
    const k = Math.min(10, i, eligible.length - 1 - i);
    if (k < 5) return [];
    const usual = median([...eligible.slice(i - k, i), ...eligible.slice(i + 1, i + 1 + k)].map((n) => n.views!))!;
    assert.ok(usual >= 100);
    return v.views! / usual >= 2 ? [v.id] : [];
  });
  assert.equal(high.length, 3, high.join(", "));
});
