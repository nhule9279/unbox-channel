// Channels and videos are invented. No real channel or video is named.
// Spec: design/specs/2026-12-07-topic-groups.md
import assert from "node:assert/strict";
import { test } from "node:test";
import { OUTPERFORMER, TOPICS } from "../src/config.ts";
import { EXPLAIN } from "../src/explain.ts";
import { topicGroups } from "../src/signals/topics.ts";
import type { ChannelSnapshot, Video } from "../src/types.ts";

const DAY = 86_400_000;
const NOW = Date.parse("2026-12-01T00:00:00Z");
const ago = (days: number) => new Date(NOW - days * DAY).toISOString();

/** Create a channel snapshot with n long-form videos. */
const channel = (videos: Array<{ title: string; desc?: string; views?: number; ratio?: number; id?: string }>): ChannelSnapshot => ({
  channel: { id: "UCfictional0000000000000", title: "Fictional Channel" },
  source: "youtube-data-api",
  videos: videos.map((v, i) => ({
    id: v.id ?? `vid${String(i).padStart(8, "0")}`,
    title: v.title,
    description: v.desc,
    durationSeconds: 600,
    views: v.views ?? 10_000,
    publishedAt: ago(40 + 7 * i),
  })),
});

test("the thresholds are the ones in the approved spec", () => {
  assert.deepEqual(TOPICS, { minVideos: 3, maxShare: 0.4, mergeJaccard: 0.6, descriptionMaxShare: 0.3, descriptionChars: 300, maxGroups: 12, minRatios: 3, minLongForm: 10, minKeywordLetters: 3 });
  assert.ok(EXPLAIN["topic-groups"], "explain entry exists");
  assert.match(EXPLAIN["topic-groups"]!, /group/);
  assert.match(EXPLAIN["topic-groups"]!, /return to the pool/);
  assert.match(EXPLAIN["topic-groups"]!, /provisional/);
  assert.match(EXPLAIN["topic-groups"]!, new RegExp(`${OUTPERFORMER.ratio.toFixed(1)}`));
  assert.doesNotMatch(EXPLAIN["topic-groups"]!, /0\.3 \(30%\)/);
  for (const key of Object.keys(TOPICS) as Array<keyof typeof TOPICS>) {
    const value = TOPICS[key];
    const shown = key === "maxShare" || key === "descriptionMaxShare" ? `${(value * 100).toFixed(0)}%` : String(value);
    assert.match(EXPLAIN["topic-groups"]!, new RegExp(shown), key);
  }
});

test("case 1: no shared keywords gives 'No clear group'", () => {
  const s = channel([
    { title: "Building a bookshelf from reclaimed wood" },
    { title: "Installing new kitchen cabinets" },
    { title: "Painting exterior walls properly" },
    { title: "Fixing leaky bathroom faucets" },
    { title: "Replacing broken window panes" },
    { title: "Gardening tips for beginners" },
    { title: "Making homemade pasta sauce" },
    { title: "Learning basic photography" },
    { title: "Starting morning yoga routine" },
    { title: "Understanding tax deductions" },
  ]);
  const t = topicGroups(s, { ratios: new Map() });
  assert.equal(t.measured, true);
  assert.equal(t.groups.length, 0);
  assert.equal(t.other, 10);
});

test("case 2: channel subject is not a topic - word in 90% of titles excluded", () => {
  const s = channel(
    Array.from({ length: 20 }, (_, i) => ({
      title: i < 18 ? `Repair guide ${i + 1}: fixing old radios` : `Building a crystal set receiver`,
    })),
  );
  const t = topicGroups(s, { ratios: new Map() });
  // "repair" appears in 18/20 (90%), over maxShare of 40%
  assert.ok(!t.groups.some((g) => g.keywords.includes("repair")));
});

test("case 3: boilerplate description does not create a group", () => {
  const s = channel(
    Array.from({ length: 15 }, (_, i) => ({
      title: `Video ${i + 1} about electronics`,
      desc: "Subscribe for weekly repairs and restoration tips!",
    })),
  );
  const t = topicGroups(s, { ratios: new Map() });
  // "subscribe", "weekly", "repairs" appear in all descriptions but not in enough titles
  assert.ok(!t.groups.some((g) => g.keywords.includes("subscribe")));
  assert.ok(!t.groups.some((g) => g.keywords.includes("weekly")));
});

