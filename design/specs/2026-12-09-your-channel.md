# Spec: your channel next to the reference (`--mine`)

- Issue: #35
- PRD: [R9](../../docs/PRD.md); section 9 (your channel: 5 long-form videos); the R3 row that assigns channel name and handle to `--mine`; principles 1, 2, 3, 4, 5 and 6. R9 also names cadence, length, title traits and frames, and, when the user's transcripts are read, openings, beat order and late turn.
- Already on main, and not redefined here: `channel` as the command a channel teardown runs under, and `breakdown` as a separate command that is not the default (`src/cli.ts`). The selection (`selectBreakdown`). Keep, change and what not to copy (`buildBreakdown`), including recurrence on keep lines only. Title traits and frames (`titleForms`, `TITLE_FRAMES`). Length distribution, shortest through longest, with the 25th percentile, the median and the 75th percentile (`lengthPart`, `quantile` in `src/stats.ts`). Upload cadence (`cadencePart`): the median gap is of the unrounded gaps, rounded only for display, and the HTML figure is a different list. The video teardown's late-turn sentence, `Not measured: late turn. No share is defined.` Next video ideas, printed after What not to copy. The duplicate-channel sentence `The same channel was given more than once (<id>). Give each channel once.`
- Not this spec: making `breakdown` the default command, a live fetch of either channel, several reference snapshots in one `breakdown` run, viewer comment themes (R10), thumbnail families, emotional premise, reading-out, and visual keep or change lines as rows of this column, the HTML report, the chat summary, Vietnamese wording, `skills/channel-breakdown/`, `break_down_channel`, an edit to next video ideas, and any edit to `README.md`, `ROADMAP.md`, `docs/PRD.md` or Notion.
- Status: waiting for the maintainer. The items under Decisions are proposals. This file does not approve them. The maintainer approves this spec in the project chat, the project-chat route the maintainer uses for this pipeline. A comment on the pull request does not approve it. No code until then.

## Conflict with the current CLI

The PRD surfaces row says the default command is `npx unbox-channel <channel...>`, that this default is the breakdown (R2, R3, R8), and that `--mine <channel>` belongs to that default. On main at `963803ce`, that is not the command that runs. `unbox-channel channel` is the channel teardown. `unbox-channel breakdown --from <snapshot.json>` is a separate command, and its help says it is not the default. A bare `unbox-channel <channel>` prints help and exits 2.

This spec does not change which command is the default. It does not make a bare channel argument run `breakdown`. Decision 1 puts `--mine` on `breakdown`, because Keep and Change are printed there. The PRD sentence that the default command takes `--mine` stays unmet until the later issue that makes `breakdown` the default.

A second mismatch sits on the same flag. The PRD writes `--mine <channel>`, and a channel elsewhere is a handle, an id, a link, or a snapshot. `breakdown` does not fetch. Decision 2 takes a snapshot file and refuses a live reference.

## Which command

`breakdown` takes `--mine`. `channel`, `video`, `diff`, `share`, `explain` and `mcp` do not. On those commands the flag is rejected before any read: `--mine belongs to the breakdown command.` The command exits 2.

One `--mine`. A second one exits 2: `breakdown takes one --mine.` A missing value exits 2: `--mine needs a snapshot JSON file.`

The reference stays the one snapshot `--from` already requires. This section does not add a second reference column. The PRD's plural "reference channels" is the place of the user's column, beside the reference this command already prints. Several references in one breakdown are a later issue.

## The pure function

`compareMine(reference, mine, breakdown, input)`.

`reference` and `mine` are channel snapshots. `breakdown` is the breakdown result this command already built for the reference, including visual lines the command merged. `input` is the optional per-video record for the user's channel: transcript segments or a status, and the labels the caller already decided (`beatOrder` on a video id). The same snapshots, breakdown and input give the same JSON.

No network, no clock, no model, no cache. The function does not call `topVsRest`. It does not read a ratio, an outperformer label, or a view count. It does not fetch a transcript, a thumbnail, a preview frame, or a video page.

Reference time, where a row needs one, is the snapshot's `fetchedAt` when `Date.parse` accepts it. The function takes no `now`. With no parseable `fetchedAt`, that row follows the rule the signal already uses when the reference time is missing.

