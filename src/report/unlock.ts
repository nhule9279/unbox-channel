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

/** The same codes, in Vietnamese. The URL, the command and YOUTUBE_API_KEY stay as in English. */
export const UNLOCK_VI = {
  "no-dates": () => `Đặt YOUTUBE_API_KEY (miễn phí) để đọc ngày chính xác: ${README_API_KEY}`,
  "few-dated": () => `Đặt YOUTUBE_API_KEY (miễn phí) để đọc ngày chính xác: ${README_API_KEY}`,
  "too-recent": (t?: ChannelTeardown) => `Chạy lại sau, khi thêm ${t?.usualLevel.excluded.tooRecentOrAgeUnknown ?? "more"} video đủ 28 ngày.`,
  "channel-small": () => "Không có việc gì bạn cần làm: kênh không đủ video cho phần này.",
  "few-top": () => "Không có việc gì bạn cần làm: chưa đủ video đứng trên mức thường ngày để so.",
  "no-transcript": () => "Đưa một file transcript: unbox video <id> --transcript file.srt",
  "captions-locked": () => "Cài Chrome hoặc Chromium; Unbox đọc bảng transcript bằng trình duyệt đó.",
  "could-not-fetch": () => "Thử lại sau; Unbox không thử lại sau khi bị từ chối.",
  "few-thumbnails": () => "Không có việc gì bạn cần làm: không đọc được đủ thumbnail.",
  "needs-agent": () => "Chạy từ Claude Code hoặc một agent khác có skill của Unbox.",
  "not-english": () => "Chưa có việc gì bạn cần làm: đo các ngôn ngữ khác của tiêu đề sẽ có sau.",
  "no-reference-time": () => "Không có việc gì bạn làm từ dòng lệnh; bên gọi thư viện truyền thời điểm dữ liệu được đọc.",
  calibration: () => "Không có việc gì bạn cần làm: phần này đổi sau khi hiệu chỉnh.",
} as const;

export function unlockVi(code: NotMeasuredCode, t?: ChannelTeardown): string {
  return UNLOCK_VI[code](t);
}