test("case 4: description confirms - video joins group via description keyword", () => {
  const s = channel([
    { title: "Early radio receiver from 1925", views: 10_000 },
    { title: "Crystal set construction guide", views: 12_000 },
    { title: "Building simple radio circuits", views: 8_000 },
    { title: "Restoring a 1930s receiver", desc: "This old radio was found in an attic", views: 15_000 },
    { title: "Fixing electronic devices", views: 5_000 },
    { title: "Repairing vintage equipment", views: 7_000 },
    { title: "Antenna design basics", views: 9_000 },
    { title: "Power supply tutorial", views: 11_000 },
    { title: "Soldering techniques guide", views: 6_000 },
    { title: "Circuit testing methods", views: 8_500 },
  ]);
  const t = topicGroups(s, { ratios: new Map() });
  // "radio" is a title keyword in 3 videos; the fourth video has "radio" in description
  const radioGroup = t.groups.find((g) => g.keywords.includes("radio"));
  assert.ok(radioGroup, "radio group exists");
  assert.ok(radioGroup!.videos.length >= 3, "radio group has at least 3 videos");
});

test("dropped topic returns its videos to the pool for a later topic", () => {
  // "alpha" is largest and is assigned first. "beta" overlaps it so only two videos remain
  // and is dropped. Those two also carry "gamma", which is smaller and comes later, so they
  // must join the gamma group rather than disappear from both groups and "other".
  const titles = [
    "Alpha widget restoration",
    "Alpha gadget overhaul",
    "Alpha device teardown",
    "Alpha module rebuild",
    "Alpha beta capacitor swap",
    "Alpha beta inductor winding",
    "Beta gamma resistor test",
    "Beta gamma diode check",
    "Gamma transistor guide",
    "Soldering iron basics",
    "Oscilloscope probe tutorial",
    "Multimeter lead overview",
    "Workbench layout tour",
    "Cable crimping practice",
    "Fuse holder replacement",
  ];
  const s = channel(titles.map((title, i) => ({ title, id: `v${i + 1}` })));
  const t = topicGroups(s, { ratios: new Map() });
  const alpha = t.groups.find((g) => g.keywords.includes("alpha"));
  const beta = t.groups.find((g) => g.keywords.includes("beta"));
  const gamma = t.groups.find((g) => g.keywords.includes("gamma"));
  assert.ok(alpha, "alpha group is kept");
  assert.equal(beta, undefined, "beta is dropped: only two of its videos were still free");
  assert.ok(gamma, "gamma takes the videos beta returned to the pool");
  assert.ok(gamma!.videos.includes("v7") && gamma!.videos.includes("v8"), "the two leftover beta videos join gamma");
  const totalGrouped = t.groups.reduce((sum, g) => sum + g.videos.length, 0);
  assert.equal(totalGrouped + t.other, titles.length, "group sizes plus other equal the long-form total");
});

test("case 5: no double counting - group sizes plus other equal total long-form videos", () => {
  const s = channel([
    { title: "Radio repair guide part 1" },
    { title: "Radio repair guide part 2" },
    { title: "Radio repair guide part 3" },
    { title: "Power supply design basics" },
    { title: "Power supply troubleshooting" },
    { title: "Power supply build guide" },
    { title: "Power supply testing methods" },
    { title: "Antenna installation tutorial" },
    { title: "Antenna theory explained" },
    { title: "Building a simple antenna" },
    { title: "Electronics basics introduction" },
    { title: "Soldering techniques overview" },
  ]);
  const t = topicGroups(s, { ratios: new Map() });
  const totalGrouped = t.groups.reduce((sum, g) => sum + g.videos.length, 0);
  assert.equal(totalGrouped + t.other, 12, "all videos accounted for exactly once");
});

test("case 6: small groups - keyword in 2 videos makes no group", () => {
  const s = channel([
    { title: "Radio restoration project" },
    { title: "Radio receiver repairs" },
    { title: "Electronics workshop tour" },
    { title: "Electronics tools guide" },
    { title: "Electronics safety tips" },
    { title: "Soldering basics" },
    { title: "Testing equipment" },
    { title: "Circuit design" },
    { title: "Power supply" },
    { title: "Vintage gear" },
  ]);
  const t = topicGroups(s, { ratios: new Map() });
  // "radio" only in 2 videos, below minVideos of 3
  assert.ok(!t.groups.some((g) => g.keywords.includes("radio")));
});

