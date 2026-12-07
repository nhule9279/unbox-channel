// Channels and videos are invented. No real channel or video is named.
// Spec: design/specs/2026-12-07-html-report.md
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { buildReport } from "../src/report/build.ts";
import { TEMPLATES } from "../src/report/headline.ts";
import { UNLOCK } from "../src/report/unlock.ts";
import { teardownChannel } from "../src/teardown.ts";
import type { ChannelSnapshot, Video } from "../src/types.ts";

const DAY = 86_400_000;
const NOW = Date.parse("2026-12-01T00:00:00Z");
const BANNED = /\b(viral|secret|formula|what works|clone|safe|guaranteed|makes|drives|because)\b|viral score/i;
const example = (name: string) => JSON.parse(readFileSync(`examples/channels/${name}.json`, "utf8")) as ChannelSnapshot;

/** n long-form videos, newest first; views(j) with j = 0 the oldest. */
const channel = (n: number, views: (j: number) => number, over: (j: number) => Partial<Video> = () => ({})): ChannelSnapshot => ({
  channel: { id: "UCfictional0000000000000", title: "Fictional" },
  source: "youtube-data-api",
  fetchedAt: new Date(NOW).toISOString(),
  videos: Array.from({ length: n }, (_, i): Video => {
    const j = n - 1 - i;
    return { id: `vid${String(j).padStart(8, "0")}`, title: `Fictional video ${j}`, durationSeconds: 700, views: views(j), publishedAt: new Date(NOW - (40 + 7 * i) * DAY).toISOString(), ...over(j) };
  }),
});
const wob = (j: number) => 1 + (((j * 37) % 11) - 5) / 100;
const TOP = new Set([10, 17, 24, 31, 38, 45]);
const withTop = channel(60, (j) => Math.round((TOP.has(j) ? 50_000 : 10_000) * wob(j)), (j) => ({ durationSeconds: TOP.has(j) ? 1_500 : 650 + (j % 5) * 10 }));

test("test 1: headline order: inflection (H2) leads over a trait (H3); a trait alone gives H3", () => {
  const step = channel(60, (j) => Math.round((j < 33 ? 1_900 : 6_200) * wob(j)), (j) => ({ durationSeconds: j % 7 === 0 ? 1_500 : 650 }));
  assert.equal(buildReport(teardownChannel(step, { now: NOW })).headline.template, "H2");
  const r = buildReport(teardownChannel(withTop, { now: NOW }));
  assert.equal(r.headline.template, "H3");
  assert.match(r.headline.text, /^6 of the 6 videos furthest above this channel's usual level are longer than the channel's median length, vs \d+ of 44 others \(provisional\)$/);
  assert.equal(r.headline.estimate, true);
});

test("test 2: no clear pattern on the flat channel (H6) and on a small one (H7, with its reason)", () => {
  const flat = buildReport(teardownChannel(channel(40, (j) => Math.round(5_000 * wob(j))), { now: NOW }));
  assert.equal(flat.headline.template, "H6");
  assert.match(flat.headline.text, /^No clear pattern yet: \d+ long-form videos, 0 at 3\.0× or more \(provisional\)$/);
  const small = buildReport(teardownChannel(example("small-channel"), { now: NOW }));
  assert.equal(small.headline.template, "H7");
  assert.match(small.headline.text, /^No clear pattern: .*needed$/);
});

test("test 3: every template is free of banned words and carries its marks", () => {
  const phrases = ["are longer than the channel's median length", "have a number in the title", "are in the group 'radio · crystal'", "use large text on the thumbnail (estimated)"];
  const all = [
    ...phrases.map((p) => TEMPLATES.H1(2, 3, p)),
    TEMPLATES.H2("3.3", "upload 34 of 60"),
    ...phrases.map((p) => TEMPLATES.H3(4, 5, p, 6, 22)),
    TEMPLATES.H4("Fault named before 0:25", 8, 9),
    TEMPLATES.H5(14, 27, "[-ing word] a […]"),
    TEMPLATES.H6(27, 0),
    TEMPLATES.H7("19 eligible long-form videos older than 28 days, 20 needed"),
  ];
  for (const s of all) assert.doesNotMatch(s, BANNED, s);
  for (const s of [TEMPLATES.H2("3.3", "x"), TEMPLATES.H3(4, 5, "x", 6, 22), TEMPLATES.H4("x", 8, 9), TEMPLATES.H6(27, 1)]) assert.match(s, /\(provisional\)/, s);
});

