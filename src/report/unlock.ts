import type { ChannelTeardown } from "../teardown.ts";

/**
 * Every "Not measured" carries a reason code; this registry gives each code its unlock action,
 * or "Nothing for you to do" (spec: design/specs/2026-12-07-html-report.md, section 4).
 */

export const README_API_KEY = "https://github.com/nhule9279/unbox-channel#try-it";

export const UNLOCK = {
  "no-dates": () => `Set YOUTUBE_API_KEY (free) to read exact dates: ${README_API_KEY}`,
  "few-dated": () => `Set YOUTUBE_API_KEY (free) to read exact dates: ${README_API_KEY}`,
  "too-recent": (t?: ChannelTeardown) => `Run again later, when ${t?.usualLevel.excluded.tooRecentOrAgeUnknown ?? "more"} more videos pass 28 days.`,
  "channel-small": () => "Nothing for you to do: the channel has too few videos for this.",
  "few-top": () => "Nothing for you to do: too few videos stand above the usual level to compare.",
  "no-transcript": () => "Give a transcript file: unbox video <id> --transcript file.srt",
  "captions-locked": () => "Install Chrome or Chromium; Unbox reads the transcript panel with it.",
  "could-not-fetch": () => "Try again later; Unbox does not retry after a refusal.",
  "few-thumbnails": () => "Nothing for you to do: too few thumbnails could be read.",
  "needs-agent": () => "Run it from Claude Code or another agent with the Unbox skill.",
  "not-english": () => "Nothing for you to do yet: other languages come later.",
  "no-reference-time": () => "Nothing for you to do from the command line; a library caller passes the time the data was read.",
  calibration: () => "Nothing for you to do: changes after calibration.",
} as const;

export type NotMeasuredCode = keyof typeof UNLOCK;

export function unlock(code: NotMeasuredCode, t?: ChannelTeardown): string {
  return UNLOCK[code](t);
}