## Minimum

Section 9. The user's channel needs 5 long-form videos. Long-form for this count is the breakdown selection's count: a known length over 180 seconds. A known length of 180 seconds or less is a Short. A video with no known length is not counted. Neither is guessed up into the 5 (principle 5).

Below 5, the section is one sentence and `rows` is empty. No row says looks alike, shares the system, differs, or inside the reference range.

`Not measured: 4 long-form videos, 5 needed.`

When Shorts or unknown lengths were left out, the sentence adds one clause: `Left out: 2 Shorts and 1 video with no known length.` Either count that is zero is omitted. One Short is `1 Short`. One unknown length is `1 video with no known length.`

At 5 or above, the column is measured. A signal's own minimum still applies to that row. Cadence still needs 10 dated long-form videos. A user with 5 long-form videos and 5 exact dates has a measured column and a cadence row that says not measured, with the cadence section's existing sentence. The R9 floor does not lower the cadence floor.

The reference channel is not gated by this 5. Its own not-measured sentences stay on their rows.

## Rows

The name, cadence, length, openings and late turn are always rows. A title-trait row exists for each trait the reference lists. When it lists none, one row says `Not measured: title traits. None is listed on the reference.` A title-frame row exists when the change line is shown. When it is not, the row says `Not measured: title frame. The reference breakdown has no title-frame change line.` A beat-order row exists for each script skeleton. When there is none, the row says `Not measured: beat order. The reference breakdown has no script skeleton.` A not-measured row has no verdict.

1. **Channel name.** Decision 7. The R3 row, not a keep or change pattern.
2. **Cadence.** The median gap in days. Videos per month and the weekday list stay on the channel teardown. They are not further rows.
3. **Length.** The median length in seconds, beside the reference's 25th and 75th percentiles.
4. **Title traits** the reference lists, in the order `titleForms` already lists them. A trait seen in fewer than `TITLE_FRAMES.minSeen` titles is not a row. The trait `you` is one row, not two: when the reference breakdown shows keep line `title-you`, that row is the keep row; when it does not, the row is the listed trait only.
5. **Title frame.** The change line when the reference breakdown shows it: the most used frame at or above `TITLE_FRAMES.changeLineMinShare`. A frame below that share does not add a second row. When the change line is absent, the row is the not-measured sentence in the paragraph above.
6. **Beat order.** One row per script-skeleton change line the reference breakdown shows (`script-skeleton-1`, and the next). The label is the caller's `beatOrder` string. A premise line, a reading-out line, a thumbnail family and a visual line are not beat-order rows.
7. **Openings.** Decision 4. Under the recommendation, one row, not measured.
8. **Late turn.** Decision 4. Under the recommendation, one row, not measured, with the sentence the video teardown already prints.

## The range

This is how "inside the reference channel's range" is computed. Decision 4 is the choice. The illustration uses the recommendation. The comparison does not round before it decides. Display rounding happens only in the printed string.

**Length.** The reference range is the closed interval from the reference's 25th percentile to its 75th percentile, the two ends `lengthPart` already computes with `quantile`. The user's value is the user's median length, from the same distribution. Inside means `q25 <= median <= q75`, unrounded seconds. The printed range uses the same clock formatting as the length section: `10:15 to 14:45`. One known length makes `q25`, the median and `q75` the same number. The length section's not-measured sentence for periods and top vs rest, below 10 videos, does not blank this row while a distribution is present. Zero known lengths: the row says `Not measured: no long-form video has a known length.` and it has no verdict.

**Cadence.** The same interval, on the unrounded gaps that `cadencePart` already reduces to `medianGapDays`. The HTML figure's rounded-first median is not used. The wording bands in `REPORT` are not used. The user's value is the user's `medianGapDays`. Inside means the user's median is between the reference's 25th and 75th percentiles of those gaps, inclusive. The printed ends use `Math.round`, the way the cadence section rounds a gap for display. The JSON keeps the unrounded ends. A user median of 6.1 days is outside a low end of 6.2 days even when both ends print as 6. Below the cadence minimum, on either channel, the row says not measured with that channel's cadence sentence. The other channel's number is still printed when it was measured.

