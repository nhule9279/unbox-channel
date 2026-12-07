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
