import { OUTPERFORMER, SHORTS_MAX_SECONDS, USUAL_LEVEL as U, TITLE_FRAMES as TF } from "./config.ts";

/** How each number is computed, in plain words, with its thresholds. Printed by `explain` (issue #14). */
export const EXPLAIN: Record<string, string> = {
  "usual-level": [
    "Views relative to the channel's usual level. Unbox estimate · not YouTube data.",
    `Eligible videos: long-form (over ${SHORTS_MAX_SECONDS} seconds), with a public view count, and at least ${U.minAgeDays} days old. In no-key mode an undated video counts as old enough when a newer video in upload order is dated at least ${U.minAgeDays} days ago.`,
    `Usual level of a video: the median views of the same number of eligible videos uploaded just before and just after it, by upload order, up to ${U.window} on each side. A video needs at least ${U.minPerSide} on each side, so the ${U.minPerSide} newest and ${U.minPerSide} oldest eligible videos get no ratio.`,
    `Ratio: views divided by the usual level. No ratio when the usual level is under ${U.minUsualLevel} views. The channel is measured only with at least ${U.minEligible} eligible videos.`,
    `Videos are sorted by ratio. Videos with a ratio of ${OUTPERFORMER.ratio.toFixed(1)}× or more, as printed, are labelled 'outperformer (provisional)'. The threshold is Unbox's own, not YouTube's, and stays provisional until calibration (#17) supports it.`,
  ].join("\n"),
  "title-forms": [
    "Title traits and repeated title frames.",
    `Measured on long-form titles (videos over ${SHORTS_MAX_SECONDS} seconds or of unknown duration). Title traits: word count (short: 6 or fewer, long: 11+), number, question, "you/your", capitalized word (not a known acronym), brackets, colon or dash separator.`,
    `Repeated title frames: the main part of a title (before the first separator) is masked by replacing topic words with slots ([number], [name], [-ing word], [...]) while keeping function words and words the channel reuses. A frame is a masked pattern shared by at least ${TF.minTitles} titles and at least ${(TF.minShare * 100).toFixed(0)}% of the channel's long-form titles. It must have at least 3 tokens and at least one kept content word or one slot.`,
    `Reused words: words that appear in at least ${TF.keepWordMinTitles} titles but in at most ${(TF.keepWordMaxShare * 100).toFixed(0)}% of them. Proper nouns (capitalized mid-title in at least 2 titles) become [name]; -ing words (5+ letters, not function words) become [-ing word]; numbers become [number].`,
    `Language detection: English when at least 15% of a title's words are function words. On non-English channels, only word count, number, brackets and separators are measured; frames still work.`,
  ].join("\n"),
};