A length or cadence row is not a pattern listed under Keep or Change. Inside the interval, the verdict is `inside the reference range`. Outside it, the verdict is `differs`. Neither verdict is looks alike or shares the system. The row prints no recurrence level and no provisional mark. The interval is the definition of the range for these two signals. It is not a new key in `src/config.ts`, and it is not a level waiting on calibration. Both ends are printed.

**Title frame, a change row.** The printed range is the reference line's `seen in N of M titles` and the masked pattern. The user looks alike when that same pattern, after the title-forms masking already on main, meets the comparison `buildBreakdown` already uses for the change line: the count is at least `TITLE_FRAMES.changeLineMinShare` times the user's long-form title count. The pattern does not have to be the user's most used frame. A share is one number. This spec does not draw a band around 14 of 27. The user's own `seen in N of M titles` is printed. Below the share, the verdict is `differs`, including a pattern that is a frame at the 15% listing rule and below the 30% change line.

**Title trait `you`, when `title-you` is shown.** The printed range is that keep line's `seen in N of M videos` and its recurrence level, including `(provisional)` while the breakdown's flag is true. The user's count uses `selectBreakdown` on the user's snapshot, with no caller `now`, and counts titles that address the viewer, the same trait the keep line counts. The user shares the system when that count meets `half`, the comparison the breakdown already uses (`meets` against `BREAKDOWN_LINES.recurrenceLow`). The user's count is printed. The user's count does not gain a recurrence level. Below the floor, the verdict is `differs`. An empty selection says not measured with the selection's existing sentence, and it has no verdict.

**Any other listed title trait.** The printed range is the reference's `seen in N of M titles`. The user is inside the reference range when the user's titles list that same trait, which is `TITLE_FRAMES.minSeen` titles, the listing rule already on main. Otherwise the verdict is `differs`. The verdict is not shares the system, because the breakdown did not list the trait under Keep.

**Beat order.** The printed range is the script-skeleton line's `seen in N of M videos` and the label. The user looks alike when the same label, trimmed, compared case-insensitively, is on at least half of the user's readable videos. Half is the same `meets` comparison the skeleton line already uses. Readable is the breakdown's usable check, at least 20 words. The user's count is printed. Below the floor, the verdict is `differs`. When the reference has a skeleton and no user video is readable, the row has no verdict and says `Not measured: beat order. The user's transcripts were not read.` The reference range is still printed. When some user video is readable and no `beatOrder` label was supplied, the row says `Not measured: beat order. No beat order was named.`

A caller string that contains a five-token window from either channel's transcripts is dropped, under the token rule the breakdown already uses. That label does not become a row, and the words are not printed.

**Openings.** Under the recommendation, the row is `Not measured: openings. An opening technique is judgment, and this comparison does not name one.` A keep flag, including one marked `hook`, is not read as an opening. A catchphrase window is not compared and is not printed. The row has no verdict.

**Late turn.** The row is `Not measured: late turn. No share is defined.` The numbers 77 and 84 are not cuts. A beat named `turn` does not become a late turn. The row has no verdict.

## Verdicts

The printed verdict is one of these words, in the user's cell, after the user's count or value:

| Verdict | When |
| --- | --- |
| `looks alike` | The row is a change pattern, and the user's measurement is inside the range above |
| `shares the system` | The row is a keep pattern, and the user's measurement is inside the range above |
| `differs` | The row was compared, and the user's measurement is outside that range. On the name row, the two channel names are not the same. A name row is not a keep or change pattern |
| `inside the reference range` | Length, cadence, or a listed title trait that is not a keep line, and the user's measurement is inside |
| `same name` | Decision 7. The channel titles match |

A not-measured row has no verdict. The section does not count the verdicts, does not print a percentage, and does not rank the two channels. It does not predict views or revenue. It does not print a view count, a ratio, or the outperformer label. A duration and a gap are not usual-level figures, so they do not carry "Unbox estimate · not YouTube data".

The reference pattern's `seen in N of M` is in the reference cell. Its recurrence level is in that cell when the reference line has one (decision 6). The level stays `(provisional)` while the breakdown marks it so. This column does not compute a second level for the user.

## Name and handle

