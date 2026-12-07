// Channels and videos are invented. No real channel or video is named.
// Spec: design/specs/2026-12-07-inflection-point.md
import assert from "node:assert/strict";
import { test } from "node:test";
import { inflection, inflectionLines, medianGapDays } from "../src/signals/inflection.ts";
import type { Trait } from "../src/signals/traits.ts";
import type { ChannelSnapshot, Video } from "../src/types.ts";

const DAY = 86_400_000;
const NOW = Date.parse("2026-12-01T00:00:00Z");

/** n long-form videos; views(j) with j = 0 the OLDEST upload. One a week, the newest 40 days old. */
const channel = (n: number, views: (j: number) => number, over: (j: number) => Partial<Video> = () => ({})): ChannelSnapshot => ({
  channel: { id: "UCfictional0000000000000", title: "Fictional" },
  source: "youtube-data-api",
  videos: Array.from({ length: n }, (_, i): Video => {
    const j = n - 1 - i;
    return { id: `vid${String(j).padStart(8, "0")}`, title: `Fictional video ${j}`, durationSeconds: 700, views: views(j), publishedAt: new Date(NOW - (40 + 7 * i) * DAY).toISOString(), ...over(j) };
  }),
});
/** A little deterministic wobble so medians are not all equal. */
const wob = (j: number) => 1 + (((j * 37) % 11) - 5) / 100;
const step = (at: number, lo = 1_900, hi = 6_200) => (j: number) => Math.round((j < at ? lo : hi) * wob(j));

test("case 5: a real step is found at exactly upload 34 of 60, with levels before and after", () => {
  const r = inflection(channel(60, step(33)), NOW, []);
  assert.equal(r.found, true);
  assert.equal(r.position, 34);
  assert.equal(r.of, 60);
  assert.ok(Math.abs(r.before! - 1_900) < 100 && Math.abs(r.after! - 6_200) < 300);
  assert.equal(r.date, channel(60, step(33)).videos[26]!.publishedAt!.slice(0, 10));
  const md = inflectionLines(r).join("\n");
  assert.match(md, /Unbox estimate · not YouTube data\. The usual level rose about 3\.\d× around upload 34 of 60 \(\d{4}-\d\d-\d\d\) and stayed there/);
});

test("case 1: a flat channel has no point", () => {
  const r = inflection(channel(60, (j) => Math.round(5_000 * wob(j))), NOW, []);
  assert.equal(r.found, false);
  assert.match(inflectionLines(r)[0]!, /No clear inflection: the usual level never rose 2× and held for 8 videos \(60 eligible videos\)\./);
});

test("case 2: steady growth from 1,000 to 3,000 has no point", () => {
  assert.equal(inflection(channel(60, (j) => Math.round(1_000 + (2_000 * j) / 59)), NOW, []).found, false);
});

test("case 3: one video at 20× has no point", () => {
  assert.equal(inflection(channel(60, (j) => (j === 30 ? 100_000 : Math.round(5_000 * wob(j)))), NOW, []).found, false);
});

test("case 4: a burst of 6 high videos then back down has no point", () => {
  assert.equal(inflection(channel(60, (j) => Math.round((j >= 30 && j < 36 ? 20_000 : 5_000) * wob(j))), NOW, []).found, false);
});

test("case 6: a step down has no point", () => {
  assert.equal(inflection(channel(60, step(33, 6_200, 1_900)), NOW, []).found, false);
});

test("case 7: 29 eligible videos give No clear inflection with the count", () => {
  const r = inflection(channel(29, step(15)), NOW, []);
  assert.equal(r.found, false);
  assert.match(inflectionLines(r)[0]!, /No clear inflection: 29 eligible videos, 30 needed\./);
});

test("case 8: a jump only in videos under 28 days old gives no point", () => {
  const s = channel(60, (j) => Math.round((j >= 57 ? 50_000 : 5_000) * wob(j)));
  s.videos.slice(0, 3).forEach((v, k) => (v.publishedAt = new Date(NOW - (3 + 7 * k) * DAY).toISOString()));
  assert.equal(inflection(s, NOW, []).found, false);
});

test("case 9: without a date on the point, the nearest dated videos bound it", () => {
  const s = channel(60, step(33), (j) => (j >= 20 && j <= 40 && j !== 25 && j !== 38 ? { publishedAt: undefined } : {}));
  const r = inflection(s, NOW, []);
  assert.equal(r.position, 34);
  assert.equal(r.date, undefined);
  const dated = (j: number) => s.videos.find((v) => v.id === `vid${String(j).padStart(8, "0")}`)!.publishedAt!.slice(0, 10);
  assert.deepEqual(r.dateBetween, [dated(25), dated(38)]);
  assert.match(inflectionLines(r).join("\n"), new RegExp(`between ${dated(25)} and ${dated(38)}`));
});