test("test 4: Do this next lists only commands this version has, with the unlock action first", () => {
  const noKey = example("no-dates-channel");
  const r = buildReport(teardownChannel(noKey, { now: NOW }));
  assert.match(r.next[0]!.text, /YOUTUBE_API_KEY/);
  assert.ok(r.next.every((n) => n.command === undefined), "no command that does not exist yet");
  const later = buildReport(teardownChannel(withTop, { now: NOW }), { commands: { diff: true, video: true, channels: true, mine: true } });
  const highest = teardownChannel(withTop, { now: NOW }).usualLevel.videos[0]!.id;
  assert.deepEqual(later.next.map((n) => n.command), ['unbox diff --title "..."', `unbox video ${highest}`, "unbox @… @… @this-channel"]);
  for (const n of later.next) assert.doesNotMatch(n.text, /title:|script|hook line/i);
});

test("test 5: every Not measured line has a code in the unlock registry", () => {
  for (const name of ["flat-channel", "small-channel", "no-dates-channel", "outliers-channel", "rising-channel", "fictional-channel"]) {
    const r = buildReport(teardownChannel(example(name), { now: NOW }));
    for (const l of r.notMeasured) {
      assert.ok(l.code in UNLOCK, `${name}: ${l.code}`);
      assert.ok(l.unlock.length > 0);
    }
  }
});

test("test 6: every Keep and Change line has evidence that resolves to a video page", () => {
  const r = buildReport(teardownChannel(withTop, { now: NOW }), { frame: { pattern: "[-ing word] a […]", titles: ["vid00000001", "vid00000002", "vid00000003"].concat(Array.from({ length: 15 }, (_, k) => `vid000000${String(k + 10)}`)), of: 60 } });
  assert.ok(r.keep.length > 0 && r.change.length > 0);
  for (const l of [...r.keep, ...r.change]) {
    assert.ok(l.evidence.length > 0, l.id);
    for (const e of l.evidence) assert.match(e.url, /^https:\/\/www\.youtube\.com\/watch\?v=vid\d{8}$/);
  }
  assert.ok(r.keep.every((l) => /\(provisional\)/.test(l.note!)));
});

test("key figures: cadence, usual level and highest ratio, with the estimate label where they rest on the usual level", () => {
  const r = buildReport(teardownChannel(withTop, { now: NOW }));
  const [cad, level, top] = r.figures as { id: string; big: string; small: string; estimate: boolean }[];
  assert.equal(cad!.big, "Weekly");
  assert.match(cad!.small, /59 of 59 gaps are 7 days/);
  assert.equal(level!.estimate, true);
  assert.match(level!.big, /^~10,000$/);
  assert.match(top!.big, /^\d+\.\d×$/);
  assert.match(top!.small, /outperformer \(provisional\)/);
});

test("cadence: an undated upload between two dated ones does not read as a two-week gap", () => {
  // Weekly uploads; every third video has no date (67% dated, under the 80% needed).
  const sparse = channel(60, (j) => Math.round(10_000 * wob(j)), (j) => (j % 3 === 1 ? { publishedAt: undefined } : {}));
  const [cad1] = buildReport(teardownChannel(sparse, { now: NOW })).figures as { id: string; big?: string; notMeasured?: string }[];
  assert.equal(cad1!.big, undefined);
  assert.match(cad1!.notMeasured ?? "", /fewer than 80% of long-form videos have an exact date/);
  // Every sixth video undated (83% dated): still weekly, and the gaps that span one count per upload.
  const most = channel(60, (j) => Math.round(10_000 * wob(j)), (j) => (j % 6 === 1 ? { publishedAt: undefined } : {}));
  const [cad2] = buildReport(teardownChannel(most, { now: NOW })).figures as { id: string; big: string; small: string }[];
  assert.equal(cad2!.big, "Weekly");
  assert.match(cad2!.small, /59 of 59 gaps are 7 days/);
});

