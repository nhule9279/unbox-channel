---
name: channel-breakdown
description: Use when wording a YouTube channel teardown from Unbox, including upload cadence, title forms, topic groups, length, thumbnails, views relative to the channel's usual level, or what the channel's videos have in common. Also use when the user asks for a channel breakdown, keep and change lines, what to learn from a reference channel, one video's teardown, or a draft-title differentiation check.
---

# Channel breakdown

This skill only words a result that code already returned. Never produce a number. Never change a number.

Read [references/wording.md](references/wording.md) and [references/judgment-rubric.md](references/judgment-rubric.md) before you write.

## Tools that exist

Call `teardown_channel` for the channel JSON. It is the same JSON as `unbox-channel channel ... --json`. One channel, or up to 5. Pass `channels` or `from`, not both. It does not write the HTML report.

Call `explain_signal` for how a number is computed. It is the same text as `unbox-channel explain`. Omit the signal to print every signal.

The CLI commands that exist include `unbox-channel channel`, `unbox-channel video`, `unbox-channel diff`, `unbox-channel share`, `unbox-channel explain` and `unbox-channel mcp`. `channel` also writes the HTML report on this machine. `video` prints one video's teardown. `diff` checks draft titles. `share` draws the share card from a saved report.

The published npm package 0.2.0 does not include the `mcp` command. Do not launch that package to start the server. The plugin starts the server from the git source that has the command.

## Breakdown

When someone asks for a breakdown, call `break_down_channel`. Return the tool's summary unchanged. You may write sentences around it. Do not change a number or add one.

## One video

When someone asks for one video's teardown, call `teardown_video`. It is the same JSON as `unbox-channel video ... --json`. Pass `video` (one video id or watch URL) or `transcript` (a `.srt`, `.vtt` or `.txt` path). `from` is one snapshot. `beats` is a JSON file of beats the caller already decided. `confirm` skips the storyboard read. When a transcript fetch would run, `confirm` stops before the read. `--transcript -` is not a `teardown_video` argument, because the MCP server stdin is the protocol. Word only fields in that result.

## Draft titles

When someone asks for a draft-title differentiation check, call `check_differentiation`. It is the same JSON as `unbox-channel diff ... --json`. Pass `title` (one string per draft title). Pass `against` (breakdown JSON paths) when the user names files. With no `against`, the newest breakdown JSON in the cache is the whole set. It does not read YouTube. Word only fields in that result.

## How to word

Copy a count, a ratio or a date only from a number field or a date field in the tool result. Do not add, divide or round. Do not take a count from the length of an array.

When `measured` is false, or a field is absent, repeat the tool's `notMeasured` or `limits` text and write no count for that part.

Correlation, not cause. Mark a judgment line with the word judgment. Keep `(provisional)` and `Unbox estimate · not YouTube data` where the wording reference requires them.

## Example

Fictional titles only. When an entry in `usualLevel.videos` has `outperformer` true, write its `title`, then the word ratio, then the `ratio` field as the tool returned it, then `×, outperformer (provisional). Unbox estimate · not YouTube data.`