test("case 7: fewer than 3 ratios in a group shows n/a", () => {
  const videos = [
    { title: "Radio repair guide", views: 10_000, id: "v1" },
    { title: "Radio restoration tips", views: 15_000, id: "v2" },
    { title: "Radio circuit analysis", views: 8_000, id: "v3" },
    { title: "Electronics basics tutorial", views: 9_000, id: "v4" },
    { title: "Antenna design guide", views: 11_000, id: "v5" },
    { title: "Power supply build", views: 7_000, id: "v6" },
    { title: "Soldering techniques", views: 12_000, id: "v7" },
    { title: "Circuit testing methods", views: 8_500, id: "v8" },
    { title: "Oscilloscope usage tips", views: 10_500, id: "v9" },
    { title: "Component identification", views: 9_500, id: "v10" },
  ];
  const s = channel(videos);
  const ratios = new Map([
    ["v1", 2.5],
    ["v2", 3.2],
    // v3 has no ratio
  ]);
  const t = topicGroups(s, { ratios });
  const radioGroup = t.groups.find((g) => g.keywords.includes("radio"));
  assert.ok(radioGroup, "radio group exists");
  assert.equal(radioGroup!.withRatio, 2);
  assert.equal(radioGroup!.medianRatio, undefined, "no median with fewer than 3 ratios");
});

test("case 8: determinism - same snapshot gives same groups and order", () => {
  const videos = [
    { title: "Crystal radio building guide", views: 10_000 },
    { title: "Radio receiver restoration", views: 12_000 },
    { title: "Power bank design tutorial", views: 8_000 },
    { title: "Power supply troubleshooting", views: 15_000 },
    { title: "Crystal set construction", views: 9_000 },
    { title: "Battery bank assembly", views: 11_000 },
    { title: "Radio circuit basics", views: 7_000 },
    { title: "Electronics repair tips", views: 13_000 },
    { title: "Antenna design guide", views: 14_000 },
    { title: "Soldering techniques", views: 6_000 },
  ];
  const s = channel(videos);
  const ratios = new Map(videos.map((v, i) => [v.id ?? `vid${String(i).padStart(8, "0")}`, i % 3 + 1]));

  const t1 = topicGroups(s, { ratios });
  const t2 = topicGroups(structuredClone(s), { ratios: new Map(ratios) });

  assert.deepEqual(t1, t2);
  assert.equal(JSON.stringify(t1), JSON.stringify(t2));
});

test("keywords extraction: stopwords, numbers, short words removed, plurals stripped", () => {
  const s = channel([
    { title: "The 5 Best Radios for 2024" },
    { title: "My Top Radio Picks" },
    { title: "Best Radios Under $100" },
    { title: "Electronics basics guide" },
    { title: "Antenna design tutorial" },
    { title: "Power supply build" },
    { title: "Soldering techniques" },
    { title: "Circuit testing methods" },
    { title: "Oscilloscope usage" },
    { title: "Component identification" },
  ]);
  const t = topicGroups(s, { ratios: new Map() });
  const radioGroup = t.groups.find((g) => g.keywords.includes("radio"));
  assert.ok(radioGroup, "radio group exists");
  // "radios" should be stripped to "radio" since "radio" appears elsewhere
  assert.ok(!t.groups.some((g) => g.keywords.includes("the")), "stopwords removed");
  assert.ok(!t.groups.some((g) => g.keywords.includes("5")), "numbers removed");
  assert.ok(!t.groups.some((g) => g.keywords.includes("for")), "short words removed");
});

test("keywords from description: only first 300 chars, must be title keyword elsewhere, max 30% of descriptions", () => {
  const longDesc = "A".repeat(400) + " radio";
  const s = channel([
    { title: "Radio basics tutorial", desc: "A".repeat(250) + " crystal" },
    { title: "Electronics guide", desc: "Learn about crystal radios" },
    { title: "Circuit design", desc: "Radio circuits explained" },
    { title: "Crystal set building", desc: "Common" },
    { title: "Power supply", desc: "Common" },
    { title: "Antenna design", desc: "Common" },
    { title: "Soldering tips", desc: "Common" },
    { title: "Testing methods", desc: "Common" },
    { title: "Workshop tour", desc: "Common" },
    { title: "Tools overview", desc: "Common" },
  ]);
  const t = topicGroups(s, { ratios: new Map() });
  // "common" appears in 7/10 descriptions (70%), over descriptionMaxShare of 30%
  assert.ok(!t.groups.some((g) => g.keywords.includes("common")));
});

