/**
 * Every threshold Unbox uses, in one place. These are Unbox's own choices, not YouTube's,
 * and each one is printed by `explain`. Change one only with calibration numbers (AGENTS.md).
 */

/** Videos this long or shorter are treated as Shorts and left out. YouTube Shorts can be up to 3 minutes. */
export const SHORTS_MAX_SECONDS = 180;

/** Views relative to the channel's usual level (spec: design/specs/2026-12-07-usual-level-ratio.md). */
export const USUAL_LEVEL = {
  /** Most neighbours taken on each side of a video, by upload order. */
  window: 10,
  /** Fewest neighbours on each side for a video to get a ratio. */
  minPerSide: 5,
  /** Fewest eligible videos for the channel to be measured at all. */
  minEligible: 20,
  /** Videos younger than this are still gathering views and are left out. */
  minAgeDays: 28,
  /** No ratio when the usual level is below this many views (no-key views are rounded). */
  minUsualLevel: 100,
} as const;

/** "Outperformer" label (spec: design/specs/2026-12-07-outperformer-label.md). Provisional until calibration (#17). */
export const OUTPERFORMER = { ratio: 3, provisional: true } as const;

/** Top videos vs the rest (spec: design/specs/2026-12-07-top-vs-rest-and-length.md). Shuffles: max(minShuffles, shufflesPerTrait × traits tried). */
export const TOP_VS_REST = { minTop: 3, minRest: 10, minTopWithTrait: 3, minDifferencePoints: 20, minShuffles: 1000, shufflesPerTrait: 40, alpha: 0.05, seed: 20261207, correction: "holm" } as const;

/** Length (same spec, Part 2): periods are quarters when at least 80% of videos are dated, else blocks of 10 by upload order. */
export const LENGTH = { minVideos: 10, datedShareForQuarters: 0.8, blockSize: 10, minPerPeriod: 3 } as const;

/** Title forms and repeated title frames (spec: design/specs/2026-12-07-title-forms.md). */
export const TITLE_FRAMES = { minTitles: 3, minShare: 0.15, keepWordMinTitles: 3, keepWordMaxShare: 0.6, changeLineMinShare: 0.3, titleCaseShare: 0.5 } as const;

/** Topic groups (spec: design/specs/2026-12-07-topic-groups.md). minLongForm is the channel teardown minimum; minRatios is how many ratios a group needs before a median or an outperformer count is shown. */
export const TOPICS = { minVideos: 3, maxShare: 0.4, mergeJaccard: 0.6, descriptionMaxShare: 0.3, descriptionChars: 300, maxGroups: 12, minRatios: 3, minLongForm: 10 } as const;

/** Thumbnail patterns (spec: design/specs/2026-12-07-thumbnail-patterns.md). */
export const THUMBNAILS = { minMeasured: 10, familyMaxDistance: 10, familyMinSize: 3, familyChangeShare: 0.5, textLarge: 0.15, bigShape: 0.35, cacheDays: 7, textEdgeDiff: 50, textEdgeMin: 8 } as const;

/** Inflection point (spec: design/specs/2026-12-07-inflection-point.md). Provisional until calibration (#17). */
export const INFLECTION = { provisional: true, minEligible: 30, minRise: 2, heldFor: 8, before: 10, minBefore: 10, rolling: 5, minLevel: 100, compareWindow: 20, minChangePoints: 20, minChangeVideos: 3, maxChanges: 5, datedShareForCadence: 0.8 } as const;

/** Report key figures. Cadence needs this many dated long-form videos and this share of them dated. */
export const REPORT = { minDatedForCadence: 10, datedShareForCadence: 0.8, maxEvidence: 10 } as const;