test("case 10: before/after lines list a trait that changes by 20 points or more, and not a small change", () => {
  const big: Trait = { id: "frame", label: 'Title frame "[-ing word] a […]"', phrase: "", has: (v) => { const j = Number(v.id.slice(3)); return j < 33 ? j % 7 === 0 : j % 9 !== 0; } };
  const small: Trait = { id: "number", label: "Title contains a number", phrase: "", has: (v) => Number(v.id.slice(3)) % 4 === 0 };
  const r = inflection(channel(60, step(33)), NOW, [big, small]);
  assert.deepEqual(r.changes.map((c) => c.id), ["frame"]);
  const c = r.changes[0]!;
  assert.equal(c.before[1], 20);
  assert.equal(c.after[1], 20);
  assert.match(inflectionLines(r).join("\n"), /- Title frame "\[-ing word\] a \[…\]": before \d+ of 20, after \d+ of 20/);
  assert.match(inflectionLines(r).join("\n"), /Median length: before 11:40, after 11:40/);
});

test("case 10b: a trait at 4 of 20 before and 6 of 18 after (13 points) is not listed", () => {
  const nearIds = new Set([13, 17, 21, 25, 33, 36, 39, 42, 45, 48]);
  const near: Trait = { id: "near", label: "Near the threshold", phrase: "", has: (v) => nearIds.has(Number(v.id.slice(3))) };
  const big: Trait = { id: "frame", label: "Big change", phrase: "", has: (v) => Number(v.id.slice(3)) >= 33 };
  const r = inflection(channel(51, step(33)), NOW, [near, big]);
  assert.equal(r.found, true);
  assert.deepEqual([r.sides!.beforeVideos, r.sides!.afterVideos], [20, 18]);
  assert.deepEqual(r.changes.map((c) => c.id), ["frame"]);
  assert.doesNotMatch(inflectionLines(r).join("\n"), /Near the threshold/);
});

test("case 11: the same snapshot gives the same result", () => {
  const s = channel(60, step(33));
  assert.equal(JSON.stringify(inflection(s, NOW, [])), JSON.stringify(inflection(structuredClone(s), NOW, [])));
});

test("the teardown carries the inflection point, and explain names its thresholds", async () => {
  const { teardownChannel, renderMarkdown } = await import("../src/teardown.ts");
  const { EXPLAIN } = await import("../src/explain.ts");
  const { INFLECTION } = await import("../src/config.ts");
  const t = teardownChannel(channel(60, step(33)), { now: NOW });
  assert.equal(t.inflection.position, 34);
  assert.match(renderMarkdown(t), /## Inflection point \(provisional\)\n\nUnbox estimate · not YouTube data\. The usual level rose about/);
  for (const v of [INFLECTION.minEligible, INFLECTION.before, INFLECTION.heldFor, INFLECTION.rolling, INFLECTION.minRise, INFLECTION.compareWindow, INFLECTION.minChangePoints]) assert.match(EXPLAIN.inflection!, new RegExp(String(v)));
  assert.match(EXPLAIN.inflection!, new RegExp(`at least ${INFLECTION.datedShareForCadence * 100}% of that side is dated`));
});

test("upload gap: a gap that spans an undated upload counts per upload, not as one long gap", () => {
  // 20 uploads, oldest first. True gaps: 12 of 6 days and 7 of 8 days, so the median gap is 6.
  const gaps = [6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 8, 8, 8, 8, 8, 8, 8];
  const dates: (number | undefined)[] = [0];
  for (const g of gaps) dates.push(dates[dates.length - 1]! + g * DAY);
  // Four uploads inside runs of 6-day gaps have no date (80% stay dated).
  for (const k of [1, 3, 5, 7]) dates[k] = undefined;
  assert.equal(medianGapDays(dates, 0.8), 6);
  // Below the dated share, no gap is given.
  dates[9] = undefined;
  assert.equal(medianGapDays(dates, 0.8), undefined);
  // Fully dated weekly uploads read as 7.
  assert.equal(medianGapDays([0, 7 * DAY, 14 * DAY, 21 * DAY], 0.8), 7);
  // A side with too few dated videos says so, not that dates need an API key.
  const s = channel(60, step(33), (j) => (j >= 13 && j <= 22 ? { publishedAt: undefined } : {}));
  assert.match(inflectionLines(inflection(s, NOW, [])).join("\n"), /Upload gap: before n\/a \(fewer than 80% of the videos on that side are dated\), after 7 days/);
});