Decision 7. The snapshot stores `channel.title` and `channel.url`. The reader sets `url` to `https://www.youtube.com/channel/<id>`. It does not store a handle. This comparison uses the title. It does not parse the URL.

Titles are trimmed, then compared case-insensitively. Internal spaces are kept. `Fictional Mine` and `fictional mine` are the same name. `Fictional  Mine` with two spaces differs.

A match: verdict `same name`. The reference cell is the title. The user's cell is `Same channel name "<title>". If your channel copies this, it will look like this name.` Policy is Impersonation (Community Guidelines), evidence level official example, the R3 row. The row does not say the user is impersonating, and it does not say the reference channel breaks a rule. The word "copies" appears only in that sentence.

A difference: verdict `differs`. Both titles are printed. `differs` here means the two channel names are not the same. The name row is not a keep or change pattern, and `part` is `neither`. No policy section, because nothing matched.

Handle, on every run of this section: `Not measured: the snapshot has no handle.`

When `--mine` is absent, the breakdown still prints `Not measured: channel name and handle. This command does not take --mine.` When `--mine` is set, the command removes that one sentence before the Markdown, the `--json` object and the saved file are written. `buildBreakdown` itself is unchanged. The name row and the handle sentence above replace it.

## Transcripts

Decision 5. Under the recommendation, the command does not fetch the user's transcripts. It does not read the user's video pages, caption tracks, or the transcript panel. A recording fetcher is not called with a user's video id.

Segments already on the user's snapshot are passed into the function. Labels are not on the snapshot. The command passes no labels, and this issue adds no flag for them. A command run with no usable transcript on the user's file gets `Not measured: beat order. The user's transcripts were not read.` A command run whose file already has a usable transcript gets `Not measured: beat order. No beat order was named.` Tests that expect `looks alike` for beat order call the function with fictional segments and a `beatOrder` label. The command does not.

`--confirm` still exits before the reference transcript read and the storyboard read. A bad `--mine` exits 2 before those reads as well. Parsing both snapshots comes first. The same real channel id exits 2 with the existing duplicate sentence, and nothing is read. The duplicate check uses a real `channel.id` only. The reader's fallback `local`, stored when a file has no id, is not a channel id for this check. If either snapshot has no channel id, the two are not treated as the same channel, and the command does not exit 2 for that reason. The comparison runs.

## Command

After both files parse, the command runs the reference breakdown as it does today. It then calls `compareMine` and prints this section after Next video ideas. Next video ideas are not given this result. They still do not take `--mine`.

An argument that is a live reference is refused, and no request is made. A live reference is an argument with no path separator and not ending in `.json` that `parseChannelRef` accepts: a handle, a channel id, a channel URL, or a video link. The sentence is `breakdown does not fetch --mine. Give a snapshot JSON file. A live fetch is a later command.` An argument with a path separator, or ending in `.json`, is a file. A file that is not a snapshot exits 2 with the reader's existing sentence (`<path> is not a channel snapshot: it needs "channel.title" and a "videos" array.`).

`--json` includes `mine` on the breakdown object. The saved breakdown file includes it. The file still holds no transcript, no quote text and no image. `--confirm` does not write the file and does not print this section, which is the rule it already uses for the breakdown.

`explain` gains an entry `mine` in the implementation, after `next-video-ideas`. It names this comparison, the floor of 5, the 25th and 75th percentiles, the floors the keep and change lines already use, the late-turn sentence, and that the function does not fetch and does not score. It adds no key to `src/config.ts`. The implementation merges `main` first. `src/explain.ts` is a file where two branches collide.

## Output

JSON. The illustration uses the recommendations. Where a decision goes another way, the illustration is wrong on that point and the test follows the decision.

```
{
  channelId: string,
  title: string,
  notMeasured?: string,
  rows: [Row]
}
```

`notMeasured` is set only when the user's channel is below 5 long-form videos. `rows` is then empty.

```
Row = {
  id: string,
  signal: "name" | "cadence" | "length" | "title-trait" | "title-frame" | "beat-order" | "openings" | "late-turn",
  part: "keep" | "change" | "neither" | "not-to-copy",
  text: string,
  referenceRange?: string,
  userText?: string,
  verdict?: "looks alike" | "shares the system" | "differs" | "inside the reference range" | "same name",
  referenceSeen?: number,
  referenceOf?: number,
  recurrence?: "high" | "medium" | "low",
  provisional?: true,
  userSeen?: number,
  userOf?: number,
  rangeLow?: number,
  rangeHigh?: number,
  userValue?: number,
  notMeasured?: string
}
```

