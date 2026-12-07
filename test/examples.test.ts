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
  for (const name of ["fictional-channel.json", "flat-channel.json", "no-dates-channel.json", "rising-channel.json", "small-channel.json"]) assert.ok(files.includes(name), name);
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
  assert.ok(t.limits.includes(`Only 0 of ${t.videos} videos have an exact upload date, so the first upload date is the earliest of those.`));
});
