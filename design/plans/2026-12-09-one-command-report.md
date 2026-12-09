# Plan: one command to the breakdown report

Spec: `design/specs/2026-12-09-one-command-report.md` at commit `3cc9add` on PR #118. That file is not on this branch. Approved in the project chat at that commit. Decisions: 1 A, 2 A, 3 A, 4 A, 5 A, 6 A, 7 B, 8 A, 9 A, 10 A, 11 A, 12 A. Issue: #32.

Decision 7 B overrides the spec section "The HTML report and the browser", which describes option A. Keep and change lines go into `buildReport`. A line with no Vietnamese sentence keeps its English phrase in the Vietnamese block. The count is `[seen, of]` and is not also inside the phrase. No new Vietnamese sentence per breakdown line id. When those lines are in the file, the footer does not say the transcript breakdown is missing.

The opener passes the saved path as one argument. On win32 the argument list is `cmd.exe`, `/c`, `start`, an empty title, then the path, with the shell off.

Each step is test first, on a fictional snapshot built in the test. No live YouTube fetch. No README, ROADMAP, PRD, or version edit. `src/explain.ts` is not edited.

1. **Checks and the opener.** Node below 22, the Chrome sentence, the key sentence (the value is never printed), the YouTube sentence for `setup`, and the opener argument list. Test: `test/one-command.test.ts`.
2. **One breakdown run.** The default command and `breakdown` share it. One channel. R1 Markdown, then the list, then `Read transcript K of M. About N transcript reads left.` `--confirm` writes no HTML and opens nothing. `--no-open` writes and does not open. `--json` writes, prints the path on stderr, and does not open. A throwing opener still exits 0. A second channel, a `Refused` on the first fetch, and `setup` with a channel read nothing.
3. **HTML lines.** Pass keep and change into `buildReport`. Strip `, seen in N of M` from the phrase. Unknown ids keep that English phrase in the Vietnamese block. Drop the transcript-breakdown footer item when those lines are in the file.
4. **MCP and the skill.** `break_down_channel` returns the three lines and `Report: <path>`, writes the HTML file, and does not open a browser. `teardown_video` and `check_differentiation` stay unregistered. `skills/channel-breakdown/SKILL.md` calls `break_down_channel` and keeps the stale `video` / `diff` sentences. `skills/video-teardown/` is not edited.
5. **Help sentences.** The two tests that require "not the default command" match the new sentence. The live-ref refusal is removed, and that test no longer fetches.
6. **Verify.** `npm run typecheck`, `npm test`, `npm run build`, and `node dist/cli.js channel --from examples/channels/outliers-channel.json`.
