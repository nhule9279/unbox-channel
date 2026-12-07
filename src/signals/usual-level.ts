import { SHORTS_MAX_SECONDS, USUAL_LEVEL } from "../config.ts";
import { median } from "../stats.ts";
import type { ChannelSnapshot } from "../types.ts";

/**
 * Views relative to the channel's usual level (PRD R1, section 7).
 * Spec: design/specs/2026-12-07-usual-level-ratio.md. Pure: snapshot and reference time in, numbers out.
 */

export interface RatioLine {
  id: string;
  title: string;
  views: number;
  usualLevel: number;
  ratio: number;
  /** How many videos the usual level was taken from (the same number on each side). */
  neighbours: number;
  publishedAt?: string;
}

export interface UsualLevel {
  measured: boolean;
  measuredCount: number;
  eligible: number;
  /** Every video in the snapshot is in exactly one of these or in measuredCount. */
  excluded: {
    short: number;
    lengthUnknown: number;
    viewsUnknown: number;
    tooRecentOrAgeUnknown: number;
    channelBelowMinimum: number;
    tooCloseToEdge: number;
    usualLevelUnder100: number;
  };
  /** Why the channel is not measured, when it is not. */
  notMeasured?: string;
  /** Measured videos, by ratio descending, then id. */
  videos: RatioLine[];
}

const DAY_MS = 86_400_000;
const dateOf = (s: string | undefined) => (s === undefined ? undefined : Number.isNaN(Date.parse(s)) ? undefined : Date.parse(s));

const noneExcluded = (): UsualLevel["excluded"] => ({ short: 0, lengthUnknown: 0, viewsUnknown: 0, tooRecentOrAgeUnknown: 0, channelBelowMinimum: 0, tooCloseToEdge: 0, usualLevelUnder100: 0 });

/** The result when the part cannot be computed at all, for example with no reference time. */
export function notMeasuredUsualLevel(reason: string): UsualLevel {
  return { measured: false, measuredCount: 0, eligible: 0, excluded: noneExcluded(), notMeasured: reason, videos: [] };
}

export function usualLevel(snapshot: ChannelSnapshot, now: number, cfg: typeof USUAL_LEVEL = USUAL_LEVEL): UsualLevel {
  const excluded = noneExcluded();
  const oldEnough = now - cfg.minAgeDays * DAY_MS;
  // Newest first. Once a video dated old enough is passed, every older video in upload order is old enough too.
  let olderThanCutoff = false;
  const eligible: (typeof snapshot.videos)[number][] = [];
  for (const v of snapshot.videos) {
    const date = dateOf(v.publishedAt);
    if (date !== undefined && date <= oldEnough) olderThanCutoff = true;
    const ageOk = date !== undefined ? date <= oldEnough : olderThanCutoff;
    if (v.durationSeconds !== undefined && v.durationSeconds <= SHORTS_MAX_SECONDS) excluded.short++;
    else if (v.durationSeconds === undefined) excluded.lengthUnknown++;
    else if (typeof v.views !== "number" || !Number.isFinite(v.views)) excluded.viewsUnknown++;
    else if (!ageOk) excluded.tooRecentOrAgeUnknown++;
    else eligible.push(v);
  }
  const base = { measuredCount: 0, eligible: eligible.length, videos: [] as RatioLine[] };
  if (!snapshot.videos.some((v) => dateOf(v.publishedAt) !== undefined)) {
    excluded.channelBelowMinimum += eligible.length;
    return { ...base, measured: false, excluded, notMeasured: `Not measured: no video has a known date, so videos under ${cfg.minAgeDays} days cannot be told apart. Set YOUTUBE_API_KEY to read exact dates.` };
  }
  if (eligible.length < cfg.minEligible) {
    excluded.channelBelowMinimum += eligible.length;
    return { ...base, measured: false, excluded, notMeasured: `Not measured: ${eligible.length} eligible long-form videos older than ${cfg.minAgeDays} days, ${cfg.minEligible} needed.` };
  }
  const videos: RatioLine[] = [];
  eligible.forEach((v, i) => {
    const k = Math.min(cfg.window, i, eligible.length - 1 - i);
    if (k < cfg.minPerSide) return void excluded.tooCloseToEdge++;
    const around = [...eligible.slice(i - k, i), ...eligible.slice(i + 1, i + 1 + k)].map((n) => n.views!);
    const level = median(around)!;
    if (level < cfg.minUsualLevel) return void excluded.usualLevelUnder100++;
    videos.push({ id: v.id, title: v.title, views: v.views!, usualLevel: level, ratio: v.views! / level, neighbours: around.length, ...(v.publishedAt !== undefined ? { publishedAt: v.publishedAt } : {}) });
  });
  videos.sort((a, b) => b.ratio - a.ratio || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  return { ...base, measured: true, measuredCount: videos.length, excluded, videos };
}
