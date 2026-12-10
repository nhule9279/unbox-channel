# Spec: chat summary inside agents

- Issue: [#41](https://github.com/udify-hq/unbox-channel/issues/41). No comments on the issue. The issue is labelled `needs-spec`.
- PRD: [R8](../../docs/PRD.md) under "In an agent chat", the first-screen key figures, the share-card rules, and the surface table, plus the 0.3.0 paragraph that follows that table. Also [G8](../../docs/PRD.md), principles 1–4 and 8, section 11, section 13, and section 14 items 13, 18 and 24. The empty-ideas sentence is R7. This spec does not change it.
- Already on `main` at `ac13e6d`: the fixed English chat summary in `src/report/chat.ts`, `--format chat`, and `break_down_channel` returning that summary, writing the HTML file and the share-card PNG, and not opening a browser. [design/specs/2026-12-10-one-command-report.md](2026-12-10-one-command-report.md) keeps that return. This spec does not replace it.
- Not on `main`: `design/specs/2026-12-09-chat-summary.md`. That file is commit `ca09a957` on pull request #121. #121 was closed unmerged on 2026-12-10. Its sixteen options are not decisions of this spec.
- Not this spec: comment ingestion and comment themes (#39), `src/ingest/enrich.ts`, `test/breakdown.test.ts`, the `watch` command (#30), a new signal, a new threshold, a version bump, npm settings, a live YouTube run, and any edit under `docs/`.
- Status: waiting for the maintainer. Approval is in the maintainer's chat with the Grok bot, naming the exact head commit SHA of the pull request that adds this file. No code in that pull request.

## What already ships

`renderChatSummary` copies lines the report, the breakdown and the next-video-ideas result already have. It does not recompute a median, a ratio, a recurrence cut or an N of M. The same inputs give the same text. Breakdown quotes stay an empty list. The summary does not attach one.

Checked against the list in #41 and the PRD chat list, on `main` at `ac13e6d`:

| #41 and the PRD chat list | On main |
| --- | --- |
| Headline | The report's `headline.text`. When `headline.estimate` is set, the next line is `Unbox estimate · not YouTube data`. A `(provisional)` mark is printed only where that headline already has it. The first line is the one-channel header, so the text names the channel. The share card still hides the name. |
| Up to 4 key figures | The summary prints at most 4 figures, in the order `buildReport` returns. That list is cadence, usual level and highest ratio, or the not-measured stand-in for usual level and highest ratio. A figure with `estimate` set also prints `Unbox estimate · not YouTube data`. |
| Up to 3 next video ideas, with evidence | Each idea prints its existing lines, then `Evidence:` with the public title and the video id when the idea has evidence, then the direction line the command already prints. With no idea, the summary prints the result's `empty` text. That text starts with `No idea with enough evidence`. |
| Keep and What not to copy, with "seen in N of M" | Up to 3 Keep lines and up to 3 What not to copy lines, each the breakdown line's existing `text`. That text already contains `seen in N of M`. An empty Keep part prints `No clear pattern.` An empty What not to copy part prints `No signature element found.` |
| 1 Change line | The first Change line, or `No change line.` |
| Report path and share-card path | `Report: <path>` and `Card: <path>`. A finished chat run writes the PNG beside the report JSON, with no angle and the name hidden. The card has no views, ratios, outperformer label or other performance number, and no YouTube frame. `break_down_channel` also returns the PNG as an image. |
| 1 Not measured line | The first entry in the report's list, as `{part}: {reason}. {unlock}`. When the list is empty, the slot is absent. |
| 3–4 follow-ups | Up to 4, in the HTML priority: a fixable unlock copied from the report, then `unbox-channel diff --title "..."`, then `unbox-channel video <id>` for the report's highest-ratio video, then `unbox-channel channel @… @…` when the report is one channel, then `unbox-channel breakdown --mine <snapshot.json>` when this run did not already compare a snapshot. Fewer when fewer apply. The summary does not invent a command. |
| The agent does not change or add a number | `skills/channel-breakdown/SKILL.md` tells the agent to return the tool's summary unchanged and not to change a number or add one. |
| Progress while the run goes on | `Read transcript K of M. About N transcript reads left.` and `Read preview frames N of M`. No duration. The summary does not contain those lines. `break_down_channel` sends them as progress notifications. |
| The report's wording rules | Correlation stays in the copied lines. `Unbox estimate · not YouTube data` stays on the figures that already carry it. `(provisional)` stays where a Keep line or a headline already has it. The share-card rules above stay. |
| English | The summary stays English when `--lang vi` is set. The Vietnamese block stays in the HTML file. |

`--format chat` prints this text on stdout. The channel teardown, the selection list, the transcript sources and the two progress lines go to stderr. Any other `--format` value, and `--format chat` with `--json`, exits 2 before a read. Other commands reject the flag. `--confirm` prints no summary and writes no card. `teardown_channel` stays JSON. The summary does not include the `--mine` column or viewer comment themes.

The tests for this text are `test/chat-summary.test.ts`, plus the `break_down_channel` cases in `test/one-command.test.ts` and `test/mcp.test.ts`.

## What #41 still asks for

These are the places the issue and the current summary do not match. This spec does not pick a side. The 0.3.0 paragraph is quoted so the maintainer can see what `main` already records.

1. **README hero.** #41 asks for a hero image of the chat summary, drawn from the fictional channel and marked as a mock. The image exists: `.github/assets/chat-summary.png`, captioned "Mock of the chat summary, on a fictional channel." It sits under "Use it from your agent". The hero, the first image in README.md, is `.github/assets/report.png`, captioned "Sample of the HTML report, on a fictional channel." The PRD does not name the hero.
2. **The fourth key figure.** The PRD first screen names four figures: cadence, usual level, highest ratio, transcripts read. `buildReport` does not build a transcripts-read figure, so the summary cannot copy one. The chat list says "up to 4 key figures" and does not name transcripts read in that bullet.
3. **"Its level" on What not to copy.** The chat list says each Keep line and each What not to copy line has "seen in N of M" and its level. On main, a Keep line keeps the recurrence already in its text, including `(provisional)`. A What not to copy line and the one Change line append the policy clause the breakdown Markdown already appends (`Policy:` and the evidence level already stored). No recurrence word is added to those two parts. `src/explain.ts` is unchanged.
4. **Fewer than 3 follow-ups.** The issue and the PRD say 3–4 follow-ups. The summary prints at most 4 and can print fewer, because it does not add a command that does not apply.
5. **The surface table and the 0.3.0 paragraph.** The table in the PRD, introduced as the format proposed before the chat-summary check, says: terminal agents get one screen of text, and progress is updated in place with time so far; chat apps get an interactive card where MCP Apps is supported, and otherwise Markdown with the share card as an image; editor agents get Markdown, and the HTML, JSON and PNG are saved in the project. The next paragraph says, for 0.3.0: Markdown is the summary on every surface; no MCP App widget was added; progress stays the two lines, with no duration; the HTML file, the report JSON and the PNG stay in the cache unless the user passed `--html`. That is what `main` does. The summary is not clipped to one screen. The progress lines are appended, not rewritten in place.

## Open questions

1. **README hero.** Does #41 still require the first image in README.md to be the existing chat mock, still marked as a mock, or does the mock stay under "Use it from your agent"?
2. **Transcripts read.** Does this issue add a transcripts-read key figure to `buildReport`, so the HTML file and the summary both show it, or does the summary keep printing only the figures the report already returns?
3. **The level on What not to copy and on the Change line.** Does "its level" stay the policy evidence level those lines already store, or does a recurrence level move onto them? A recurrence level there changes which lines carry a level, and `src/explain.ts` would be updated in the same pull request.
4. **Follow-ups below 3.** When fewer than 3 of the commands apply, does the summary stay short, or does it add commands until it has 3?
5. **Surfaces.** Does 0.3.0 stay as written (Markdown on every surface, no MCP App widget, progress lines with no duration, files in the cache unless `--html`), or does a later change follow the surface table (one screen, in-place progress with time so far, an MCP App card, files saved in the project)?

## Files

No file under `src/` changes in the pull request that adds this spec. A later change touches a file only when an open question is answered as a change, and only where a test then fails.

| File | Role |
| --- | --- |
| `src/report/chat.ts` | The summary. Report code. Two issues must not edit it at once |
| `src/report/build.ts` | Key figures, including a transcripts-read figure if question 2 says to add one. Report code |
| `src/report/card.ts` | The share card. This spec does not change its rules |
| `src/explain.ts` | Only if question 3 puts a recurrence level on Change or What not to copy |
| `src/config.ts` | Not edited. No new threshold |
| `README.md` | The hero, if question 1 says the mock moves |
| `skills/channel-breakdown/SKILL.md` | Already returns the summary unchanged |
| `test/chat-summary.test.ts` | The tests in the plan |

`src/ingest/enrich.ts`, comment-theme code and `test/breakdown.test.ts` belong to #39. This issue does not edit them. `src/signals/` and `src/teardown.ts` are not edited: the summary copies their lines.

## Tests

The plan is [design/plans/2026-12-10-agent-chat-summary.md](../plans/2026-12-10-agent-chat-summary.md). Each later step is a test on a fictional fixture, written before any code change. No test contacts YouTube.
