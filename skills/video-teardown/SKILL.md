---
name: video-teardown
description: Use when the user asks to tear down one YouTube video, including its hook, structure, pace or visual style, or asks what one video from a channel teardown does.
---

# Video teardown

This skill only words a result that code already returned. Never produce a number. Never change a number.

Read [references/wording.md](references/wording.md) and [references/judgment-rubric.md](references/judgment-rubric.md) before you write.

## What you can word today

The video teardown is not available yet. Word only a video that already appears in a `teardown_channel` result.

Copy `id`, `title`, `views`, `durationSeconds` and `publishedAt` from that video's object. When the same id is in `usualLevel.videos`, also copy `ratio`, `usualLevel` and `outperformer`. Follow the wording reference for `outperformer (provisional)` and `Unbox estimate · not YouTube data`.

Call `explain_signal` with signal `usual-level` when the user asks how a ratio is computed. It is the same text as `unbox-channel explain usual-level`. Do not recompute the ratio.

`teardown_channel` is the channel JSON, the same JSON as `unbox-channel channel ... --json`. It does not write the HTML report. The CLI commands that exist are `unbox-channel channel`, `unbox-channel share`, `unbox-channel explain` and `unbox-channel mcp`.

The published npm package 0.2.0 does not include the `mcp` command. Do not launch that package to start the server.

## Not available yet

Do not call `break_down_channel`, `teardown_video` or `check_differentiation`: they are not available yet. There is no `unbox-channel video` command and no `unbox-channel diff` command.

Do not write a hook, a beat, a words-per-minute figure, a timestamp, a quote or a visual-style count. Those fields are not in the tool result.

## Example

Fictional titles only. For a video object in the tool result, write its `title` and then only the number fields that object actually has, each copied as returned. When `outperformer` is true, add `outperformer (provisional). Unbox estimate · not YouTube data.`
