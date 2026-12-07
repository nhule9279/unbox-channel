import { OUTPERFORMER, SHORTS_MAX_SECONDS, USUAL_LEVEL as U } from "./config.ts";

/** How each number is computed, in plain words, with its thresholds. Printed by `explain` (issue #14). */
export const EXPLAIN: Record<string, string> = {
  "usual-level": [
    "Views relative to the channel's usual level. Unbox estimate · not YouTube data.",
    `Eligible videos: long-form (over ${SHORTS_MAX_SECONDS} seconds), with a public view count, and at least ${U.minAgeDays} days old. In no-key mode an undated video counts as old enough when a newer video in upload order is dated at least ${U.minAgeDays} days ago.`,
    `Usual level of a video: the median views of the same number of eligible videos uploaded just before and just after it, by upload order, up to ${U.window} on each side. A video needs at least ${U.minPerSide} on each side, so the ${U.minPerSide} newest and ${U.minPerSide} oldest eligible videos get no ratio.`,
    `Ratio: views divided by the usual level. No ratio when the usual level is under ${U.minUsualLevel} views. The channel is measured only with at least ${U.minEligible} eligible videos.`,
    `Videos are sorted by ratio. Videos with a ratio of ${OUTPERFORMER.ratio.toFixed(1)}× or more, as printed, are labelled 'outperformer (provisional)'. The threshold is Unbox's own, not YouTube's, and stays provisional until calibration (#17) supports it.`,
  ].join("\n"),
};