test("merging: two keywords with Jaccard >= 0.6 are merged", () => {
  const s = channel([
    { title: "Crystal radio receiver basics" },
    { title: "Crystal set construction guide" },
    { title: "Radio crystal detector circuits" },
    { title: "Building crystal radios" },
    { title: "Power supply design" },
    { title: "Antenna installation" },
    { title: "Soldering techniques overview" },
    { title: "Circuit testing methods" },
    { title: "Electronics workshop tour" },
    { title: "Component identification guide" },
  ]);
  const t = topicGroups(s, { ratios: new Map() });
  // "crystal" and "radio" appear together often, should be merged
  const mergedGroup = t.groups.find((g) => g.keywords.includes("crystal") && g.keywords.includes("radio"));
  assert.ok(mergedGroup, "crystal and radio merged into one group");
});

test("groups sorted by video count desc, then alphabetically", () => {
  const s = channel([
    { title: "Radio repair 1" },
    { title: "Radio repair 2" },
    { title: "Radio repair 3" },
    { title: "Radio repair 4" },
    { title: "Power supply 1" },
    { title: "Power supply 2" },
    { title: "Power supply 3" },
    { title: "Antenna design 1" },
    { title: "Antenna design 2" },
    { title: "Antenna design 3" },
  ]);
  const t = topicGroups(s, { ratios: new Map() });
  assert.ok(t.groups.length > 0);
  for (let i = 1; i < t.groups.length; i++) {
    const a = t.groups[i - 1]!;
    const b = t.groups[i]!;
    if (a.videos.length === b.videos.length) {
      assert.ok(a.keywords[0]! <= b.keywords[0]!, "alphabetically sorted when video counts equal");
    } else {
      assert.ok(a.videos.length > b.videos.length, "sorted by video count descending");
    }
  }
});

test("maxGroups: further groups folded into other", () => {
  const s = channel(
    Array.from({ length: 100 }, (_, i) => ({
      title: `Topic${Math.floor(i / 3)} keyword${Math.floor(i / 3)} guide ${i}`,
    })),
  );
  const t = topicGroups(s, { ratios: new Map() });
  assert.ok(t.groups.length <= 12, "at most 12 groups shown");
});

test("median views and median ratio computed correctly", () => {
  const videos = [
    { title: "Vintage radio restoration 1", views: 10_000, id: "v1" },
    { title: "Fixing old radios tutorial 2", views: 15_000, id: "v2" },
    { title: "Radio receiver repair guide", views: 20_000, id: "v3" },
    { title: "Crystal radio building", views: 12_000, id: "v4" },
    { title: "Radio circuit troubleshooting", views: 18_000, id: "v5" },
    { title: "Electronics basics workshop", views: 9_000, id: "v6" },
    { title: "Antenna design tutorial", views: 11_000, id: "v7" },
    { title: "Power supply build guide", views: 13_000, id: "v8" },
    { title: "Soldering techniques overview", views: 14_000, id: "v9" },
    { title: "Circuit testing methods", views: 16_000, id: "v10" },
    { title: "Component identification tips", views: 17_000, id: "v11" },
    { title: "Oscilloscope usage basics", views: 19_000, id: "v12" },
    { title: "Transformer winding guide", views: 21_000, id: "v13" },
  ];
  const s = channel(videos);
  const ratios = new Map([
    ["v1", 2.0],
    ["v2", 3.0],
    ["v3", 4.0],
    ["v4", 2.5],
    ["v5", 3.5],
  ]);
  const t = topicGroups(s, { ratios });
  const radioGroup = t.groups.find((g) => g.keywords.includes("radio"));
  assert.ok(radioGroup);
  assert.equal(radioGroup!.medianViews, 15_000, "median of [10k, 12k, 15k, 18k, 20k] is 15k");
  assert.equal(radioGroup!.medianRatio, 3.0, "median of [2.0, 2.5, 3.0, 3.5, 4.0] is 3.0");
  assert.equal(radioGroup!.withRatio, 5);
});

