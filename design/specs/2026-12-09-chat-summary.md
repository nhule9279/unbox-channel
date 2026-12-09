# Spec: chat summary inside agents

- Issue: [#41](https://github.com/udify-hq/unbox-channel/issues/41)
- PRD: [R8](../../docs/PRD.md) (the fixed chat summary under "In an agent chat", the report rules, the share card, the proposed surface table) and [G8](../../docs/PRD.md) (one sentence with a channel produces the report). Also principles 1, 2, 3, 4 and 8, section 11 (nothing is uploaded; a refusal stops the read), section 13 (a shared report must not become a verdict on the reference channel), section 14 items 13, 18 and 24. The next-video-ideas empty sentence is R7 and section 9. This spec does not change it.
- Already on main at `fc08140`, and not redefined here: the default command is the breakdown, and that run writes the HTML report and opens it (`--no-open` skips the open; `--json` writes the file, prints `Report: <path>` on stderr, and does not open). `channel` writes an HTML file and does not open a browser. `break_down_channel` writes the HTML file and does not open a browser. It returns four lines: the first Keep line, the first Change line, and the first What not to copy line, or that part's empty sentence (`No clear pattern.`, `No change line.`, `No signature element found.`), then `Report: <path>`. It does not return the breakdown JSON. `teardown_channel` returns the channel JSON and does not write the HTML file. `explain_signal` returns the `explain` text. `teardown_video` and `check_differentiation` are not on the server (issue #15). The skill `channel-breakdown` calls `break_down_channel` and returns those four lines unchanged. Progress while transcripts are read is `Read transcript K of M. About N transcript reads left.` Preview frames use `Read preview frames N of M`. The headline, the key figures the report already builds, Keep and Change in the HTML file, Do this next, Not measured, and the share card (`share`, name hidden unless `--show-name`, no performance numbers) are the approved HTML report. Next video ideas are on `breakdown`, after What not to copy. Below the minimum the text starts with `No idea with enough evidence`. Today the HTML report and the chat summary do not show that section, the `--mine` column, or viewer comment themes. This spec adds the ideas to the chat summary only. The `--mine` column and viewer comment themes stay out of it. The version is `0.2.0`.
- Not this spec: `teardown_video` and `check_differentiation` (issue #15), the `video-teardown` skill, the Claude Code plugin's launch line, a browser extension, a live `--mine` fetch, a second channel on the breakdown, a new threshold, a new headline template, an edit to README.md, ROADMAP.md, or anything under `docs/`, and a version bump. Language is decision 15.
- Status: waiting for the maintainer. The decisions below are not decided. Each one needs the maintainer's decision. A recommendation is not an approval. This spec is approved only by the maintainer's word in the project chat, on an approval card. A comment on the pull request does not approve it. No code until then.

The body describes the recommendations. If the maintainer picks another option, that option replaces the matching paragraph. Nothing in the body is approved by this file.

## What main does today

`fc08140` is docs PR #120, on top of #119. A person runs `unbox-channel @somechannel`, or `breakdown` with one channel or one `--from`. The HTML report opens when the run finishes. `channel` does not open a browser. `setup` checks the machine and does not contact YouTube.

Inside an agent, `break_down_channel` is the breakdown tool. Its whole reply is the four lines above. The tool discards stderr, so the agent does not see the progress lines. The skill tells the agent to return those four lines unchanged and to write sentences around them without changing or adding a number.

There is no `--format chat`. No command prints the fixed chat summary. The summary's contents (headline, key figures, next video ideas, several Keep lines, What not to copy, one Change line, the report path, the share card, one Not measured line, follow-ups) are not assembled anywhere.

The README hero is the HTML sample, `.github/assets/report.png`, captioned "Sample of the HTML report, on a fictional channel." The chat image is already in the README under "Use it from your agent": `.github/assets/chat-summary.png`, captioned "Mock of the planned chat summary, on a fictional channel. Not real output yet." Merged PR #48 added that mock. Later caption fixes left the HTML sample as the hero and kept the chat image as a labelled mock. The mock the issue asked for is already in the README. This spec does not replace the hero and does not edit README.md.

The issue links a mock on a fictional channel. This spec follows the PRD list and issue #41. It does not add a requirement from that mock.

## What #41 adds

A fixed **chat summary**, produced by code from the run that already happened. The agent does not write it. The agent may write sentences around it, including the direction sentence for a next video idea. The agent never changes a number and never adds one.

The summary serves R8's "In an agent chat" and G8's one sentence in an agent: the tool reply is the summary, with the path to the HTML report. The CLI open behaviour from #119 stays. The MCP tool still does not open a browser.

The summary adds no measurement. Every number is copied from the breakdown result, the report `buildReport` already returns, or the next-video-ideas result the command already computes. The same inputs give the same text.

The approved HTML spec says a later `renderChat` only lays out, so the HTML report, the Markdown, the chat summary, and the share card say the same thing. The chat list in the PRD, amended after that spec, is not the HTML first screen: it has next video ideas, What not to copy, and one Change line, and the HTML first screen has up to three Change lines and no What not to copy column. This spec follows that chat list. It does not redraw the HTML page as the summary, and it does not put the chat-only parts into the HTML file.

## Contents, in this order

The order is the PRD's list. The summary has these parts and no others. It has no timeline, no `--mine` column, no viewer comment themes, no video teardown, and no title check. Those stay where main already puts them.

1. **Header and headline.** Under decision 16's recommendation, the first line is the one-channel header the HTML report already shows. The next line is the headline `buildReport` already chose (`headline.text`). This spec does not add template H1 or H4, and it does not change which template wins. When `headline.estimate` is set, the next line is `Unbox estimate · not YouTube data`. A `(provisional)` mark is printed only where that headline already has it.
2. **Key figures.** Up to 4, the figures `buildReport` already returns, in that array's order. A measured figure prints its existing big text and small text. A not-measured figure prints its existing not-measured text. A figure with `estimate` set also prints `Unbox estimate · not YouTube data`. Decision 8 is whether this issue also adds the transcripts-read figure the PRD names and the report does not yet build.
3. **Next video ideas.** Up to 3, from the result the breakdown already computed. Under decision 7's recommendation, each idea prints the `lines` it already has, then the evidence line the section already prints (`Evidence:` with the public title and the video id), then the direction line the command already prints. That direction line stays `Direction: an agent writes this sentence. This command does not.` when no sentence was supplied. This command still has no flag for a direction sentence, and the summary does not write one. When there is no idea, the summary prints the result's `empty` text unchanged. That text starts with `No idea with enough evidence`. The words of that sentence stay as they are. The summary does not print the per-idea Stand apart list. Those lines are the Change line and the What not to copy lines below.
4. **Keep.** Up to 3 lines. Under decision 5's recommendation, they are the first 3 Keep lines in the order `buildBreakdown` already returns, each the line's existing `text` (it already has `seen in N of M` and, on a shown keep line, `recurrence high (provisional)`, `recurrence medium (provisional)`, or `recurrence low (provisional)`). When that part has no line, the summary prints `No clear pattern.`
5. **What not to copy.** Up to 3 lines. Under decisions 5 and 6, they are the first 3 What not to copy lines in that same order. Each line is the `text` the breakdown already returns, plus the policy clause the breakdown Markdown already appends (`Policy:` and the evidence level already stored). No recurrence word is added. When that part has no line, the summary prints `No signature element found.` The series-names sentence, the trend sentence, and the signature-label sentence are not lines of this part. They stay in the breakdown Markdown and are not copied here to fill the three.
6. **Change.** One line. Under decisions 5 and 6, it is the first Change line in that same order, `text` plus the policy clause the Markdown already appends. No recurrence word is added. When that part has no line, the summary prints `No change line.` The HTML column can still show up to 3 Change lines. The chat summary shows one, because that is what R8's chat list says.
7. **Report and share card.** `Report: <path>` for the HTML file this run already writes. Under decision 11's recommendation, this run also writes the share-card PNG with the defaults `share` already uses when the user passes no `--angle` and no `--show-name`, and the summary prints `Card: <path>`. The card is the card `buildCard` already builds. Its rules do not change: the reference channel's name stays hidden, the card has no views, ratios, outperformer labels, or other numbers about that channel's performance, no ranking, no YouTube frame or thumbnail, and the footer stays `Counts from public data · patterns, not causes · not a rating of any channel`. The summary text may contain a ratio, because the key figures are part of the summary. The card text and the card image may not.
8. **Not measured.** One line. Under decision 9's recommendation, it is the first entry in the report's `notMeasured` list, assembled as the HTML spec already states: `{part}: {reason}. {unlock}`. The fields are copied. The calibration entry that the report always appends is used only when it is that first entry. The other Not measured lines stay in the HTML file.
9. **Follow-ups.** Unbox commands, as in Do this next. Under decision 10's recommendation, the priority is the one the HTML report already uses, and the chat summary takes the first 4 that apply, or fewer when fewer apply. It does not invent a command to reach 3. The command strings that this summary prints use the `unbox-channel` bin and a subcommand that accepts them on main. The HTML column's strings and its cap of 3 are not edited.

The pure function takes the report, the breakdown, the next-video-ideas result, and the two paths. It returns the text. It does not read the network, the clock, or a model. It does not recompute a median, a ratio, a recurrence cut, or an N of M. Writing the PNG and the HTML file stays in the command, which already writes the HTML file.

## Surfaces

R8 marks this table as proposed, to be checked in the R8 spec. Decision 12 checks the summary column. Decision 13 checks the progress column. Decision 14 checks where the files go.

| Surface | While running, under the recommendations | Summary, under the recommendations | Report and card |
| --- | --- | --- | --- |
| Terminal agents (Claude Code, Codex CLI) | The progress lines main already prints, appended, with no duration | `--format chat` prints one summary on stdout. The selection list still prints before any transcript read, on stderr, as `--json` already places it | The HTML file still opens, unless `--no-open` or the opener fails. The PNG is in the cache. Both paths are in the summary |
| Chat apps through MCP (Claude desktop, claude.ai) | Decision 13: the same progress lines as notifications, not a new count | `break_down_channel` returns the summary as Markdown. Decision 12: no MCP App widget in this issue. The PNG is an image block beside the text, when the tool result can carry an image | The tool does not open a browser. The summary has both paths |
| Editor agents (Cursor, Codex in an IDE) | The same tool status, then the summary | The same Markdown | Decision 14: the HTML, the report JSON, and the PNG stay in the cache. They are not written into the project unless the user passed `--html` or `share --out`, which already exist |

One screen means these capped parts and no other section. This spec does not add a line budget or a pixel height.

## CLI

`--format chat` is the flag the PRD names. Under decisions 2 and 3, only the default breakdown and the named `breakdown` command accept it, and the only accepted value is `chat`. Any other value, and `--format chat` together with `--json`, exits 2 with an English error before a channel is read, and writes nothing.

Without the flag, stdout stays as main has it.

With the flag, stdout is the summary, printed when the run has finished and the HTML file exists. The R1 Markdown, the selection list, the four transcript sources, and the progress lines go to stderr. The list is still printed before the transcript read. `--no-open` still writes the file and does not open it. A refusal still stops the read and does not retry. The summary is not printed on a non-zero exit.

Under decision 4, `--confirm` is unchanged: the list, the pause sentence, exit 0, no HTML file, no summary, no card.

`channel`, `video`, `diff`, `share`, `explain`, `setup`, and `mcp` reject `--format chat` with an English error, exit 2, and do not start their run.

## MCP and the skill

Under decision 1's recommendation, `break_down_channel` returns the summary instead of the four lines. It still writes the HTML file, still does not open a browser, and still does not return the breakdown JSON. A block or a usage error is the same English sentence as the CLI, with `isError`. `--confirm` returns the pause sentence and no path.

`teardown_channel` and `explain_signal` stay as they are. `teardown_video` and `check_differentiation` stay unregistered, on issue #15. This issue does not add a tool.

`skills/channel-breakdown/SKILL.md` is the skill this issue edits. A sentence that asks for a breakdown calls `break_down_channel` and returns the tool's summary unchanged. The agent may write sentences around it. It must not change a number or add one. The sentences that say `video` and `diff` do not exist stay, even though those commands exist on main. `skills/video-teardown/` is not edited. The plugin's launch line is not edited.

## Wording

Correlation, never cause. A count in the summary is the count on the source line. A usual-level figure carries `Unbox estimate · not YouTube data` when the report already marks that figure. A keep level keeps its `(provisional)`. The summary does not predict views or revenue. It does not use the banned words in CONTRIBUTING rule 3. It does not rank channels. A public title identifies a video. The summary adds no quote. A quote that a source line already has stays inside the cap of principle 8; this issue does not attach one. Breakdown quotes stay empty until a caller attaches one.

The share card follows the card rules above. The summary text is the report's summary, so it may name the channel (decision 16) and it may show a key figure. Pasting the summary is the user's choice, as exporting the HTML file already is. The card is the image that hides the name and the performance numbers.

## What this must not produce

- A number that is not already on the breakdown, the report, or the next-video-ideas result.
- A rewritten `No idea with enough evidence`, or a direction sentence the command did not already have.
- A second Change line, a fourth idea, a fourth Keep line, or a fourth What not to copy line.
- A recurrence level on a Change line or a What not to copy line, under decision 6's recommendation. Option B of that decision would be a change to how a level is applied, and the implementation would then update `src/explain.ts`. The recommendation does not.
- A share card that contains the channel name, a view count, a ratio, `outperformer`, `usual level`, a ranking, a quote, or an image not drawn by Unbox.
- The timeline, the `--mine` column, or viewer comment themes inside the summary.
- `teardown_video`, `check_differentiation`, a new MCP tool, or an edit to `skills/video-teardown/`.
- A live `--mine` fetch, a browser open from the MCP tool, a retry after a refusal, or a video or audio download.
- A file in the user's project, under decision 14's recommendation.
- A duration printed as a measurement, under decision 13's recommendation.
- A version bump, a README edit, or an edit under `docs/`.
- A real channel in a fixture, or a live YouTube fetch in a test.

## Files

Implementation, in a later pull request, not this one:

- `src/report/` — the pure function that assembles the summary. `buildReport`, `headline`, and `buildCard` stay the source of the lines. Under the recommendations, `buildReport`'s command flags and `REPORT.maxLines` are not changed.
- `src/breakdown-run.ts` — `--format chat` on the breakdown run, stderr for the list and the progress, the card PNG beside the report JSON, the summary on stdout at the end.
- `src/cli.ts` — the flag, the rejection on the other commands, the `--json` conflict.
- `src/mcp.ts` — `break_down_channel` returns the summary. The tool list does not grow.
- `skills/channel-breakdown/SKILL.md` — return the summary unchanged.
- Tests on fictional fixtures.

`src/explain.ts` and `src/config.ts` are not edited under the recommendations. No signal's computation changes. The version stays `0.2.0`.

## Tests

A later pull request, on fictional fixtures built in the test. No live YouTube fetch. No real channel.

- The summary contains the headline text, at most 4 figures, at most 3 ideas, at most 3 Keep lines, at most 3 What not to copy lines, one Change line or `No change line.`, `Report:`, and, under decision 11's recommendation, `Card:`. Follow-ups are at most 4, and each command is one of the commands decision 10 names.
- Quiet fixture: Keep is `No clear pattern.`, Change is `No change line.`, What not to copy is `No signature element found.`, and the ideas text starts with `No idea with enough evidence`. No recurrence word appears on an absent line.
- A count in the summary equals the count on the source line. The function is not given a model or a network caller.
- The card text for that run matches the check the report tests already use: no `×`, no `views`, no `outperformer`, no `usual level`, no `top videos`, and no `above`, and no channel title. The summary's key figures may contain the ratio and `Unbox estimate · not YouTube data`. The PNG path is not a YouTube host, and the card builder is the existing one.
- `--format chat` on `channel` exits 2 and does not read. `--format chat --json` exits 2 and does not read. `--format markdown` exits 2 and does not read.
- `--confirm --format chat` prints the pause sentence, does not print the summary, and writes no HTML file.
- The MCP tool list is `break_down_channel`, `explain_signal`, and `teardown_channel`. The breakdown tool's text is the summary and does not open a browser. `teardown_channel` still returns JSON and no `Report:` line.
- `package.json` `version` and `src/version.ts` stay `0.2.0`.

## Decisions

Each item needs the maintainer's decision. The recommendation is not approved.

1. **Which tool returns the summary.** The PRD says the MCP tools return the chat summary. On main, `break_down_channel` returns four lines, and `teardown_channel` returns channel JSON and does not write the HTML file. Issue #15 still owns `teardown_video` and `check_differentiation`.
   - Option A. `break_down_channel` returns the summary instead of the four lines. It still writes the HTML file and still does not open a browser. The skill returns that summary unchanged. `teardown_channel` stays JSON. No new tool. `teardown_video` and `check_differentiation` stay on #15.
   - Option B. `break_down_channel` keeps the four lines and appends the summary after them.
   - Option C. A new tool returns the summary. `break_down_channel` keeps the four lines.
   - Recommendation: A. The tool that writes the report is the one an agent already calls for a breakdown. The four lines were the reply from #32, which left this summary to #41. Option C adds a tool the surfaces table does not name.

2. **Where `--format chat` works, and where the list goes.** The PRD says the CLI prints the summary with `--format chat`. It does not say which command, or whether the selection list stays on stdout. The list has to be printed before any transcript read.
   - Option A. The default breakdown and the named `breakdown` command only. Stdout is the summary at the end. The R1 Markdown, the list, the transcript sources, and the progress lines go to stderr. The list is still before the read. The other commands reject the flag.
   - Option B. The same commands, but the list stays on stdout and the summary is appended after the breakdown Markdown.
   - Option C. `channel` accepts the flag too, and its summary has only the R1 parts that command computes.
   - Recommendation: A. The contents R8 lists are breakdown outputs. Stderr for the list is what `--json` already does, and stdout stays one summary.

3. **Other format values, and `--json`.** The PRD names `--format chat` and does not name a second value. `--json` is the breakdown JSON on stdout.
   - Option A. The only accepted value is `chat`. Anything else exits 2 before a read. `--format chat` with `--json` exits 2 before a read. Neither flag writes a file in that case.
   - Option B. `--format markdown` is an alias of today's stdout. `--json` wins when both are set, and the summary is not printed.
   - Recommendation: A. One value is what the PRD names. A conflict should fail before a read.

4. **`--confirm`.** The pause is before transcripts. The summary is the finished run. On main, `--confirm` writes no HTML file.
   - Option A. `--confirm` does not print the summary and does not write the card. The list and the pause sentence stay as they are.
   - Option B. `--confirm --format chat` prints a summary from the R1 teardown only and says the breakdown was not read.
   - Recommendation: A. A pause is not the end of the run. A partial summary would show figures and hide that Keep was not read.

5. **Which lines, when a part has more than the cap.** The chat list says up to 3 Keep, up to 3 What not to copy, and 1 Change. It does not say which ones. The breakdown has an order. The HTML column sorts and can show 3 Change lines.
   - Option A. The first lines in the order `buildBreakdown` already returns: 3, 3, and 1. Empty parts use the empty sentences main already prints.
   - Option B. Keep is sorted by recurrence, then by count, as the HTML spec says for that column. Change is the line with the strongest evidence level. What not to copy is the three largest N.
   - Recommendation: A. The summary copies lines. It does not sort them again. "First" is the rule `break_down_channel` already uses for one line of each part.

6. **What "its level" means.** The chat list puts a level on each Keep line and each What not to copy line. The Change line is a separate bullet and is not given that clause. On main, recurrence is on Keep lines only. Change and What not to copy carry a policy section and an evidence level, in the Markdown, not a recurrence level. The approved breakdown spec left a recurrence level on those two parts to this R8 spec.
   - Option A. Keep keeps the recurrence already in its `text`, including `(provisional)`. What not to copy and the one Change line keep the policy clause the Markdown already appends, including the evidence level already stored. No recurrence word is added. `src/explain.ts` stays unchanged.
   - Option B. The same recurrence cuts and the provisional mark go on Change and What not to copy as well. The implementation updates `src/explain.ts`, because that changes which lines carry a level.
   - Recommendation: A. The evidence level is the level those lines already have. Option B applies a label the breakdown spec kept off those lines.

7. **How much of a next video idea is in the summary.** R7 says the agent writes the direction sentence and code prints the evidence. The command prints `Direction: an agent writes this sentence. This command does not.` Below the minimum, the text starts with `No idea with enough evidence`. The section also prints a Stand apart list under each idea, which repeats Change and What not to copy.
   - Option A. Each idea prints its existing `lines`, the existing `Evidence:` line, and the existing direction line. When there is no idea, the summary prints the existing `empty` text, unchanged, so the sentence `No idea with enough evidence` stays as it is. The Stand apart list is not repeated.
   - Option B. The whole `## Next video ideas` section, as the command already prints it, including Stand apart.
   - Option C. Only the evidence titles and ids. The direction line is left out, and the agent writes it around the summary.
   - Recommendation: A. The evidence stays with the idea, the direction line stays the command's sentence, and the empty sentence is not rewritten. Stand apart is already the Change and What not to copy parts.

8. **The fourth key figure, and the inflection lead.** The PRD's first screen names four figures: cadence, usual level, highest ratio, transcripts read. The report on main builds the first three, and a not-measured pair when the usual level is not measured. It does not build a transcripts-read figure. Section 14 item 18 says an inflection leads the R8 summary. The headline template H2 is that lead when one is found. The chat list names the headline and the key figures. It does not name the before/after lines.
   - Option A. Print the figures the report already returns, at most 4. Do not add a transcripts-read figure. The headline is the inflection lead when H2 already won. Do not copy before/after lines into the summary.
   - Option B. Add the transcripts-read figure to `buildReport`, so the HTML file and the summary both show it, and also copy the inflection before/after lines the teardown already prints when one is found.
   - Recommendation: A. The missing figure is a gap in the HTML report's own spec. This issue does not open it. H2 already leads when an inflection is found.

9. **Which Not measured line.** The chat list says one. The report's list has one entry per missing part, and it always appends the calibration entry. The HTML file keeps the whole list.
   - Option A. The first entry in that list. The line is `{part}: {reason}. {unlock}`, from those fields. When the list is empty, the slot is absent and the summary invents no sentence.
   - Option B. The first entry whose unlock is not "Nothing for you to do". The calibration entry is used only when every earlier entry says that.
   - Option C. Every Not measured line, which is the HTML section, not one line.
   - Recommendation: A. "First" needs no second rule. The rest stay in the HTML file, which the summary points to.

10. **Follow-ups.** The chat list says 3–4, and they are Unbox commands, as in Do this next. The HTML priority is an unlock the user can do, then a draft-title check, then a video teardown, then add channels, then the user's own channel. On main the breakdown run does not turn those command flags on, so the HTML column is only the unlock when one matches. A bare second channel is rejected, because the breakdown takes one channel. A live `--mine` is refused. The bin name is `unbox-channel`. The strings in `buildReport` start with `unbox`.
    - Option A. The chat summary uses that priority and takes the first 4 that apply, or fewer when fewer apply. It does not add a command to reach 3. The strings are `unbox-channel diff --title "..."`, `unbox-channel video <id>` for the highest-ratio video the report already has, `unbox-channel channel @… @…` for more channels, and `unbox-channel breakdown --mine <snapshot.json>` for the user's channel. The unlock text is copied from the registry and is not rewritten. `<snapshot.json>` and `"..."` stay literal. The HTML column is not edited. This issue does not fetch `--mine`.
    - Option B. The same selection, and the breakdown run turns the flags on, so the HTML column shows the first 3 of the same commands. The HTML strings change from `unbox` to `unbox-channel`, and the mine string becomes the snapshot form.
    - Option C. Copy `report.next` as the breakdown run leaves it today. Often that is one unlock, or nothing.
    - Recommendation: A. The follow-ups have to be commands this breakdown can point at without a second channel and without a live `--mine`. Changing the HTML column is a separate edit to a file #119 just set.

11. **The share card file.** The chat list asks for a path or link to the card. The surface table says the PNG is saved and, in a chat app, shown as an image. `share` already draws it when the user runs that command. Nothing is uploaded either way.
    - Option A. The finished breakdown run writes the PNG beside the report JSON, with no angle and with the name hidden, and prints `Card: <path>`. The MCP result also carries the PNG as an image. The user can still run `share --angle` or `share --show-name` afterwards.
    - Option B. The summary does not write a PNG. It prints the command `unbox-channel share`. There is no card path until the user runs it.
    - Recommendation: A. The list asks for a path to the card, and the card rules are the defaults `share` already uses. The file stays on the machine.

12. **An interactive card.** The surface table says chat apps get an interactive card where MCP Apps is supported, and Markdown otherwise. It does not say this issue builds the widget.
    - Option A. Markdown is the summary on every surface. This issue does not add an MCP App widget. The PNG image is the share card, not a widget.
    - Option B. This issue also returns an MCP App resource whose text is the same summary and whose numbers are the same numbers.
    - Recommendation: A. Markdown is the form every named surface can show. A widget that a host may not render must not be the only reply.

13. **Progress.** The surface table says terminal progress is updated in place, with time so far, and that a chat app shows a tool status line with counts. On main the lines are appended, they have no duration, and `break_down_channel` discards stderr. The requests-left number is a count of videos, from #32.
    - Option A. Keep the two lines main already prints. Do not rewrite them in place. Do not add a duration. `break_down_channel` sends those same lines as progress notifications and still returns the summary only at the end. The summary does not contain the progress lines.
    - Option B. The terminal rewrites one line in place and appends the seconds so far. The MCP notification carries that same duration.
    - Recommendation: A. A duration would be a new number, and the PRD calls the timings estimates for a live run. The counts already exist. In-place updates break a captured log.

14. **Where the files are saved.** The approved HTML spec puts the report in the cache unless the user passes `--html`. The surface table says editor agents save the HTML, the JSON, and the PNG in the project.
    - Option A. The cache paths stay. The summary prints them. Nothing is written into the project unless the user passed `--html` or `share --out`.
    - Option B. The run also writes those three files into the current directory.
    - Recommendation: A. The cache decision is already approved. A file in the project is easy to commit. The surface row was the one this spec was asked to check.

15. **Language.** The HTML file holds English and Vietnamese. The PRD says Markdown, JSON, the share card, and `explain` stay English. It does not name the chat summary in that sentence.
    - Option A. The summary is English only, including when `--lang vi` is what the HTML file checks. The Vietnamese block stays in the HTML file.
    - Option B. The summary is written in both languages, in the same reply.
    - Recommendation: A. The summary is text in the chat, like Markdown. This issue does not translate it.

16. **The channel name in the summary text.** The HTML header names the channel. The share card hides that name unless the user asks to show it. The chat list does not say whether the summary text names the channel. Issue #41 asks for a summary as useful and as shareable as the HTML report.
    - Option A. The summary starts with the header the HTML report already shows, so the name is there. The card still hides the name.
    - Option B. The summary does not name the channel. It starts at the headline. The name stays in the HTML file and off the card.
    - Recommendation: A. The report header is the line that says which channel this is. The card remains the image that hides the name and the performance numbers.