`rangeLow`, `rangeHigh` and `userValue` are unrounded. They are present on a length or cadence row that was compared. `recurrence` and `provisional` are copied from the reference keep line when that line has them, and they are absent on every other row. `verdict` is absent when the row was not compared. No field holds a view count, a ratio, a transcript, or a quote.

Row ids: `mine:name`, `mine:cadence`, `mine:length`, `mine:trait:<trait id>`, `mine:trait:none` when no trait is listed, `mine:frame`, `mine:beat:<line id>` for a skeleton, `mine:beat:none` when the reference has no skeleton, `mine:openings`, `mine:late-turn`. The trait id `you` is `mine:trait:you` both when that row is the keep line and when it is only a listed trait.

Markdown, after the fixed lines:

`## Your channel`

`Your channel is a column next to this reference. Looks alike means the row matches a pattern listed under Change, inside the reference range. Shares the system means the row matches a pattern listed under Keep, inside the range. Differs means the user's measurement is outside that range. On the name row, differs means the two channel names are not the same, and a name row is not a keep or change pattern. Inside the reference range, on a row that is not a keep or change line, is not either of those. This is not a score and it does not predict views.`

`Fictional Mine (UCfictionalMine000000001).`

`| Row | Reference range | Your channel |`

`| --- | --- | --- |`

A compared cell in the third column ends with the verdict: `20 days · differs`, `seen in 6 of 10 titles · looks alike`. A not-measured cell is the sentence, with no verdict.

## Illustration

Fictional. Reference title `Fictional Reference`, id `UCfictionalRef0000000001`. User title `Fictional Mine`, id `UCfictionalMine000000001`. Video titles are `Fictional tape 1` and the next. None of those titles is a five-token transcript window.

**Length and cadence, both outside.** Reference known lengths, in seconds: 480, 540, 600, 660, 720, 780, 840, 900, 960, 1020. `quantile` at 0.25 is 615 seconds, `10:15`. At 0.75 it is 885 seconds, `14:45`. The user's median is 1200 seconds, `20:00`. Verdict `differs`. A user median of 720 seconds, `12:00`, is inside, verdict `inside the reference range`.

Reference gaps, in days, the unrounded series: 5, 6, 6, 7, 7, 8, 8, 9, 14. The 25th percentile is 6. The 75th is 8. The user's median gap is 20 days. Verdict `differs`. A user median of 7 is inside.

**Title frame, looks alike.** The reference change line is already `Title frame "[-ing word] a […]", seen in 14 of 27 titles.` The user's title forms report that pattern on 6 of 10 titles. 6 is at least 0.30 times 10. Verdict `looks alike`. The third column is `seen in 6 of 10 titles · looks alike`. The same pattern on 3 of 20 titles is a listed frame at 15% and is below the change share. Verdict `differs`.

**Title trait, shares the system.** The reference keep line is `Titles address the viewer ("you"), seen in 7 of 10 videos · recurrence medium (provisional)`. The user's selection has the trait on 4 of 5 titles. 4 of 5 meets the keep floor. Verdict `shares the system`. The reference cell keeps `recurrence medium (provisional)`. The user's cell is `seen in 4 of 5 videos · shares the system` and has no recurrence word.

**Beat order, differs.** The reference line is `Script skeleton "opening then turn", seen in 6 of 10 videos.` The user's readable videos carry that label on 2 of 6. Verdict `differs`. 4 of 6 meets the floor. Verdict `looks alike`.

**Names differ.** The name row's verdict is `differs`, which means the two channel names are not the same. The name row is not a keep or change pattern. The handle sentence is present.

**Below 5.** Four videos with a known length over 180 seconds, and no Shorts. `notMeasured` is `Not measured: 4 long-form videos, 5 needed.` `rows` is empty. The word `differs` is absent.

## Wording

Correlation, never cause. Counts are `seen in N of M`. A keep level copied from the reference line is `recurrence high (provisional)`, `recurrence medium (provisional)`, or `recurrence low (provisional)`, in the reference cell.

