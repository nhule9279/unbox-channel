import { LENGTH as L, OUTPERFORMER, SHORTS_MAX_SECONDS, TOP_VS_REST as T, USUAL_LEVEL as U } from "./config.ts";

/** How each number is computed, in plain words, with its thresholds. Printed by `explain` (issue #14). */
export const EXPLAIN: Record<string, string> = {
  "usual-level": [
    "Views relative to the channel's usual level. Unbox estimate · not YouTube data.",
    `Eligible videos: long-form (over ${SHORTS_MAX_SECONDS} seconds), with a public view count, and at least ${U.minAgeDays} days old. In no-key mode an undated video counts as old enough when a newer video in upload order is dated at least ${U.minAgeDays} days ago.`,
    `Usual level of a video: the median views of the same number of eligible videos uploaded just before and just after it, by upload order, up to ${U.window} on each side. A video needs at least ${U.minPerSide} on each side, so the ${U.minPerSide} newest and ${U.minPerSide} oldest eligible videos get no ratio.`,
    `Ratio: views divided by the usual level. No ratio when the usual level is under ${U.minUsualLevel} views. The channel is measured only with at least ${U.minEligible} eligible videos.`,
    `Videos are sorted by ratio. Videos with a ratio of ${OUTPERFORMER.ratio.toFixed(1)}× or more, as printed, are labelled '${OUTPERFORMER.provisional ? "outperformer (provisional)" : "outperformer"}'. The threshold is Unbox's own, not YouTube's${OUTPERFORMER.provisional ? ", and stays provisional until calibration (#17) supports it" : ""}.`,
  ].join("\n"),
  "top-vs-rest": [
    "Top videos vs the rest. Unbox estimate · not YouTube data. Correlation, not cause.",
    `Top videos: measured videos labelled 'outperformer (provisional)' (ratio ${OUTPERFORMER.ratio.toFixed(1)}× or more as printed). The rest: the other measured videos. Videos with no ratio are in neither group. At least ${T.minTop} top videos and ${T.minRest} others are needed.`,
    `A trait is 'more common among top videos (provisional)' when at least ${T.minTopWithTrait} top videos have it, its share among top videos is at least ${T.minDifferencePoints} points higher than among the others, and it passes a permutation test: the labels are shuffled ${T.minShuffles} times (or ${T.shufflesPerTrait} times the number of traits tried, whichever is more) with a fixed seed, and Holm's correction at ${T.alpha} is applied across all traits tried.`,
    "The report prints how many traits were tried. A trait answered the same for every video is not tried.",
  ].join("\n"),
  length: [
    "Length of long-form videos: shortest, 25th percentile, median, 75th percentile, longest.",
    `Per period: calendar quarters when at least ${L.datedShareForQuarters * 100}% of videos have an exact date, otherwise blocks of ${L.blockSize} videos by upload order. A period with fewer than ${L.minPerPeriod} videos shows n/a. Periods and top vs rest need at least ${L.minVideos} videos with a known length.`,
    "Traits for the top-vs-rest comparison: longer than the channel's median length; shorter than its 25th percentile.",
  ].join("\n"),
};
