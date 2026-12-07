import type { ChannelSnapshot, Video } from "./types.ts";

/**
 * A first, minimal channel teardown (PRD R1): what can be counted from public data alone.
 * Pure: snapshot in, numbers out. No network, no model. Later signals (title forms, groups,
 * views relative to the channel's usual level, cadence, inflection point) are added here
 * one spec at a time.
 */

/** Videos this long or shorter are treated as Shorts and left out. YouTube Shorts can be up to 3 minutes. */
export const SHORTS_MAX_SECONDS = 180;

export interface VideoLine {
  id: string;
  title: string;
  views?: number;
  durationSeconds?: number;
  publishedAt?: string;
}

export interface ChannelTeardown {
  channel: { id: string; title: string };
  source: string;
  /** Long-form videos counted. */
  videos: number;
  /** Videos left out, with the reason. */
  excluded: { shorts: number; unknownLength: number };
  /** Earliest exact upload date among the long-form videos, if any has one. */
  firstUpload?: string;
  /** How many of the counted videos have an exact date. */
  dated: number;
  medianDurationSeconds?: number;
  newest: VideoLine[];
  mostViewed: VideoLine[];
  /** Parts that could not be measured, and what the reader could not get, in plain words. */
  limits: string[];
}

const line = (v: Video): VideoLine => ({
  id: v.id,
  title: v.title,
  ...(v.views !== undefined ? { views: v.views } : {}),
  ...(v.durationSeconds !== undefined ? { durationSeconds: v.durationSeconds } : {}),
  ...(v.publishedAt !== undefined ? { publishedAt: v.publishedAt } : {}),
});

export function median(xs: number[]): number | undefined {
  if (xs.length === 0) return undefined;
  const s = [...xs].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 ? s[mid]! : (s[mid - 1]! + s[mid]!) / 2;
}

/**
 * The snapshot lists videos newest first (feed, then upload history). Order is kept as the upload order.
 * A video with no length is counted, and the count of such videos is reported.
 */
export function teardownChannel(snapshot: ChannelSnapshot, opts: { top?: number } = {}): ChannelTeardown {
  const top = opts.top ?? 5;
  const shorts = snapshot.videos.filter((v) => v.durationSeconds !== undefined && v.durationSeconds <= SHORTS_MAX_SECONDS);
  const long = snapshot.videos.filter((v) => !shorts.includes(v));
  const unknownLength = long.filter((v) => v.durationSeconds === undefined).length;
  const dates = long.map((v) => v.publishedAt).filter((d): d is string => !!d && !Number.isNaN(Date.parse(d)));
  const firstUpload = dates.length ? dates.reduce((a, b) => (Date.parse(a) <= Date.parse(b) ? a : b)) : undefined;
  const withViews = long.filter((v) => typeof v.views === "number");
  const mostViewed = [...withViews].sort((a, b) => b.views! - a.views! || a.id.localeCompare(b.id)).slice(0, top);
  const limits: string[] = [];
  if (long.length === 0) limits.push("No long-form videos were found.");
  if (withViews.length < long.length) limits.push(`${long.length - withViews.length} of ${long.length} videos have no public view count.`);
  if (dates.length < long.length) limits.push(`Only ${dates.length} of ${long.length} videos have an exact upload date, so the first upload date is the earliest of those.`);
  const medianDurationSeconds = median(long.map((v) => v.durationSeconds).filter((d): d is number => d !== undefined));
  return {
    channel: { id: snapshot.channel.id, title: snapshot.channel.title },
    source: snapshot.source,
    videos: long.length,
    excluded: { shorts: shorts.length, unknownLength },
    ...(firstUpload ? { firstUpload } : {}),
    dated: dates.length,
    ...(medianDurationSeconds !== undefined ? { medianDurationSeconds } : {}),
    newest: long.slice(0, top).map(line),
    mostViewed: mostViewed.map(line),
    limits: [...limits, ...(snapshot.notes ?? [])],
  };
}

const clock = (s: number) => {
  const r = Math.round(s);
  const h = Math.floor(r / 3600);
  const m = Math.floor((r % 3600) / 60);
  const sec = String(r % 60).padStart(2, "0");
  return h ? `${h}:${String(m).padStart(2, "0")}:${sec}` : `${m}:${sec}`;
};
const count = (n: number | undefined) => (n === undefined ? "n/a" : n.toLocaleString("en-US"));
const row = (v: VideoLine) => `| ${v.title.replace(/\|/g, "\\|")} | ${count(v.views)} | ${v.durationSeconds !== undefined ? clock(v.durationSeconds) : "n/a"} | ${v.publishedAt?.slice(0, 10) ?? "n/a"} |`;

export function renderMarkdown(t: ChannelTeardown): string {
  const out = [
    `# Channel teardown: ${t.channel.title}`,
    "",
    `Source: ${t.source}. Long-form videos counted: ${t.videos} (left out: ${t.excluded.shorts} Shorts).`,
    `${t.dated < t.videos ? "Earliest dated upload" : "First upload"}: ${t.firstUpload?.slice(0, 10) ?? "Not measured"}. Median length: ${t.medianDurationSeconds !== undefined ? clock(t.medianDurationSeconds) : "Not measured"}.`,
    "",
    "## Most viewed",
    "",
    "| Title | Views | Length | Date |",
    "|---|---|---|---|",
    ...t.mostViewed.map(row),
    "",
    "## Newest",
    "",
    "| Title | Views | Length | Date |",
    "|---|---|---|---|",
    ...t.newest.map(row),
  ];
  if (t.limits.length) out.push("", "## Limits", "", ...t.limits.map((n) => `- ${n}`));
  out.push("", "Counts from public data. Unbox estimate · not YouTube data.");
  return out.join("\n") + "\n";
}