The section does not use the banned words in CONTRIBUTING rule 3 (clone, copy what works, viral score, safe, guaranteed, secret, formula) and it does not say a feature makes a video perform. It does not say the reference channel will be penalised or breaks a rule.

No ranking of channels. Public titles identify videos. Descriptions are not quoted. Transcript windows are not printed.

## Files

Implementation, in a later pull request, not this one:

- `src/signals/mine.ts` — `compareMine`.
- `src/breakdown-run.ts` — parse `--mine` before any transcript or page read, call the function, print the section after next video ideas, drop the "does not take --mine" sentence when the flag is set, include `mine` in `--json` and in the saved file.
- `src/cli.ts` — the flag on `breakdown` only, and the help sentence that names it. The help still says `breakdown` is not the default command.
- `src/explain.ts` — the entry `mine`, after `main` is merged.
- Tests on fictional fixtures, including the cases below.

This pull request does not add those files. It does not change `src/`. It does not add a key to `src/config.ts`.

`skills/channel-breakdown/` is not edited. The case a later skill change has to handle: the skill may quote a verdict this function returned, and it may not add a verdict the function withheld, and it may not change a number. That change is not part of #35 until the skill is allowed to call the breakdown.

## Misleading results it must not produce

Each one is a test on a fictional fixture. Where the expected value depends on a decision, the test asserts the maintainer's choice. Until that choice is made, that test is not written.

1. **Below 5.** Four known long-form videos. `rows` is empty. The sentence is `Not measured: 4 long-form videos, 5 needed.` No verdict word is printed. Four videos of unknown length are 0 long-form videos, not 4. Two Shorts are named in the left-out clause and are not counted toward the 5.
2. **Differs on every compared row.** At least 10 dated long-form videos, so cadence is measured. The user's median gap is outside the reference interval. The user's median length is outside the reference interval. Each listed title trait is absent on the user. The title-frame pattern is absent. The script-skeleton label is absent. The titles differ. Every compared row says `differs`. The name row's `differs` means the two channel names are not the same, its `part` is `neither`, and the name row is not a keep or change pattern. Openings and late turn stay not measured and do not say `differs`.
3. **Looks alike prints the range.** The frame row's reference cell contains `seen in 14 of 27 titles` and `[-ing word] a […]`. The user's cell contains `seen in 6 of 10 titles · looks alike`. A band such as `40% to 60%` is absent. The JSON has no score, no percentage of rows, and no view count.
4. **One use of the frame is not the change floor.** The pattern on 2 of 10 user titles is `differs`. The pattern on 3 of 20, which meets the 15% listing rule and not the 30% change line, is `differs`. The pattern on 6 of 10 is `looks alike` even when the user has a second frame on 7 of 10.
5. **A listed trait is not a keep line.** The trait `you` is listed on the reference channel and `title-you` is not shown. The user lists it. The verdict is `inside the reference range`, not `shares the system`. When `title-you` is shown at 7 of 10 and the user has it on 2 of 5, the verdict is `differs`. 4 of 5 is `shares the system`. The user's cell has no recurrence word.
6. **Rounding does not decide.** A cadence low end of 6.2 days prints as 6. A user median of 6.1 differs. The JSON `rangeLow` is 6.2. A length low end that `clock` rounds onto the same digits as the user's median still differs when the unrounded median is below `rangeLow`.
7. **Cadence's own floor.** Five dated long-form videos on the user, and a measured reference cadence. The column is present. The cadence row says not measured and names 10. Length can still be compared. The HTML figure's 80% dated-share rule is not what blanks this row.
8. **Late turn and openings stay quiet.** The tokens `77` and `84` do not appear as cuts. A keep flag whose text is `Late turn at 77–84% of runtime` does not remove the late-turn sentence and does not create a verdict. A flag marked `hook` does not create an opening verdict. The five tokens `blue kettle whistles at noon` are absent from the Markdown and the JSON.
9. **No score and no prediction.** The section does not contain `outperformer`, `viral score`, a view count, a ratio, or a count of how many rows matched. The fixed line is the one place that says it does not predict views. A usual-level label is absent. The two channel ids are not ordered as a ranking.
10. **Same channel.** Both files carry `UCfictionalRef0000000001`. Stderr is `The same channel was given more than once (UCfictionalRef0000000001). Give each channel once.` The command exits 2. A recording fetcher is not called.
11. **No channel id.** Two fictional snapshots have no `channel.id` and different titles, `Fictional Reference` and `Fictional Mine`. The fallback `local` is not a match. The command does not exit 2 for that reason. The comparison runs.
12. **No live fetch.** `--mine @Fictional` and `--mine https://www.youtube.com/@Fictional` exit 2 with `breakdown does not fetch --mine. Give a snapshot JSON file. A live fetch is a later command.` A recording fetcher is not called. `--mine` on `channel` exits 2 with `--mine belongs to the breakdown command.`
13. **The old sentence.** With no `--mine`, the breakdown still contains `Not measured: channel name and handle. This command does not take --mine.` With `--mine`, that sentence is absent from the Markdown, the JSON and the saved file, and the handle sentence `Not measured: the snapshot has no handle.` is present.
14. **Beat order without a read.** The command is given a user snapshot with no transcripts and no labels. The skeleton row's reference cell keeps `seen in 6 of 10 videos`. The user's cell is `Not measured: beat order. The user's transcripts were not read.` The function, given fictional segments and the label on 4 of 6 readable videos, returns `looks alike`.
15. **Wording.** Shown rows do not predict views or revenue, do not contain the banned words, and do not say the reference channel will be penalised. The word "copies" appears only on a `same name` row.
16. **Determinism.** The same snapshots, breakdown and input give the same JSON, including row ids and order.

