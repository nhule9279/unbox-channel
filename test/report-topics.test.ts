// Channels and videos are invented. No real channel or video is named.
// Wiring of topic groups into the teardown, top vs rest and the report.
// Specs: design/specs/2026-12-07-topic-groups.md, design/specs/2026-12-07-html-report.md
import assert from "node:assert/strict";
import { test } from "node:test";
import { buildReport } from "../src/report/build.ts";
import { renderMarkdown, teardownChannel } from "../src/teardown.ts";
import type { ChannelSnapshot, Video } from "../src/types.ts";

const DAY = 86_400_000;
const NOW = Date.parse("2026-12-01T00:00:00Z");
const wob = (j: number) => 1 + (((j * 37) % 11) - 5) / 100;
const OTHER = ["amber", "brisk", "cobalt", "dune", "ember", "fjord", "gale", "harbor", "iris", "jade", "kelp", "lumen", "moss", "nectar", "onyx", "pebble", "quill", "rover", "sage", "tundra"];
const channel = (n: number, views: (j: number) => number, title: (j: number) => string): ChannelSnapshot => ({
  channel: { id: "UCfictional0000000000000", title: "Fictional Workshop" },
  source: "youtube-data-api",
  fetchedAt: new Date(NOW).toISOString(),
  videos: Array.from({ length: n }, (_, i): Video => {
    const j = n - 1 - i;
    return { id: `vid${String(j).padStart(8, "0")}`, title: title(j), durationSeconds: 700, views: views(j), publishedAt: new Date(NOW - (40 + 7 * i) * DAY).toISOString() };
  }),
});
const TOP = new Set([10, 17, 24, 31, 38, 45]);
// Top videos are about crystal radios; the others are each about something else.
const grouped = channel(
  60,
  (j) => Math.round((TOP.has(j) ? 50_000 : 10_000) * wob(j)),
  (j) => (TOP.has(j) ? `Crystal radio build ${String.fromCharCode(97 + (j % 26))}` : `${OTHER[j % 20]} ${OTHER[(j * 7 + 3) % 20]} note ${String.fromCharCode(97 + (j % 26))}${String.fromCharCode(97 + Math.floor(j / 26))}`),
);

test("topic groups are measured, printed and tried in top vs rest", () => {
  const t = teardownChannel(grouped, { now: NOW });
  assert.ok(t.topics.measured);
  const g = t.topics.groups.find((x) => x.keywords.includes("crystal"));
  assert.ok(g, "crystal group");
  assert.equal(g.videos.length, 6);
  const md = renderMarkdown(t);
  assert.match(md, /## Topic groups\n\nGroups by shared title keywords\. 60 long-form videos: \d+ in \d+ groups?, \d+ other\./);
  assert.match(md, /\| build · crystal · radio \| 6 \| /);
  const trait = t.topVsRest.traits.find((x) => x.id === `topic:${g.id}`);
  assert.ok(trait?.reported, "group trait reported");
  const keep = buildReport(t).keep.find((l) => l.id === `trait:topic:${g.id}`);
  assert.equal(keep?.text, "Group 'build · crystal · radio'");
});

test("a small channel: topic groups Not measured", () => {
  const small = channel(8, () => 1_000, (j) => `Fictional video ${j}`);
  const t = teardownChannel(small, { now: NOW });
  assert.equal(t.topics.measured, false);
  assert.match(renderMarkdown(t), /## Topic groups\n\nNot measured: 8 long-form videos, 10 needed\./);
});

test("a group with no public view count shows n/a, not 0", () => {
  const hidden: ChannelSnapshot = { ...grouped, videos: grouped.videos.map((v) => (v.title.startsWith("Crystal") ? { ...v, views: undefined } : v)) };
  delete (hidden.videos.find((v) => v.title.startsWith("Crystal")) as { views?: number }).views;
  const t = teardownChannel(hidden, { now: NOW });
  const g = t.topics.groups.find((x) => x.keywords.includes("crystal"))!;
  assert.equal(g.medianViews, undefined);
  assert.match(renderMarkdown(t), /\| build · crystal · radio \| 6 \| n\/a \| /);
});

test("generic words (make, get, work) never form a group", () => {
  const generic = channel(30, (j) => Math.round(5_000 * wob(j)), (j) => `${["Make", "Get", "Work", "Use", "Know"][j % 5]} ${OTHER[j % 20]} ${OTHER[(j * 3 + 7) % 20]}${String.fromCharCode(97 + j)}`);
  const t = teardownChannel(generic, { now: NOW });
  for (const g of t.topics.groups) for (const k of ["make", "get", "work", "use", "know"]) assert.equal(g.keywords.includes(k), false, g.keywords.join(" "));
});
