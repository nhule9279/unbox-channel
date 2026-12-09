# Spec: one command to the breakdown report

- Issue: [#32](https://github.com/udify-hq/unbox-channel/issues/32)
- PRD: [G8](../../docs/PRD.md), [R2](../../docs/PRD.md) item 2 as amended (print the list, then start; `--confirm` restores the pause), [R8 "Run"](../../docs/PRD.md) (one command or one sentence, the machine check, progress, the report opens, `--no-open`), the [Surfaces](../../docs/PRD.md) table (`setup` optional; the default command is the breakdown; `channel` is R1), section 11 (one spaced read, stop at the first refusal, no retry), section 13 (the risk row "Starting without confirmation reads videos the user did not want"), section 14 item 12. The chat-summary format in R8 is issue #41, not this spec.
- Already on main at `f818b6c`, and not redefined here: the R1 teardown (`src/teardown.ts`, `src/channel-run.ts`), the breakdown selection and the transcript and preview-frame walks (`src/signals/breakdown-selection.ts`, `src/breakdown-run.ts`, `src/ingest/transcripts.ts`), keep / change / what not to copy, the HTML report builder (`src/report/build.ts`, `src/report/html.ts`, `src/report/save.ts`), and the read-only MCP tools `teardown_channel` and `explain_signal` (`src/mcp.ts`). No number in those modules changes. `src/explain.ts` is not edited. The version stays `0.2.0`.
- Not this spec: `teardown_video` and `check_differentiation` (issue #15), the `video-teardown` skill, the Claude Code plugin's launch line, the R8 chat summary (#41), a live `--mine` fetch (R9 on main takes a snapshot file), a second channel's breakdown, a new cache kind, a version bump, and any edit under `docs/`.
- Status: waiting for the maintainer. The decisions below are not decided. Each one needs the maintainer's decision. A recommendation is not an approval. This spec is approved only by the maintainer's word in the project chat, on an approval card. A comment on the pull request does not approve it. No code until then.

## What #32 changes, and what main does today

Main does not do G8 yet. This spec is the change. It contradicts the sentences below on purpose, and it does not contradict them quietly.

- A bare `unbox-channel <channel>` prints help and exits 2. There is no default command. `src/cli.ts` takes that branch when the first word is not `channel`, or when `channel` has no input. ROADMAP's comment-themes paragraph says the same: a run with no command prints help and exits 2.
- `breakdown` is a named command and is not the default. Help says so. `test/comment-themes.test.ts` and `test/mine.test.ts` assert that sentence. A channel argument is refused: `A channel argument is not accepted by breakdown. This command reads a snapshot with --from. A live fetch is a later command.`
- `breakdown` does not write the HTML report and does not open a browser. `channel` writes the HTML file, prints `Report: <path>` on stderr, and does not open it. There is no `--no-open`.
- There is no `setup` command. Nothing checks Node, Chrome, YouTube or the API key before a read.
- Transcript progress is `Read transcript N of M`. Preview-frame progress is `Read preview frames N of M`. Neither line estimates requests left.
- The MCP server exposes `teardown_channel` and `explain_signal` only. It does not write the HTML report. `break_down_channel` is not registered. Issue #15 still owns `teardown_video` and `check_differentiation`, and its done-when says each tool returns the same JSON as the CLI. This spec does not do that JSON for `break_down_channel`. Decision 9 says what this issue's tool returns instead.
- `skills/channel-breakdown/SKILL.md` tells the agent not to call `break_down_channel` and says the transcript breakdown is not available. It also says there is no `video` command and no `diff` command. Those two commands exist on main. This spec does not repair that stale pair. `skills/video-teardown/SKILL.md` is not edited. After `break_down_channel` exists, that skill's "not available yet" sentence about it is stale, and correcting it is not this issue.
- The published npm package is `0.2.0` and does not include `mcp`. This spec does not bump the version and does not change the plugin's `npx -y github:udify-hq/unbox-channel mcp` line. The new command behaviour is on `main` only until a later release pull request.

The selection spec's decision 9 said the default stays `channel` until this issue. This is that issue. That file is not edited.

## The command

Known command words, checked before a channel is parsed: `channel`, `breakdown`, `video`, `diff`, `share`, `explain`, `mcp`, `setup`.

A run with no command word and no channel is unchanged: help on stdout, exit 2. That is `unbox-channel` alone, `unbox-channel --help`, and `unbox-channel --json` with no channel and no `--from`.

A run whose first word is not a known command is the breakdown. The channel parser is the one `channel` already uses (`parseChannelRef` in `src/ingest/youtube.ts`): an `@handle`, a channel id, a channel link, or a link to one of its videos. `--from <snapshot.json>` with no command word is the same breakdown, offline. `unbox-channel channel ...` stays R1 only.

How many channels that default run accepts is decision 1. Whether the named `breakdown` command is the same run is decision 10. The recommendation for both is one channel, and one run shared by the default and by `breakdown`.

Under those recommendations the named command accepts a live ref. The refusal sentence above is removed. `breakdown --from <snapshot.json>` stays the offline path tests already use. One `--from` only. A live ref and `--from` together is an English error, exit 2, and nothing is read.

`channel` stays the R1 command it is today, including several channels up to 5, `--top`, `--lang`, `--html`, `--thumbnail-labels`, `--comment-theme-names`, and `--json`. It does not open a browser. `--no-open`, `--drop`, `--add`, `--more` and `--confirm` on `channel` stay errors, as flags that are not its own already are. `--mine` stays a breakdown flag. A live `--mine` stays refused with the sentence main already prints. This spec does not fetch the user's channel.

`--lang` and `--html` are accepted on the breakdown run, because that run writes the same HTML file `channel` writes. The rules stay the ones main has: `en` or `vi`, default `en`, any other value exits 2 and writes no report, and `--html` writes one copy only when the user passes it. `--thumbnail-labels` and `--comment-theme-names` stay on `channel`. The breakdown run does not grow a flag for them.

## Order of one run

The same order for the default command and, under decision 10's recommendation, for `breakdown`.

1. Node is checked before a channel read. Below 22, the run stops. The API key is read and not printed. Chrome is not launched here.
2. The snapshot. `--from` loads the file and does not contact YouTube for the channel. A live ref uses `fetchChannel`, the read `channel` already uses, including the uploads cache (7 days), the thumbnail cache (7 days) and the comment read that function already makes. This spec adds no fetch. A `Refused` before any snapshot exists prints `YouTube stopped answering (<message>). Nothing was retried.` and exits 2. Nothing is retried. A refusal later, during date pages, transcripts or preview frames, stays the stop main already has: say so, do not retry, and finish the report from what was read.
3. The R1 teardown is printed from that snapshot, with the Markdown `channel` prints for one channel (`renderMarkdown` of `teardownChannel`). It is printed before the transcript walk. In `--json` mode it goes to stderr, as the selection list already does. What "within seconds" and "within about a minute" require of this print is decision 2. The recommendation is: print it as soon as the snapshot exists, with no clock and no timeout.
4. The breakdown list and the four transcript sources are printed, and the no-key date pages run, exactly as `breakdown` does them today. The list is on stdout before any transcript read. `--confirm` still restores the pause after that list (section 14 item 12).
5. Without `--confirm`, the Chrome check runs only when a transcript read can reach the Chrome source, as the checks section says. Transcripts are then read with the existing reader, source order and 7-day cache. Progress and the requests-left line are below. Then preview frames, unless that walk stopped on a refusal, with the existing line `Read preview frames N of M`. Then keep, change to stand apart, what not to copy, next video ideas and `--mine`, as the command prints them today. The breakdown JSON is still written under the cache, with no transcript and no image, and its path is still printed.
6. The HTML report is written and, unless `--no-open` or decision 12 says otherwise, opened. What that file contains is decision 7.

`--confirm` prints steps 3 and 4, then the pause sentence main already uses, and exits 0. Whether it writes or opens HTML is decision 11. The recommendation is: it writes nothing and opens nothing. The breakdown is not finished.

`--drop` and `--add` stay the adjustments main already applies, then this same order runs again. A second invocation reuses the caches that already exist. It does not add a cache. The uploads list is reused while it is inside 7 days. A transcript still inside 7 days is not read from YouTube again. A dropped video is not read. An added video is read only when no file and no fresh cache entry serves it. Preview frames follow the frame cache the same way. `--from` plus the flags stays valid, and a test can prove the second run with a stub fetcher that counts calls.

## The checks

`setup` is optional. It runs the checks and then exits. It takes no channel. A channel argument is an English error, exit 2, and nothing is read. The breakdown run does not require `setup` first.

Node is `process.versions.node`. Below 22 the run prints `Node <version> is below 22. Unbox needs Node 22 or later.` and exits 2. The contributor floor of 22.18 is for tests run from source. It is not this check. A breakdown run whose Node is fine prints nothing about Node. `setup` prints `Node <version>.` when it is fine.

Chrome is the installed Chrome the transcript reader already launches (`openBrowser` in `src/ingest/transcripts.ts`: headless, a temporary profile, never the user's profile, never a download). On a breakdown run the check launches it once, then closes it, only when a transcript read on this run can reach that source. That is after the selection is known, and only when at least one selected video is not served by a transcript file on the snapshot and not served by the 7-day transcript cache. `--confirm` exits before transcripts, so it does not launch Chrome. A `--from` run, or a rerun, where every selected transcript is a file or a fresh cache entry does not launch Chrome and does not print the missing-Chrome line. When the check does run and the reason is the reader's existing "Google Chrome was not found on this machine", or the automation library did not load, the run prints one line: `Google Chrome was not found on this machine. The transcript panel will not be read. A public caption track and this machine's cache still are.` The run continues. The extra launch on a run that cannot reach Chrome is not accepted. `setup` has no selection, so it always runs this check. When Chrome is found, `setup` prints `Google Chrome was found.` Tests inject the launch and do not start a browser.

The API key is `YOUTUBE_API_KEY`. An empty value is treated as unset. The check does not print the value and does not send a request to test it. A missing key does not block (G6). A breakdown run prints nothing about the key. `setup` prints `YOUTUBE_API_KEY is not set. The key is optional.` or `YOUTUBE_API_KEY is set. It is not sent to a check request.` A later API refusal stops that read as main already stops it. The run does not start a second path without the key after a refusal.

YouTube reachability on a live breakdown is the first read of step 2, not a separate probe. `--from` does not contact YouTube to prove it is reachable. Whether `setup` contacts YouTube is decision 6. The recommendation is that `setup` does not: it prints `YouTube: not checked here. A run with a channel checks it on the first read.`

How often the checks run, and how a block is asked, are decisions 4 and 5. The recommendations are: every breakdown run checks Node, every `setup` checks the machine, and there is no marker file; a block is a sentence on stderr and exit 2, with no stdin prompt.

## Progress while transcripts are read

The existing line `Read transcript K of M` stays, K from 1, M the size of the selection. On the same stderr line, an estimate is printed. What it counts is decision 3. The recommendation is a count of videos, not of HTTP calls and not of seconds:

`Read transcript K of M. About N transcript reads left.`

N is how many videos in the selection, from this video through the last, are not served by a transcript file on the snapshot and not served by the 7-day transcript cache. A video that is served that way still advances K and does not add to N. N is known before that video is requested. The word "About" stays, because a video in N may still fail or be refused. The line is not a time, not a quota, and not a promise that YouTube will answer. Preview frames do not gain a second estimate. The issue's "while transcripts are read" is this line only.

## The HTML report and the browser

Under decision 7's recommendation, the file is the one `channel` already saves: `buildReport` of this snapshot's teardown, `renderHtml`, `saveReport`. Breakdown keep and change lines are not passed into `buildReport`. `lineText` throws `no Vietnamese line for <id>` for an id it does not know, and the breakdown line ids are not in that list. Putting those lines into this file would throw, or would need new Vietnamese sentences, or would need a new rule that the Vietnamese block may keep English. None of those is in #32's done-when. The approved HTML spec's "R3 Keep lines when a breakdown ran" stays later work. The breakdown text stays on stdout and in the breakdown JSON.

The path is printed on stderr as `Report: <path>`, the sentence `channel` already prints.

The browser opens that file at the end of a finished breakdown run. `--no-open` does not call the opener. The opener is injected. Tests record the path and do not open a window. The saved filename is the one `saveReport` already builds: the channel id with every character outside `[A-Za-z0-9_-]` replaced by `_`, then `-`, then the read date or `undated`, then `.html`. The opener does not use a shell and does not put the path into a command string. It passes the absolute path as one argument: `open` on darwin, `xdg-open` on linux. On win32 it starts `cmd.exe` with the shell off and the argument list `/c`, `start`, an empty title, then that path, so `start` does not take the path as a window title. It is not waited on past launch. If it fails, the run still exits 0, the file stays, and stderr says `Could not open <path> (<message>). The report is saved.`

The MCP tool does not open a browser. It returns the path.

`--json` and the browser are decision 12. The recommendation is that `--json` writes the file and prints the path and does not open. Stdout stays the breakdown JSON this command already prints. This spec does not invent a combined object.

`channel` does not open a browser. `share`'s missing-report sentence may name the default command as well as `channel`, so it does not deny the new run. It does not otherwise change.

## MCP and the skill

Decision 9. The recommendation is the split below.

This issue adds one MCP tool, `break_down_channel`, on the server `unbox-channel mcp` already starts. It runs the breakdown in this spec, including writing the HTML file, and it does not open a browser. Its text result is the three main lines and the report path. What those lines are is decision 8. The recommendation is four lines, copied, not written by the tool or the skill:

1. The `text` of the first Keep line, or `No clear pattern.` when that part prints that sentence.
2. The `text` of the first Change to stand apart line, or `No change line.`
3. The `text` of the first What not to copy line, or `No signature element found.`
4. `Report: <path>`

Each `text` already carries `seen in N of M` when the part has a line. The tool copies it. It does not add a count, drop a count, or add a recurrence word. It does not return the full breakdown JSON. A block or a usage error is the same English sentence as the CLI, with `isError`. `--confirm` has no report path; the tool returns the pause sentence and does not invent a path.

Arguments match the CLI: one `channel` string or one `from` snapshot path, plus `drop`, `add`, `more`, `confirm`, `mine` (a snapshot path) and `noOpen`. The same limits and the same errors. Fictional snapshots only in tests. The tool stays read-only toward other people's data: it writes the local report and the local breakdown JSON, as the CLI does, and it sends nothing anywhere else.

`teardown_channel` and `explain_signal` stay as they are. `teardown_channel` still does not write the HTML report. `teardown_video` and `check_differentiation` are not registered. They stay on #15. #15's "same JSON as the CLI" is not done for `break_down_channel` here. If the maintainer still wants that JSON, it is a later widening of this tool and it stays on #15.

`skills/channel-breakdown/SKILL.md` is the skill this issue edits. A sentence that asks for a breakdown calls `break_down_channel` and returns the tool's four lines unchanged. The agent may write sentences around them. It must not change a number or add one. The skill still calls `teardown_channel` for an R1 question and `explain_signal` for how a number is computed. The edit removes only the sentences that say the transcript breakdown and `break_down_channel` are unavailable. Where one paragraph also says `video` or `diff` do not exist, that pair of sentences stays, split out if needed, even though it is already false on main. The skill does not gain a transcript of its own, a quote, or a direction sentence. `skills/video-teardown/` is not edited.

The R8 chat summary (headline, key figures, next video ideas, several keep lines, a change line, a not-measured line, follow-ups, one format per surface) is issue #41. This tool does not return it.

## Wording

Correlation, never cause. The lines the tool returns are lines the breakdown already prints, including `(provisional)` and `seen in N of M` where that print has them. This spec adds no label and no threshold. The requests-left number is a count of videos not yet served from a file or the cache. It is not labelled "Unbox estimate · not YouTube data". That label stays on figures relative to the usual level. The Chrome, Node, key and YouTube sentences are English, and they do not name a real channel.

## What this must not produce

- A coded deadline for the R1 print, or a printed duration presented as a measurement.
- An estimate of HTTP calls, seconds, views or revenue.
- A retry after `Refused`, a second path that drops the API key after a refusal, a downloaded browser, the user's Chrome profile, a video or audio download, a proxy, or a signed-in session.
- A stdin prompt that an agent would have to answer before the run can continue.
- Breakdown line ids pushed through `lineText` without a Vietnamese sentence, which throws today.
- The skill or the tool writing a count the breakdown result did not already contain.
- `teardown_video`, `check_differentiation`, or a change to the `video-teardown` skill.
- A version bump, or a change to the plugin's launch line.
- A live YouTube fetch in tests, or a real channel in a fixture.
- A Chrome launch on a breakdown run where every selected transcript is a file or a fresh cache entry, or on `--confirm`.
- A shell command string that contains the report path.

## Tests

A new test file. The snapshot is fictional and built in the test, the way breakdown tests already build one. The page fetcher, the transcript reader, the browser opener and the HTML opener are stubs. No test contacts YouTube.

- A handle-shaped argument with no command word runs the breakdown. Help is not printed. Exit is 0 when the stubs return a snapshot and transcripts.
- No argument, and no `--from`, prints help and exits 2.
- `channel --from` the same fixture prints no `## Keep` and does not call the opener.
- The breakdown run prints the R1 Markdown before the stub transcript reader is called, then the selection list, then `Read transcript 1 of M. About N transcript reads left.` A second video served from the cache increases the transcript count and does not increase the stub's network count. N matches the videos not served that way.
- `--confirm` does not call the transcript reader and does not call the Chrome check. Under decision 11's recommendation it does not call the HTML writer or the HTML opener.
- `--no-open` writes the file and does not call the HTML opener. Without it, the opener is called with that path as one argument. A stub that throws still leaves exit 0 and the path on stderr.
- A stubbed Node version below 22 exits 2 before the fetcher is called. When a selected video is not served by a file or the cache, a missing-Chrome stub prints the one line and the transcript reader is still called. When every selected transcript is on the snapshot, the Chrome stub is not called.
- `setup` calls the Chrome check.
- The first fetch returning `Refused` exits 2, and the fetcher is not called again.
- `setup` with no channel exits 0 when Node is fine, prints the key line, and does not call the page fetcher under decision 6's recommendation. `setup` plus a channel exits 2.
- The MCP client, on a fictional snapshot, receives the three lines and `Report: <path>` from `break_down_channel`. The opener is not called. The server's tool list does not include `teardown_video` or `check_differentiation`. `teardown_channel` still returns the channel JSON and no report path.
- Help no longer says the breakdown is not the default. The two tests that assert that sentence are updated to the new sentence.
- `package.json` `version` and `src/version.ts` stay `0.2.0`.

The first live timing check is the maintainer's, on their machine. This spec does not run it. The PRD already says the "about a minute" figure is an estimate to check on that run.

## Decisions

Each item needs the maintainer's decision. The recommendation is not approved.

1. **How many channels the default breakdown takes.** The issue's example is one channel or one pasted link. R8 writes `<channel...>`, and section 14 item 22 sets a limit of 5. On main, `breakdown` takes one snapshot. Cross-channel keep lines ("seen in N of M channels") are not computed for a breakdown.
   - Option A. One channel. A second channel ref exits 2 with an English error, and nothing is read. `channel` still compares up to 5 for R1.
   - Option B. Up to 5. Each channel is broken down on its own, in order, with the one-channel run. This issue does not add a cross-channel keep or change count. After the per-channel reports, one sentence says the side-by-side summary is the `channel` command.
   - Recommendation: A. The issue's done-when is one command for the breakdown that exists. Option B would look like the R8 multi-channel breakdown without the count R8 names.

2. **When the R1 teardown must be on screen.** The issue says "within seconds". R8 says "within about a minute" and that both timings are estimates to check on the first live run. The live read on main is the feed, the uploads list, the sampled video pages and the thumbnails, and it has no clock.
   - Option A. Print the R1 Markdown as soon as the snapshot exists, and before any transcript read. No timeout, no printed duration. The live run checks the estimate. The command does not fail because the read took longer than a few seconds.
   - Option B. Exit with an error if the R1 Markdown is not printed within a fixed number of seconds.
   - Recommendation: A. A deadline would fail honest reads, and neither document gives a number to enforce.

3. **What the requests-left number counts.** The issue and R8 ask for an estimate of requests left while transcripts are read. They do not say how to count a request. The reader tries a file, the cache, a caption track, then Chrome, and it cannot know which of those will run before it tries.
   - Option A. N is the number of selected videos, from the current one through the last, not served by a file on the snapshot or by the 7-day transcript cache. The line is `Read transcript K of M. About N transcript reads left.`
   - Option B. N is a predicted count of HTTP calls (watch page, caption track, storyboard) computed before the source order runs.
   - Recommendation: A. Option B would print a number the code had not measured.

4. **How often the checks run.** "The first run" can mean once per machine, or the start of every run.
   - Option A. Every breakdown run checks Node, and every `setup` checks Node, Chrome and the key. No marker file. On a breakdown run, Chrome is launched only when a transcript read can reach it, as the checks section says. Passed checks are silent on a breakdown run, so a later run prints nothing when nothing blocks.
   - Option B. Once. A file in the cache records a pass. Later breakdown runs skip the checks until the user types `setup`.
   - Recommendation: A. A marker would hide a removed Chrome or a YouTube refusal. The passing checks do not ask the user anything.

5. **How a block is asked.** The issue says the run asks only when something blocks. An agent cannot answer a prompt it cannot see.
   - Option A. A block is one English sentence on stderr and exit 2. No stdin read. A missing Chrome and a missing key do not block, and they follow the lines in the checks section.
   - Option B. When stdin is a terminal and the block can be waived, ask a yes/no question and wait. Node below 22 cannot be waived. A `Refused` cannot be retried.
   - Recommendation: A. G8 includes one sentence in an agent. A prompt would wait there.

6. **Whether `setup` contacts YouTube.** `setup` has no channel. The feed URL the reader uses needs a channel id. A reachability GET would be a new request.
   - Option A. `setup` does not contact YouTube. It prints `YouTube: not checked here. A run with a channel checks it on the first read.` The live run's first read is the check, and a `Refused` there stops the run with no retry.
   - Option B. `setup` sends one GET to `https://www.youtube.com/`, does not retry, and exits 2 if that request is refused or fails.
   - Recommendation: A. The breakdown already has a first read. Option B adds a request the rest of the tool does not use.

7. **What the opened HTML file contains.** The issue says the HTML report opens. The file main can write today is the R1 report. `buildReport` accepts breakdown keep and change lines, and the HTML renderer prints them in both languages. `lineText` throws for an unknown id, and the breakdown ids are unknown there.
   - Option A. Open that R1 file for this snapshot. Do not pass breakdown lines into `buildReport`. No new Vietnamese sentence. The three lines stay on stdout, in the breakdown JSON, and in the MCP text.
   - Option B. Pass keep and change lines into `buildReport`. A line with no Vietnamese sentence keeps its English `text` in the Vietnamese block. The count is copied from `seen` and `of` and shown once, not also inside the phrase.
   - Option C. Pass those lines, and write a Vietnamese sentence for every breakdown line id in this issue.
   - Recommendation: A. The done-when is that the report opens. B and C change the language rules the HTML specs already own, and C adds sentences #32 does not list.

8. **What the three main lines are.** The issue says the MCP tool and the skill return them and the report path. It does not say which lines. The breakdown prints three parts. R8's chat summary is longer and is #41.
   - Option A. The first Keep `text`, the first Change to stand apart `text`, and the first What not to copy `text`, or that part's existing empty sentence (`No clear pattern.`, `No change line.`, `No signature element found.`), then `Report: <path>`.
   - Option B. The full Markdown of those three parts, then the path.
   - Recommendation: A. The issue says three lines. Option B is the whole breakdown, which the user already has on stdout, and it is not the #41 summary either.

9. **Which MCP change belongs to #32.** Issue #15 lists five tools and says each returns the same JSON as the CLI. On main, two of the five exist. The issue #32 done-when asks for a tool and a skill that return the three lines and the path.
   - Option A. #32 adds `break_down_channel` only, returning the three lines and the path as text, and writing the HTML file without opening it. `teardown_video` and `check_differentiation` stay on #15. The full breakdown JSON, if still wanted, stays on #15 as a later widening of this tool. The skill edit is `channel-breakdown` only.
   - Option B. #32 adds no tool. The skill runs the CLI and copies the three lines and the path from its output. All three remaining tools stay on #15, unchanged.
   - Recommendation: A. The done-when names an MCP tool. Option B leaves the server as main has it.

10. **Whether `breakdown` and the default command are one run.** Main has a named `breakdown` that refuses a live ref. The PRD's default is `npx unbox-channel <channel...>`, with no separate verb in the Surfaces CLI cell. Tests and `--from` use the verb.
    - Option A. One run. The default and `breakdown` both fetch when given a live ref, both accept `--from`, and both follow this spec's checks, print order and open behaviour. The live-ref refusal is removed.
    - Option B. Only the unnamed default fetches and opens the report. `breakdown` stays `--from` only, does not check the machine, and does not open a browser.
    - Recommendation: A. Two runs would drift. `--from` stays for tests either way.

11. **`--confirm` and the HTML file.** `--confirm` stops before transcripts. The report opens "at the end".
    - Option A. Exit 0 after the R1 print, the list and the pause sentence. Do not write HTML and do not open a browser.
    - Option B. Write and open the R1 HTML as well, since the teardown is printed, and do not claim it includes the breakdown.
    - Recommendation: A. The file that opens is the report at the end of a finished run. A pause is not that end.

12. **`--json` and the browser.** The issue does not mention `--json`. Scripts and the MCP tool use it. A browser window from `--json` is a side effect a pipe does not ask for.
    - Option A. `--json` writes the HTML file, prints `Report: <path>` on stderr, and does not open the browser. Stdout stays the breakdown JSON. `--no-open` is what a person passes to skip opening on the text run.
    - Option B. `--json` opens the browser unless `--no-open` is also set.
    - Recommendation: A. Opening is the text command's end. `--json` is the machine-readable end, and the path is still printed.