test("timeline: on the date axis an undated video sits between its dated neighbours, inside the chart", async () => {
  const { xValues, timelineSvg } = await import("../src/report/timeline-svg.ts");
  // 10 weekly videos, 2 without a date (80% dated, so the date axis is used).
  const s = channel(10, (j) => 1_000 + j, (j) => (j === 3 || j === 7 ? { publishedAt: undefined } : {}));
  const tl = buildReport(teardownChannel(s, { now: NOW })).timeline;
  assert.equal(tl.axis, "date");
  const xs = xValues(tl);
  for (let i = 1; i < xs.length; i++) assert.ok(xs[i]! > xs[i - 1]!, `upload order kept at ${i}`);
  const dated = tl.points.map((p) => p.date).filter((x): x is string => !!x).map((x) => Date.parse(x));
  for (const x of xs) assert.ok(x >= Math.min(...dated) && x <= Math.max(...dated));
  const cx = [...timelineSvg(tl).matchAll(/<circle cx="([\d.]+)"/g)].map((m) => Number(m[1]));
  assert.equal(cx.length, 10);
  for (const x of cx) assert.ok(x >= 60 && x <= 1080, `x ${x} inside the chart`);
  for (let i = 1; i < cx.length; i++) assert.ok(cx[i]! > cx[i - 1]!, `circles keep upload order at ${i}`);
  assert.ok(cx[0]! < 100 && cx.at(-1)! > 1040, "dated points span the chart");
});