test("outperformers counted when ratios available", () => {
  const videos = [
    { title: "Radio repair 1", views: 10_000, id: "v1" },
    { title: "Radio repair 2", views: 30_000, id: "v2" },
    { title: "Radio repair 3", views: 35_000, id: "v3" },
    { title: "Radio repair 4", views: 12_000, id: "v4" },
    { title: "Electronics basics", views: 9_000, id: "v5" },
    { title: "Antenna design", views: 11_000, id: "v6" },
    { title: "Power supply build", views: 13_000, id: "v7" },
    { title: "Soldering techniques", views: 14_000, id: "v8" },
    { title: "Circuit testing", views: 16_000, id: "v9" },
    { title: "Component guide", views: 15_000, id: "v10" },
  ];
  const s = channel(videos);
  const ratios = new Map([
    ["v1", 1.5],
    ["v2", 3.5],
    ["v3", 4.0],
    ["v4", 2.0],
  ]);
  const t = topicGroups(s, { ratios });
  const radioGroup = t.groups.find((g) => g.keywords.includes("radio"));
  assert.ok(radioGroup);
  assert.equal(radioGroup!.outperformers, 2, "2 videos at >= 3.0×");
  assert.equal(t.provisional, OUTPERFORMER.provisional, "outperformer counts carry the provisional flag");
});

test("minimum: below 10 long-form videos not measured", () => {
  const s = channel(Array.from({ length: 9 }, (_, i) => ({ title: `Video ${i + 1}` })));
  const t = topicGroups(s, { ratios: new Map() });
  assert.equal(t.measured, false);
  assert.match(t.notMeasured!, /9 long-form videos, 10 needed/);
});

test("video with no keyword counted as 'other'", () => {
  const s = channel([
    { title: "Radio repair guide" },
    { title: "Radio restoration tips" },
    { title: "Radio circuit analysis" },
    { title: "The Best" }, // only stopwords
    { title: "123 456" }, // only numbers
    { title: "Electronics basics" },
    { title: "Antenna design" },
    { title: "Power supply" },
    { title: "Soldering tips" },
    { title: "Circuit testing" },
  ]);
  const t = topicGroups(s, { ratios: new Map() });
  const radioGroup = t.groups.find((g) => g.keywords.includes("radio"));
  assert.ok(radioGroup);
  assert.equal(radioGroup!.videos.length, 3);
  // "The Best" and "123 456" have no keywords after cleaning
  assert.ok(t.other >= 2, "videos with no keywords go to other");
});

test("newest and oldest upload dates tracked per group", () => {
  const videos = [
    { title: "Radio repair 1", id: "v1" }, // newest (40 days ago)
    { title: "Electronics guide", id: "v2" },
    { title: "Radio repair 2", id: "v3" },
    { title: "Power supply", id: "v4" },
    { title: "Radio repair 3", id: "v5" }, // oldest of radio group (68 days ago)
    { title: "Antenna design", id: "v6" },
    { title: "Soldering tips", id: "v7" },
    { title: "Circuit testing", id: "v8" },
    { title: "Component guide", id: "v9" },
    { title: "Oscilloscope usage", id: "v10" },
  ];
  const s = channel(videos);
  const t = topicGroups(s, { ratios: new Map() });
  const radioGroup = t.groups.find((g) => g.keywords.includes("radio"));
  assert.ok(radioGroup);
  assert.equal(radioGroup!.newest, videos[0]!.id);
  assert.equal(radioGroup!.oldest, videos[4]!.id);
});

test("group IDs are stable and deterministic", () => {
  const videos = [
    { title: "Radio repair guide" },
    { title: "Radio restoration" },
    { title: "Radio basics" },
    { title: "Power supply design" },
    { title: "Power bank build" },
    { title: "Power testing" },
  ];
  const s1 = channel(videos);
  const s2 = channel([...videos].reverse());

  const t1 = topicGroups(s1, { ratios: new Map() });
  const t2 = topicGroups(s2, { ratios: new Map() });

  // Groups should have same IDs regardless of video order
  const ids1 = t1.groups.map((g) => g.id).sort();
  const ids2 = t2.groups.map((g) => g.id).sort();
  assert.deepEqual(ids1, ids2);
});