## Decisions

These are open. The docs state the requirement and leave the choice. Each recommendation is what the illustration uses. None of them is approved until the maintainer decides it in the project chat, the project-chat route the maintainer uses for this pipeline. A comment on the pull request does not approve a decision. The implementation waits until the maintainer decides in the project chat.

The conflict with the CLI default is stated above. Decision 1 does not remove it.

1. **Which command takes `--mine`.** Needs the maintainer's decision. The PRD puts the flag on the default command and calls that command the breakdown. On main, `channel` is the teardown command and `breakdown` is not the default.
   - Option A. `breakdown` only. `channel` stays the default and rejects the flag. This spec does not make `breakdown` the default.
   - Option B. `channel` only, because it is the command main runs for a channel, and the PRD says the default command takes the flag. Keep and Change are not printed by `channel`.
   - Option C. Both commands. `channel` would compare teardown columns. `breakdown` would compare keep and change.
   - Recommendation: A. The verdicts are defined as matching a pattern listed under Change or under Keep, and those lists are printed by `breakdown`. Option B would meet the PRD's "default command" sentence and would have no Change or Keep list to match. The cost of A is the conflict above: the flag is not on the default command until a later issue moves the default.

2. **What `--mine` accepts.** Needs the maintainer's decision. The PRD writes `<channel>`. This command reads a snapshot and does not fetch.
   - Option A. One snapshot JSON file. A live handle, channel id, channel URL, or video link is refused with `breakdown does not fetch --mine. Give a snapshot JSON file. A live fetch is a later command.` No request is made. The recognition rule is under Command.
   - Option B. A live channel, fetched with the reader `channel` already uses. The reference stays `--from`.
   - Recommendation: A. The tests are fictional snapshots, and this command's refusal of a live reference is already how `breakdown` treats a channel argument. Option B adds a fetch this command does not have. The cost of A is that a person who pastes `@handle`, as the PRD's `<channel>` allows, is told to pass a file.

3. **How many reference channels.** Needs the maintainer's decision. R9 says "next to the reference channels". `breakdown` takes one `--from`.
   - Option A. The one reference this command already prints. The user's column sits beside that breakdown. A second `--from` stays rejected.
   - Option B. Up to 5 reference snapshots, plus `--mine`, in this command.
   - Recommendation: A. Widening `breakdown` to several references is a different change, and the side-by-side of several teardowns is already `channel`. The cost of A is that the PRD's plural is one column in this issue.