test("test 7: the HTML has no script, no external source, no image data; hostile titles are escaped; CSP is set", async () => {
  const { renderHtml } = await import("../src/report/html.ts");
  const hostile = channel(40, (j) => Math.round((j === 20 ? 50_000 : 5_000) * wob(j)), (j) => (j === 20 ? { title: `<script>alert(1)</script>"><img src=x onerror=alert(2)>` } : {}));
  const html = renderHtml(buildReport(teardownChannel(hostile, { now: NOW })), { markdown: "## x\n<script>" });
  assert.doesNotMatch(html, /<script/i);
  assert.doesNotMatch(html, /<img/i);
  assert.doesNotMatch(html, /data:image|i\.ytimg\.com/);
  assert.doesNotMatch(html, /<[a-z][^>]*\ssrc=/i, "no tag loads a source");
  assert.match(html, /&lt;script&gt;alert\(1\)&lt;\/script&gt;&quot;&gt;&lt;img src=x onerror=alert\(2\)&gt;/);
  assert.match(html, /<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'">/);
  for (const href of html.match(/href="[^"]*"/g) ?? []) assert.match(href, /^href="https:\/\/(www\.youtube\.com\/watch\?v=|github\.com\/nhule9279\/unbox-channel)/, href);
  assert.match(html, /Patterns are correlations, not causes\. No view or revenue prediction\./);
});

test("test 9: the same inputs give byte-identical HTML", async () => {
  const { renderHtml } = await import("../src/report/html.ts");
  const a = renderHtml(buildReport(teardownChannel(withTop, { now: NOW })));
  const b = renderHtml(buildReport(teardownChannel(structuredClone(withTop), { now: NOW })));
  assert.equal(a, b);
});

test("the CLI saves the report in the cache folder, prints its path, and copies it with --html", async () => {
  const { execFileSync } = await import("node:child_process");
  const { existsSync, mkdtempSync, readFileSync: read } = await import("node:fs");
  const { tmpdir } = await import("node:os");
  const { join } = await import("node:path");
  const dir = mkdtempSync(join(tmpdir(), "unbox-report-"));
  const copy = join(dir, "out", "report.html");
  const res = execFileSync(process.execPath, ["src/cli.ts", "channel", "--from", "examples/channels/outliers-channel.json", "--html", copy], { encoding: "utf8", env: { ...process.env, UNBOX_CACHE_DIR: dir }, stdio: ["ignore", "pipe", "pipe"] });
  assert.match(res, /## Views relative/);
  const saved = join(dir, "reports", "UCfictionalVoltBench00000-2026-11-30.html");
  assert.ok(existsSync(saved));
  assert.equal(read(copy, "utf8"), read(saved, "utf8"));
});

test("test 8: the share card shows no performance numbers, hides the channel name by default, and keeps its footer", async () => {
  const { buildCard, cardText, renderCardSvg, CARD_FOOTER } = await import("../src/report/card.ts");
  const examples = ["outliers-channel", "rising-channel", "flat-channel", "fictional-channel"].map((n) => example(n));
  for (const s of [...examples, withTop]) {
    const r = buildReport(teardownChannel(s, { now: NOW }), { frame: { pattern: "[-ing word] a […]", titles: s.videos.slice(0, 12).map((v) => v.id), of: 20 }, keep: [{ id: "r3:hook", text: "Fault or goal named before 0:25", count: [8, 9], kind: "measured", evidence: [] }] });
    const card = buildCard(r, { angle: "I fix things live" });
    const text = cardText(card);
    const svg = renderCardSvg(card);
    for (const out of [text, svg]) {
      assert.doesNotMatch(out, /×|views|outperformer|usual level|top videos|above/i);
      assert.ok(!out.includes(s.channel.title), "channel name hidden");
      assert.ok(out.includes(CARD_FOOTER));
    }
    // Every number on the card sits inside an "N of M" or the fixed hook time of the Keep line.
    const numbers = text.replace(/\d+ of \d+/g, "").replace(/0:25/g, "").match(/\d/g);
    assert.equal(numbers, null, text);
    assert.doesNotMatch(svg, /<image/);
    assert.ok(buildCard(r).keep.every((k) => !/more common/.test(k)));
  }
  const shown = buildCard(buildReport(teardownChannel(withTop, { now: NOW })), { showName: true });
  assert.equal(shown.title, "What I learned from Fictional");
  assert.equal(buildCard(buildReport(teardownChannel(withTop, { now: NOW })), { angle: "x".repeat(200) }).angle!.length, 120);
});

test("the share command draws a 1200×630 PNG from the last report and prints the text version", async () => {
  const { execFileSync } = await import("node:child_process");
  const { mkdtempSync, readFileSync: read } = await import("node:fs");
  const { tmpdir } = await import("node:os");
  const { join } = await import("node:path");
  const dir = mkdtempSync(join(tmpdir(), "unbox-share-"));
  const env = { ...process.env, UNBOX_CACHE_DIR: dir };
  execFileSync(process.execPath, ["src/cli.ts", "channel", "--from", "examples/channels/outliers-channel.json"], { env, stdio: "ignore" });
  const out = join(dir, "card.png");
  const text = execFileSync(process.execPath, ["src/cli.ts", "share", "--angle", "My own repairs, live", "--out", out], { env, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
  assert.match(text, /^What I learned from a channel in my niche/);
  assert.match(text, /My angle: My own repairs, live/);
  const png = read(out);
  assert.deepEqual([...png.subarray(1, 4)], [0x50, 0x4e, 0x47]);
  assert.equal(png.readUInt32BE(16), 1200);
  assert.equal(png.readUInt32BE(20), 630);
  // Given a channel snapshot instead of a saved report, share says so and stops.
  const { spawnSync } = await import("node:child_process");
  const bad = spawnSync(process.execPath, ["src/cli.ts", "share", "--from", "examples/channels/outliers-channel.json"], { env, encoding: "utf8" });
  assert.equal(bad.status, 2);
  assert.match(bad.stderr, /is not an Unbox report/);
  const notJson = spawnSync(process.execPath, ["src/cli.ts", "share", "--from", "README.md"], { env, encoding: "utf8" });
  assert.equal(notJson.status, 2);
  assert.match(notJson.stderr, /is not an Unbox report/);
});
