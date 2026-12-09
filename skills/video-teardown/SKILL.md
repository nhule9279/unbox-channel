---
name: video-teardown
description: Use when the user asks to tear down one YouTube video, including its hook, structure, pace or visual style, asks what one video from a channel teardown does, or asks for a draft-title differentiation check.
---

# Video teardown

This skill only words a result that code already returned. Never produce a number. Never change a number.

Read [references/wording.md](references/wording.md) and [references/judgment-rubric.md](references/judgment-rubric.md) before you write.

## Video teardown

For one video's teardown, call `teardown_video`. It is the same JSON as `unbox-channel video ... --json`. Word only fields in that result.

Pass `video` (one 11-character video id or a watch URL) or `transcript` (a path to a `.srt`, `.vtt` or `.txt` file). `from` is one channel snapshot JSON file. `beats` is a JSON file of beats the caller already decided. `confirm` skips the storyboard read. When a transcript fetch would run, `confirm` stops before the read. `--transcript -` is not a `teardown_video` argument, because the MCP server stdin is the protocol.

Copy a hook count, a beat, a words-per-minute figure, a timestamp, a quote and a visual-style count only when that field is in the result. When it is absent, write nothing for it. When `notMeasured` names that part, repeat that text and write no count.

Call `explain_signal` when the user asks how a number is computed. It is the same text as `unbox-channel explain`. Do not recompute the number.

`teardown_channel` is the channel JSON, the same JSON as `unbox-channel channel ... --json`. It does not write the HTML report. When the user asks what one video already in that result does, copy `id`, `title`, `views`, `durationSeconds` and `publishedAt` from that video's object. When the same id is in `usualLevel.videos`, also copy `ratio`, `usualLevel` and `outperformer`. Follow the wording reference for `outperformer (provisional)` and `Unbox estimate · not YouTube data`. That object is not a video teardown. The teardown is `teardown_video`.

The CLI commands that exist include `unbox-channel channel`, `unbox-channel video`, `unbox-channel diff`, `unbox-channel share`, `unbox-channel explain` and `unbox-channel mcp`.

0.3.0 includes the `mcp` command. This release leaves the plugin start line as `npx -y github:udify-hq/unbox-channel mcp` and does not pin the npm package.

## Draft titles

For a draft-title differentiation check, call `check_differentiation`. It is the same JSON as `unbox-channel diff ... --json`. Pass `title` (one string per draft title). Pass `against` (breakdown JSON paths) when the user names files. With no `against`, the newest breakdown JSON in the cache is the whole set. It does not read YouTube. Word only fields in that result. When `nearDuplicate.provisional` is true, write `(provisional)` next to the `threshold` the tool returned. When `directionsNotMeasured` is present, repeat that text. Do not write a direction the result does not contain.

## Channel breakdown

`break_down_channel` is on the server. This skill does not call it. A channel breakdown is the `channel-breakdown` skill.

## Example

Fictional titles only. For a `teardown_video` result, write its `title` and then only the number fields that result actually has, each copied as returned. When a channel video object's `outperformer` is true, add `outperformer (provisional). Unbox estimate · not YouTube data.`