4. **How "inside the range" is computed.** Needs the maintainer's decision. The issue says looks alike uses the reference channel's range for a change pattern, and the range is printed. The PRD uses the same parenthetical for a keep pattern. It does not define the interval. Cadence and length are not keep or change lines. Openings and late turn have no encoded range: the breakdown spec did not take 0:35, 160–190, or 77–84, and the video teardown says no late-turn share is defined.
   - Option A. Length and cadence use the closed interval from the 25th to the 75th percentile. The user's median is inside or it differs. The verdict on those rows is `inside the reference range` or `differs`, never looks alike or shares the system. A title frame and a script skeleton use the floor that change line already uses, and the printed range is the reference `seen in N of M`. A shown `title-you` line uses the keep floor. Any other listed trait uses `TITLE_FRAMES.minSeen` and the verdict `inside the reference range`. Openings and late turn stay the not-measured sentences under The range. No new key in `src/config.ts`. No band around a share.
   - Option B. Cadence uses the existing wording band (`Weekly`, and the other `REPORT` bands). Length uses shortest to longest. A categorical pattern matches when it occurs on at least one of the user's videos. The reference count is still printed.
   - Option C. The same intervals as option A, and an inside length or cadence row is `shares the system`. An outside row is `differs`.
   - Recommendation: A. The 25th and 75th percentiles are the length distribution already printed, used here as the range, and the change and keep floors are the comparisons already in `buildBreakdown`. A share has no width, so this spec does not invent one. Option B makes shortest-to-longest so wide that differs is rare, and one video would count as a pattern, which the breakdown does not do. Option C would call a length match a keep pattern the breakdown did not list. The cost of A is a fourth verdict, `inside the reference range`, for rows the PRD's three phrases do not name, and openings and late turn stay not measured until a later spec defines their range.

5. **Whether this command reads the user's transcripts.** Needs the maintainer's decision. R9 says openings, beat order and late turn are used when the user's transcripts are read. It does not say this command starts that read.
   - Option A. The function accepts segments and labels. The command does not fetch. Segments already on the snapshot file are passed through. The command passes no labels. Beat order on a command run says the transcripts were not read. Tests of looks alike for beat order call the function.
   - Option B. After the reference read, the command selects the user's videos with `selectBreakdown` and reads those transcripts with the existing reader, unless the reference walk already stopped on a refusal. `--confirm` still exits before any read. The user's list is printed before that read.
   - Recommendation: A. A second transcript walk is a new read, and the PRD's "when" is a condition. The comparison is defined so a later caller can pass the segments. The cost of A is that a command run does not show a beat-order verdict unless the snapshot already holds transcripts and some later caller passes labels. This issue's tests cover the verdict on the function.

6. **Recurrence when the reference line has none.** Needs the maintainer's decision. R9 says the reference pattern's `seen in N of M` and its recurrence level are shown next to each row. The approved breakdown spec puts the level on keep lines only. A title-frame change line at 30% is below 0.50, which that spec does not call high, medium, or low.
   - Option A. Copy the level only when the reference line has one. A change row prints `seen in N of M` and no recurrence word. The breakdown's change lines are not given a level by this issue.
   - Option B. Compute the three levels for a change row from its N and M, marked provisional, and print nothing when the unrounded ratio is below 0.50.
   - Recommendation: A. Inventing a level the breakdown withheld would label a 30% frame with a word the recurrence table does not give it, or would leave the word off and still have changed the rule. The cost of A is that a change row does not show a recurrence level, which is the R9 sentence, because the reference pattern has none.

7. **Channel name and handle.** Needs the maintainer's decision. The R3 table assigns both to a string comparison with `--mine`. The snapshot has a title and a `/channel/<id>` URL, and no handle.
   - Option A. Compare `channel.title`, trim, case-insensitive. A match is `same name`, with the Impersonation policy and the "copies" sentence. A difference is `differs`. The name row also carries `Not measured: the snapshot has no handle.` The URL is not parsed.
   - Option B. Leave the name and the handle not measured, with the existing sentence, until the snapshot stores a handle. This section does not compare titles.
   - Recommendation: A. The name is on the snapshot, and the R3 row asks for the comparison. A missing handle stays not measured rather than being guessed from the URL. The cost of A is a verdict, `same name`, that is not one of R9's three phrases. It is the R3 row, and it is not looks alike.
