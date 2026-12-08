# Plan: choosing the videos for a channel breakdown

Spec: [design/specs/2026-12-08-channel-breakdown-selection.md](../specs/2026-12-08-channel-breakdown-selection.md) at commit `1510603` (approved in chat on 2026-12-08, all 9 recommendations). Issue: #10.

Each step is test first, then code. No transcript read, no R3 or R4, no `break_down_channel`, no skill change, no change to `sampleVideos`.

1. **Config.** `BREAKDOWN` in `src/config.ts`: 5 and 5, 365 days of 86,400,000 ms. Not a calibrated threshold. Test: the values, in `test/breakdown-selection.test.ts`.
2. **Pure selection.** `selectBreakdown` in `src/signals/breakdown-selection.ts`. Most viewed in the window first; newest skips those ids. Known length over 180 seconds only. Snapshot order for newest. Views, then video id. Tests: the illustration, duplicates, too few, no long-form, seven videos, no dates, a hole, outside the window, no reference time, the 365-day boundary, equal views, a view count of 0.
3. **Flags.** `adjustBreakdown` in the same file. Drops use the list from before this command. Adds are an 11-character id or a watch URL, appended after drops. `--more` walks the rest of the window ranking, then the rest of newest. Tests: drop 4, duplicate add, short and unknown length, missing id, more stopping at the end of the channel, a list past 10.
4. **Print.** `renderBreakdown`. Fixed lines, one further line, rows, transcript sources. No reader. Test: wording, and a recording reader that is not called by the selection, the adjustment or the print.
5. **Explain.** `breakdown-selection` in `src/explain.ts`, quoting the two groups, the duplicate rule, the window, no dates, and that the function does not read.
6. **Command.** `breakdown --from` in `src/cli.ts` and `src/breakdown-run.ts`. Not the default. A channel argument is an English error. No-key date pages are named, then read with `paced`, stopping at the first `Refused`, then the list is printed. Tests: candidates, a recording reader, a refusal, and the CLI on a fictional fixture.
7. **Verify.** `npm run typecheck`, `npm test`, `npm run build`, and `node dist/cli.js breakdown --from examples/channels/outliers-channel.json`.
