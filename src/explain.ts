import { OUTPERFORMER, SHORTS_MAX_SECONDS, TOPICS as T, USUAL_LEVEL as U } from "./config.ts";

/** How each number is computed, in plain words, with its thresholds. Printed by `explain` (issue #14). */
export const EXPLAIN: Record<string, string> = {
  "usual-level": [
    "Views relative to the channel's usual level. Unbox estimate · not YouTube data.",
    `Eligible videos: long-form (over ${SHORTS_MAX_SECONDS} seconds), with a public view count, and at least ${U.minAgeDays} days old. In no-key mode an undated video counts as old enough when a newer video in upload order is dated at least ${U.minAgeDays} days ago.`,
    `Usual level of a video: the median views of the same number of eligible videos uploaded just before and just after it, by upload order, up to ${U.window} on each side. A video needs at least ${U.minPerSide} on each side, so the ${U.minPerSide} newest and ${U.minPerSide} oldest eligible videos get no ratio.`,
    `Ratio: views divided by the usual level. No ratio when the usual level is under ${U.minUsualLevel} views. The channel is measured only with at least ${U.minEligible} eligible videos.`,
    `Videos are sorted by ratio. Videos with a ratio of ${OUTPERFORMER.ratio.toFixed(1)}× or more, as printed, are labelled 'outperformer (provisional)'. The threshold is Unbox's own, not YouTube's, and stays provisional until calibration (#17) supports it.`,
  ].join("\n"),

  "topic-groups": [
    "Topic groups by shared title keywords. Reports say 'group', never 'cluster'.",
    `Title keywords: words lowercased, stopwords removed, numbers removed, words of 2 letters or fewer removed. Plurals (-s/-es) stripped when the singular also appears in the channel's titles.`,
    `Description keywords: from first ${T.descriptionChars} characters of description, cleaned the same way, kept only when the word is also a title keyword somewhere in the channel and appears in fewer than ${T.descriptionMaxShare} (${(T.descriptionMaxShare * 100).toFixed(0)}%) of descriptions.`,
    `Candidate topics: keyword in at least ${T.minVideos} videos and at most ${T.maxShare} (${(T.maxShare * 100).toFixed(0)}%) of the channel's videos.`,
    `Merging: two candidates are merged when their video sets overlap with Jaccard >= ${T.mergeJaccard}. Merging repeats until no pair passes, comparing candidates by video count descending, then alphabetically.`,
    `Groups: each video belongs to at most one group. Topics sorted by video count descending, then first keyword alphabetically. Each topic takes videos not yet assigned. Topics left with fewer than ${T.minVideos} videos are dropped. At most ${T.maxGroups} groups shown; further groups folded into 'other'.`,
    `Per group: video count, median views, median ratio (when at least 3 videos have ratios), outperformers (when at least 3 videos have ratios), newest and oldest upload.`,
    `Minimum: 10 long-form videos needed to measure.`,
  ].join("\n"),
};
