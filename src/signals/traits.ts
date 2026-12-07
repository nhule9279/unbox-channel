import type { Video } from "../types.ts";

/**
 * A yes/no question asked of every video, for the top-vs-rest comparison
 * (spec: design/specs/2026-12-07-top-vs-rest-and-length.md). Signal modules export their traits in this shape.
 * `has` returns undefined when the answer is unknown for that video (no thumbnail, no length): the video is
 * then left out of that trait's counts only. `judgment` marks traits built from agent labels.
 */
export interface Trait {
  id: string;
  /** Fixed words for the report, for example "Title contains a number". */
  label: string;
  /** Fixed words that complete "N of the M videos furthest above this channel's usual level ...", for example "have a number in the title". */
  phrase: string;
  has: (video: Video) => boolean | undefined;
  judgment?: boolean;
}
