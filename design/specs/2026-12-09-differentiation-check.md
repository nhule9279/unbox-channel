# Spec: differentiation check for draft titles

- Issue: #13
- PRD: [R5](../../docs/PRD.md) (differentiation check, titles only); section 14 item 2 (titles only in v0.1, script check later) and item 23 (percentage, traits, 2–3 directions, Unslop as an optional deeper check); principles 1, 2, 3, 4, 5 and 6; section 7 (title traits more common among top videos); section 8 (title similarity is measured; directions are judgment); the surfaces row for `diff`; [CONTRIBUTING.md](../../CONTRIBUTING.md) ground rules 1, 3 and 4. Title frames and title traits are the approved spec [2026-12-07-title-forms.md](2026-12-07-title-forms.md). Top vs rest is [2026-12-07-top-vs-rest-and-length.md](2026-12-07-top-vs-rest-and-length.md).
- Already on main, and not redefined here: `lcs`, `words`, `plainTokens` and `STOPWORDS` in `src/text.ts`; `titleForms` and the title-trait tests in `src/signals/title-forms.ts`; `TITLE_FRAMES` in `src/config.ts`; `topVsRest` in `src/signals/top-vs-rest.ts`; the breakdown file `<cache dir>/breakdowns/<channel id>.json` from `buildBreakdown` (selected-video titles, keep, change, what not to copy; no transcript). That file does not yet hold every long-form title or the top-vs-rest title traits. `share` picks the newest report JSON by mtime. The `video` command is not an input to this check.
- Not this spec: a draft script (R5: a later version), `check_differentiation` on the MCP server, a change to `skills/`, the HTML report's Title check section (R8), visual style, thumbnail similarity, next video ideas (R7), and any change to how a title frame or a top-vs-rest trait is computed. `TITLE_FRAMES` and `TOP_VS_REST` stay as they are.
- Status: waiting for the maintainer. The items under Decisions are not decided. Each one needs the maintainer's decision. Approved only by a comment "duyệt spec" on the pull request that adds this file. No code until then. A "duyệt spec" that does not pick one of them leaves that item open, and the implementation waits on it.

The illustration uses the recommendations. The percentages in it were checked with `plainTokens`, `STOPWORDS` and `lcs` in `src/text.ts`. The frame patterns were checked with the title-forms rules already on main (`minTitles` 3, `minShare` 0.15, `keepWordMinTitles` 3, `keepWordMaxShare` 0.6, `ingMinLetters` 5, proper nouns only from the channel's titles).

## What is checked

R5, titles only. One or more draft titles in. One or more saved breakdowns in. For each draft, three parts out:

1. **Too close to an existing title.** A near-duplicate, a matching title frame, or a phrase seen across several of the breakdowns. When none of those is found, this part is the sentence `No overlap found with the channels you broke down`.
2. **Follows a measured pattern.** Which stored title traits more common among top videos the draft has, with the counts copied from the breakdown.
3. **Ways to stand apart.** 2 or 3 directions that keep the traits in part 2 and drop what part 1 found. A direction is judgment. It is never a rewritten title.

The check is titles. It does not read a transcript, a description, a thumbnail or a preview frame. It does not score the draft, and it does not predict views or revenue.

## The pure function

`checkDraftTitles(drafts, breakdowns, directions?)`. Draft strings, breakdown documents, and any directions the caller already wrote, in. The three parts, out. No network, no clock, no model, no cache, no filesystem.

The same drafts, the same documents and the same directions give the same JSON.

A breakdown document under the recommendations is:

```
{
  channelId: string,
  longFormTitles: [{ videoId: string, title: string }],
  titleTraitsMoreCommon?: [{ id: string, label: string, top: [number, number], rest: [number, number], pattern?: string }],
  titleTraitsNotMeasured?: string
}
```

`longFormTitles` is every title `titleForms` already counts for that channel, in that order. The function does not apply a second long-form rule. A title list that contains a Short is a document the writer should not have saved. The function still treats the list it is given as the list to compare. It does not drop a row for length, because the document has no lengths.

`titleTraitsMoreCommon` is the title traits `topVsRest` already reported for that channel: trait ids from the title-forms spec (`words-short`, `words-long`, `number`, `question`, `you`, `caps-word`, `brackets`, `colon-or-dash`) and `frame:<id>` with `pattern` set to that frame's masked pattern. Counts are copied. This function does not run the permutation test and does not read views.

Masking a draft uses the title-forms rules. Frequencies and proper nouns come from that breakdown's `longFormTitles` only. The draft is not added to those counts. The main part is `splitMainPart`. A frame is one `titleForms` would report from that title list. Decision 3 is which of those frames can match. Decision 4 is when a matched frame is also a phrase across breakdowns.

String similarity uses `lcs` on token arrays. Decision 1 is the tokens, the percentage, and the threshold. The percentage is Unbox's own measure. It is not a YouTube figure and it does not carry `Unbox estimate · not YouTube data`. That label is for part 2, which rests on the usual level.

## Part 1. Too close to an existing title

Three findings. Each one that passes is printed. The no-overlap sentence is printed only when all three are absent. It is the whole of this part in that case. A percentage below the threshold is not printed next to it.

**Near-duplicate.** The highest similarity between the draft and any title in `longFormTitles` of any given breakdown, as a percentage, with the threshold printed, and that video as evidence. One video. Decision 1 is the measure. A tie uses the greater unrounded ratio, then the video id, then the channel id, both ascending as strings.

The evidence is the public title and the video id, so the video can be identified (CONTRIBUTING rule 4). One title. No description.

**Title frame.** The draft uses a breakdown's title frame when its masked main part equals that frame. The line names the masked pattern, the channel id, and `seen in N of M titles`, where N and M are the frame's own count. Evidence is the videos in that frame, in title-list order, each as a public title and a video id. Decision 9 is how many of those videos the line lists. The pattern is shown as a mask. It is not a title to fill in.

**Phrase.** A phrase seen across several studied channels. Decision 4 is what counts. Under the recommendation, the line is `Phrase "<pattern>", seen in N of M channels.` M is the number of breakdowns in the call. N is how many of them have that pattern as a reported frame which the draft matches. The PRD's "seen in 3 of 4 channels" is the shape of this sentence. The phrase line is the only line that counts channels. Each frame line stays, one per channel, because it names that channel's titles (`seen in N of M titles`) and its evidence videos. The phrase line does not repeat those titles. In the illustration, two frame lines and one phrase line are three lines on purpose: the first two identify the videos, and the third is the count across channels.

Part 1 is `measured`.

## Part 2. Follows a measured pattern

Title traits more common among top videos (section 7), marked provisional, that the draft itself has. The counts are the breakdown's counts, copied, in the form `seen in N of M top videos vs K of L others · more common among top videos (provisional)`.

The draft has a trait when the title-forms test for that id is true of the draft. A `frame:<id>` trait also needs `pattern`, and the draft has it when the masked main part equals `pattern`. An id this function does not know is skipped. It is not guessed.

When at least one trait line is printed, the heading of this part carries `Unbox estimate · not YouTube data`, once. The counts do not carry it a second time. They do carry `(provisional)`, because that mark is already how top vs rest is printed. A part that is `No clear pattern.` or a not-measured sentence has no count, so it does not carry that label.

Decision 5 is the sentence when the draft has none of the traits, when the field is missing, and how several breakdowns are listed. Counts from two breakdowns are not added together.

Part 2 is `measured`. A missing field is not measured, with the reason. It is not "no overlap".

## Part 3. Ways to stand apart

2 or 3 directions. They keep the traits in part 2 and drop what part 1 found (the frame, the phrase, the matching wording). They are directions. The PRD's example of the shape is `name the fault in your own words instead of the channel's frame`. They are never a rewritten title.

Section 8 puts suggested directions on the judgment side. This function does not write one and does not call a model. Decision 6 is how a direction arrives and what is rejected.

A printed direction is `judgment`. The function does not change a count because of it.

When part 1 is the no-overlap sentence and part 2 has no trait line, no direction is printed. The no-overlap sentence stands. Nothing in the result calls the draft safe, or original.

## The command

`unbox-channel diff --title "..." [--against <breakdown.json>]`.

Under decision 7's recommendation, `--title` repeats and `--against` repeats. Each `--title` is one draft, in the order given. Each `--against` is one breakdown file. With no `--against`, the file is the newest `*.json` in `<cache dir>/breakdowns/` by mtime, the same rule `share` uses for the last report. That one file is the whole set. The PRD's "last breakdown" is that file.

The command reads those JSON files and calls `checkDraftTitles`. It does not read YouTube, the transcript cache, or the clock. It does not write the breakdown file. It does not open a browser.

Markdown on stdout. `--json` prints the same object to stdout. Exit 0 when the check ran, including when part 1 is the no-overlap sentence. Exit 2 on a bad invocation, before any overlap sentence. Stderr gets the error. Stdout stays empty.

Error text under the recommendation:

| Case | Stderr | Exit |
| --- | --- | --- |
| `--title` missing, or a title that is empty after trim | `--title needs a title.` | 2 |
| No `--against`, and the breakdown directory has no JSON file | `No breakdown found. Run unbox-channel breakdown --from <snapshot.json> first, or give --against <breakdown.json>.` | 2 |
| A path that is missing, not JSON, or has no string `channelId` | `<file> is not an Unbox breakdown. Give a breakdown JSON file (the path is printed when a breakdown is saved).` | 2 |
| The same `channelId` on two files | `The same channel was given more than once (<id>). Give each channel once.` | 2 |
| A file with no `longFormTitles` array (decision 2) | `<file> has no long-form titles. Run breakdown again so the saved file includes them.` | 2 |

The no-overlap sentence is not an error. It is not used for a missing file.

A later implementation that saves `longFormTitles` and `titleTraitsMoreCommon` does it inside `buildBreakdown`, from the snapshot that command already holds, by calling `titleForms`, the usual-level function and `topVsRest` already on main. It stores title traits only. It does not fetch. It does not put a transcript in the file. This pull request does not make that edit.

## Wording

Fixed lines, on every result that exits 0:

`Checked against local breakdown files. Nothing was read from YouTube.`

`For a deeper check of your own channel against repetition, Unslop is a separate tool.`

When part 1 finds nothing, the text is exactly:

`No overlap found with the channels you broke down`

The command's own sentences never contain these words: safe, original, clone, guaranteed, secret, formula, viral score, what works, copy what works. That covers the headings it writes, the fixed lines, the error text, the no-overlap sentence, the part 2 sentences, and the directions not-measured sentence. A direction that is printed is held to the same list (decision 6). A draft title, and a public title shown as evidence, are copied as given. The command does not rewrite them to remove a word. A word inside a copied title is not Unbox calling the draft safe or original. The command's own sentences do not say a feature makes a video perform. They do not predict views or revenue. They do not say the reference channel breaks a rule or will be penalised. They do not use the label near-duplicate. The finding is the percentage, the frame, or the phrase.

A public title is shown to identify the matching video, or as the draft the user asked to check. A masked frame is shown as a pattern. Descriptions are not quoted. No transcript quote. No image.

Part 2's provisional mark stays until calibration removes it on the top-vs-rest signal. This check does not remove it. Decision 8 is the mark on the similarity threshold, which is a new number.

## Output

Markdown, one block per draft, in order:

```
## Title check

Checked against local breakdown files. Nothing was read from YouTube.

### "Winding a coil form"

#### Too close to an existing title

Title frame "[-ing word] a […]", the same frame once topic words are masked, seen in 3 of 8 titles on UCfictionalDraftBench000. Evidence: "Fixing a dead power bank" (fict0000001); "Making a test lead set" (fict0000002); "Building a crystal set" (fict0000003).

Title frame "[-ing word] a […]", the same frame once topic words are masked, seen in 3 of 4 titles on UCfictionalDraftBench001. Evidence: "Sanding a rough board" (fict0000011); "Gluing a loose joint" (fict0000012); "Planing a warped top" (fict0000013).

Phrase "[-ing word] a […]", seen in 2 of 2 channels.

#### Follows a measured pattern

No clear pattern.

#### Ways to stand apart

Not measured: directions. An agent writes 2 or 3, and this command does not.

For a deeper check of your own channel against repetition, Unslop is a separate tool.
```

JSON from the pure function, so a test can read it without parsing the Markdown. One object per draft, in order:

```
{
  drafts: [{
    title: string,
    kind: { nearDuplicate: "measured", frames: "measured", phrases: "measured", traits: "measured", directions: "judgment" },
    overlap: boolean,
    nearDuplicate?: { percent: number, threshold: number, provisional?: true, videoId: string, title: string, channelId: string },
    frames: [{ channelId: string, pattern: string, seen: number, of: number, evidence: [{ videoId: string, title: string }] }],
    phrases: [{ pattern: string, seen: number, of: number }],
    traits: [{ channelId: string, id: string, label: string, top: [number, number], rest: [number, number] }],
    traitsNotMeasured: string[],
    directions: string[],
    directionsNotMeasured?: string
  }]
}
```

`overlap` is false only when part 1 is the no-overlap sentence. The Markdown for that part is that sentence and no percentage. `nearDuplicate.percent` is the integer percentage. `provisional` follows decision 8.

## Illustration

Two fictional breakdowns. Channel `UCfictionalDraftBench000`, eight long-form titles:

| video id | title |
| --- | --- |
| fict0000001 | Fixing a dead power bank |
| fict0000002 | Making a test lead set |
| fict0000003 | Building a crystal set |
| fict0000004 | Why glass cracks in winter |
| fict0000005 | A short note on wax |
| fict0000006 | Maps of the old yard |
| fict0000007 | Quiet hours at the bench |
| fict0000008 | The second fictional tape |

The only reported frame is `[-ing word] a […]`, on fict0000001, fict0000002 and fict0000003. 3 of 8. No content word is in 3 or more titles, so none is kept. No word is a proper noun. "Why glass cracks in winter" masks to `why […] in […]`, which is not a frame.

`titleTraitsMoreCommon` on this channel, copied, not recomputed here:

| id | top | rest |
| --- | --- | --- |
| number | 4 of 5 | 6 of 22 |
| you | 4 of 5 | 2 of 22 |

Channel `UCfictionalDraftBench001`, four long-form titles:

| video id | title |
| --- | --- |
| fict0000011 | Sanding a rough board |
| fict0000012 | Gluing a loose joint |
| fict0000013 | Planing a warped top |
| fict0000014 | Where the river bends |

The only reported frame is the same pattern, on the first three. 3 of 4. `titleTraitsMoreCommon` is `[]`. Top vs rest was measured and no title trait was reported. The field is present.

Draft `Winding a coil form`. Masked against either channel: `[-ing word] a […]`. Content tokens `winding`, `coil`, `form`. The highest similarity is 0%, so there is no near-duplicate line. Frame lines for both channels, each listing every video in that frame (decision 9's recommendation; three videos, so option B would list the same three). The phrase line is `seen in 2 of 2 channels` and does not repeat those titles. The draft has neither stored trait. Part 2 is `No clear pattern.` No directions were supplied.

Draft `Fixing a dead power bank`. Similarity 100% to fict0000001. The line names 100%, the threshold 70%, `(provisional)` under decision 8, and that video. The same frame lines and the same phrase line are also printed. `overlap` is true.

Draft `Notes on garden wax`. The mask is `[…] on […]`, which is not a reported frame. Highest similarity 33%, to fict0000005 (`notes`, `garden`, `wax` against `short`, `note`, `wax` share `wax` only; 1 of 3 rounds to 33). Below 70. Part 1 is exactly `No overlap found with the channels you broke down`.

Draft `3 coils on your bench`. Similarity 33% to fict0000007 (`bench` only; `your` is a stopword and is not a similarity token). No frame. Part 1 is the no-overlap sentence. Part 2, from the first channel only:

`Contains a number: seen in 4 of 5 top videos vs 6 of 22 others · more common among top videos (provisional)`

`Addresses the viewer ("you"): seen in 4 of 5 top videos vs 2 of 22 others · more common among top videos (provisional)`

The second channel adds no trait line. The two counts are not summed. The heading above those two lines is `Unbox estimate · not YouTube data.`

## Files

Implementation, in a later pull request, not this one:

- `src/signals/title-check.ts` — `checkDraftTitles`.
- `src/diff-run.ts` — read the files, call the function, print Markdown or JSON.
- `src/cli.ts` — the `diff` command and its help. `channel` stays the default.
- `src/config.ts` — the similarity threshold, under decision 1 and decision 8. The illustration's constant is `TITLE_CHECK = { similarityPercent: 70, provisional: true }`.
- `src/explain.ts` — an entry `diff`, after `video-teardown`: the three parts, the percentage and the threshold, the provisional mark if decision 8 keeps it, the frame rules it reuses, the no-overlap sentence, and that the function does not read and does not call a model.
- `src/signals/breakdown.ts` — under decision 2's recommendation, add `longFormTitles` and `titleTraitsMoreCommon` (and `titleTraitsNotMeasured` when top vs rest is not measured) to the saved object. No transcript field.
- Tests on fictional breakdown documents, including the cases below.

This pull request does not add those files. It does not change `src/`. The later pull request merges `main` first. `src/explain.ts`, `src/config.ts` and the breakdown file are where two branches collide.

`check_differentiation` is not added. The skills are not edited. They still must not write a differentiation check.

## Misleading results it must not produce

Each one is a test on a fictional breakdown. Where the expected value depends on a decision, the test asserts the maintainer's choice. Until that choice is made, that test is not written.

1. **Quiet.** `Notes on garden wax` against the illustration. Part 1 is exactly `No overlap found with the channels you broke down`. The output does not contain `safe` or `original`. It does not contain a percentage. `overlap` is false.
2. **A near-duplicate is not a clean bill.** `Fixing a dead power bank` reports 100%, fict0000001, and the threshold. The output does not say the draft is safe or original. A second fictional title `Fixing a dead power supply` against fict0000001 is 75% (`fixing`, `dead`, `power` shared; 3 of 4) and is reported at the recommended threshold of 70. `How to fix a radio` against a studied title `How to fix a kettle` is 50% (`fix` only, once `how`, `to` and `a` are removed) and is not a near-duplicate.
3. **Frame without a near-duplicate.** `Winding a coil form` matches `[-ing word] a […]` and has similarity 0. The frame line is present. The percentage line is absent. The mask is not offered as a title to fill in.
4. **Phrase across channels.** The same draft against both illustration breakdowns prints `Phrase "[-ing word] a […]", seen in 2 of 2 channels.` Against the first breakdown only, there is no phrase line. The frame line remains.
5. **Stopword-only titles.** Draft `How to` against a studied title `Why we` is 0%. Both sides have no content token. The percentage is 0, not a division by zero, and part 1 is the no-overlap sentence when no frame matches.
6. **Part 2 copies counts and stays quiet.** `3 coils on your bench` prints the two stored lines with 4 of 5, 6 of 22, and 2 of 22, each with `(provisional)`, under a heading that carries `Unbox estimate · not YouTube data`. It does not print a trait the file does not store. `Winding a coil form` does not print those lines. `No clear pattern.` is that draft's part 2, and that part does not carry `Unbox estimate · not YouTube data`, because it has no count. A document with `titleTraitsNotMeasured` set and no traits field prints that sentence and no count. Two breakdowns do not add their top counts into one fraction.
7. **Directions.** With no directions supplied, the sentence is `Not measured: directions. An agent writes 2 or 3, and this command does not.` Two supplied directions, `name the fault in your own words instead of the channel's frame` and `Keep a number in the title, and drop the shared frame.`, are printed and marked judgment. A supplied line whose words contain `Fixing a dead power bank` as a contiguous run (the same words, in that order, with nothing between them) is not printed. A supplied line `Keep fixing, and name the dead power bank in your own words` has other words between those words, so the rewrite check lets it through. A supplied line that contains `safe` or `original` as a whole word is not printed, and those words do not appear in the not-measured sentence either. One supplied direction is not padded out to 2. Four supplied directions that would otherwise pass print the first three only. The function has no model argument. A test that passes a recording caller asserts it is never called.
8. **No transcript.** A breakdown document that also carries a transcript string, segments, or a quote does not put that text in the Markdown or the JSON. The result has no transcript field.
9. **Missing input is not "no overlap".** No `--against` and an empty breakdown directory exits 2 with the no-breakdown sentence. A file that is not a breakdown exits 2. The same channel id on two paths exits 2 with `The same channel was given more than once (<id>). Give each channel once.` Stdout is empty. The no-overlap sentence is absent.
10. **Wording.** A result does not say the reference channel breaks a rule or will be penalised. It does not predict views or revenue. It does not use the label near-duplicate. The Unslop sentence is the separate-tool sentence above, on a result that exits 0, and not on exit 2. A draft `Safe way to fix a radio` against the illustration is quoted unchanged in the heading, including `Safe`. Its mask is `[…] to […] a […]`, which is not a reported frame. Its content tokens `safe`, `way`, `fix`, `radio` share no token with the illustration titles, so the percentage is 0 and part 1 is the no-overlap sentence. That sentence, the part 2 sentences, the directions sentence and the two fixed lines do not contain `safe` or `original`. A one-title fictional breakdown whose only title is `The original bench lamp` (video id `fict0000091`) and the same string as the draft reports 100% (`original`, `bench`, `lamp`; 3 of 3). The evidence line copies `The original bench lamp`. The percentage line does not add `original` or `safe`. One title is not a frame.
11. **Determinism.** The same drafts, documents and directions give the same JSON, including which tied video is named. Two studied titles at the same unrounded ratio: the lower video id is the evidence, and the lower channel id breaks a remaining tie.
12. **The draft is not added to the channel.** A draft that repeats a rare word does not create a new frame on the breakdown. Frequencies stay the channel's. The illustration's eight titles still have one frame after `Winding a coil form` is checked.

## Decisions

These are open. The docs state the requirement and leave the choice. Each recommendation is what the illustration uses. None of them is approved until the maintainer decides it. A "duyệt spec" that does not pick one of these leaves that item open, and the implementation waits on it.

1. **How string similarity becomes a percentage, and when the line is printed.** Needs the maintainer's decision. The title-forms spec says R5 uses `lcs` in `src/text.ts` to say how close a draft is to an existing title. The PRD asks for the highest similarity as a percentage, with Unbox's own threshold printed. It does not give the tokens, the fraction, or the threshold. "You" and "your" are in `STOPWORDS`, so a choice that drops stopwords does not let the word "you" raise the percentage. Part 2 still reports the `you` trait when the draft has it.
   - Option A. Tokens are `plainTokens` (`words`, lowercased). Stopwords stay. The percentage is `Math.round(100 * lcs.length / Math.max(a.length, b.length))`. When the longer list is empty, the percentage is 0. Threshold 80. The percentage line is printed only at or above 80.
   - Option B. The same fraction and the same empty rule, after tokens that are in `STOPWORDS` are removed. A side with no token left is length 0. Threshold 70. The percentage line is printed only at or above 70. `How to fix a radio` against `How to fix a kettle` is 50 and is not a line. `Fixing a dead power supply` against `Fixing a dead power bank` is 75 and is a line.
   - Option C. The measure in option B, and the highest percentage is printed even below the threshold. The no-overlap sentence is added as well when no frame and no phrase match.
   - Recommendation: B. The frame check already compares the skeleton, function words included. The percentage is the remaining words. The quiet sentence stays the whole of part 1 when nothing is found, so a percentage below the threshold is not printed beside it. The number is Unbox's own. Decision 8 marks it provisional. Calibration (#17) is what would change it.

2. **Which titles the check compares, given the file `breakdown` writes today.** Needs the maintainer's decision. R5's input is saved breakdowns. The PRD says the file holds analysis results, public titles and measurements, and that part 1 looks at any title of the channels broken down. The file on main has the selected videos' titles, not every long-form title, and it has no top-vs-rest title traits.
   - Option A. The check reads `longFormTitles` and `titleTraitsMoreCommon` as specified above. The later implementation adds those fields in `buildBreakdown` from the snapshot it already has. A file without `longFormTitles` exits 2 with `<file> has no long-form titles. Run breakdown again so the saved file includes them.` The ten selected titles are not used instead.
   - Option B. Compare the titles already on `videos[]` in today's breakdown JSON. Part 2 is `Not measured: title traits more common among top videos are not in this breakdown.` until a later change stores them. Frames are computed from those selected titles only.
   - Option C. The command also takes a channel snapshot and recomputes titles, frames and top vs rest. The saved breakdown is not enough on its own.
   - Recommendation: A. "Any title" is the title list `titleForms` already uses. Recomputing from a snapshot (C) adds an input R5 does not list. Comparing the selected ten (B) misses a frame that sits on a video outside that list.

3. **Which frame is the channel's own title frame.** Needs the maintainer's decision. R5 says the same frame once topic words are masked. The title-forms spec reports a frame at 3 titles and 15% of titles. R3's change line uses the most-used frame only when it is at least 30% of titles.
   - Option A. Any frame the title-forms rules would report for that channel's long-form titles. The draft matches when its masked main part equals the pattern. The 30% change line is not required.
   - Option B. Only the most-used frame, and only when its share is at least `TITLE_FRAMES.changeLineMinShare` (0.30).
   - Recommendation: A. R5 reuses the frames the title-forms spec already reports. The 30% rule stays the change line. A reported frame below 30% is still that channel's frame.

4. **What a phrase seen across several studied channels is.** Needs the maintainer's decision. The PRD's example sentence is "seen in 3 of 4 channels". It does not define a phrase, and it does not say whether 3 is a minimum or an example. R1 lists a cross-channel pattern when it passes in at least 2 channels.
   - Option A. A phrase is a masked frame pattern the draft matches, on at least 2 of the given breakdowns, where that pattern is a reported frame on each of those breakdowns. The line is `Phrase "<pattern>", seen in N of M channels.` M is the number of breakdowns. N is the number where the draft matches that frame. One breakdown never produces a phrase line. "Seen in 3 of 4 channels" is the shape.
   - Option B. The same, but N must be at least 3. Two breakdowns never produce a phrase line.
   - Option C. A phrase is two or more consecutive content words of the draft that also occur, in that order, in at least one title on each of at least 2 breakdowns. The frame line stays separate.
   - Recommendation: A. It does not add a second detector. Two channels is the count R1 already uses. Option C would match pairs of topic words that the frame rules were written not to call a template.

5. **Part 2 when the draft has no stored trait, and when several breakdowns disagree.** Needs the maintainer's decision. The PRD gives the count shape for traits the draft has. It does not give the sentence for a draft that has none, and it does not say how to combine channels.
   - Option A. A trait line is printed per breakdown whose stored trait the draft has, with that channel id and that breakdown's counts. Counts are not added. The field missing, or only `titleTraitsNotMeasured` set: `Not measured: title traits more common among top videos are not in this breakdown (<channel id>).` The field present and empty on every breakdown: `No trait is clearly more common among top videos.` The field present, and the draft has none of the stored traits: `No clear pattern.` A breakdown with lines does not also get the quiet sentence.
   - Option B. One pooled count, N and M summed across breakdowns.
   - Option C. Part 2 looks at the first breakdown only.
   - Recommendation: A. Principle 6's "No clear pattern" is the draft having none. A channel below the top-vs-rest minimum stays not measured, with the reason. Pooling (B) would invent a cross-channel comparison section 7 does not define.

6. **Who writes the 2 or 3 directions.** Needs the maintainer's decision. Section 8 says directions are judgment and that the agent writes them. The command has no model. The PRD says the directions are never a rewritten title, and this issue says the output never says "safe" or "original".
   - Option A. The function prints directions only when the caller supplied them. It writes none of its own. Zero supplied: `Not measured: directions. An agent writes 2 or 3, and this command does not.` The printed set is the supplied lines, in order, only when 2 or 3 of them pass the checks below. Fewer than 2 pass: the same not-measured sentence, and no direction is printed. More than 3 pass: the first 3 that pass. A line fails when it is empty after trim, when it contains a banned word from the Wording section as a whole word (or the phrases `viral score`, `what works`, `copy what works`), or when its `words()`, compared lowercased, contain as a contiguous run the draft's `words()` or the `words()` of a title named in part 1. A contiguous run is those words in that order with nothing between them. A gap does not fail: other words between them are not a rewritten title. The failing line is not echoed. The ban on a direction does not apply to a draft title or an evidence title, which are copied as given.
   - Option B. The function fills up to 3 fixed sentences from the findings, marked judgment, with no caller and no model. The sentences name the masked pattern and the trait labels. They do not contain the draft or a matched title.
   - Recommendation: A. The agent writes the direction. Code checks the cap and the ban. Option B would have code write a judgment the PRD gives only as an example of the shape.

7. **Repeated titles and breakdowns, and which file is the last breakdown.** Needs the maintainer's decision. The PRD's input is one or more draft titles and one or more saved breakdowns. The surfaces line shows one `--title` and an optional `--against`. It says the last breakdown is the default. It does not say how "last" is chosen.
   - Option A. `--title` and `--against` repeat. No `--against`: the newest `*.json` under `<cache dir>/breakdowns/` by mtime, and that file only. No such file: exit 2 with `No breakdown found. Run unbox-channel breakdown --from <snapshot.json> first, or give --against <breakdown.json>.` The same channel id twice: exit 2 with `The same channel was given more than once (<id>). Give each channel once.` Empty `--title`: exit 2 with `--title needs a title.`
   - Option B. One `--title` and at most one `--against`. A repeated flag exits 2 with an English error. The last-breakdown default is the same newest file.
   - Recommendation: A. One or more is the PRD's input. Repeating a flag is how `channel` already takes several `--from` files. The newest file is the rule `share` already uses. There is no new pointer file.

8. **Whether the similarity threshold is marked provisional.** Needs the maintainer's decision. Principle 4 marks a label or a level before calibration. The frame thresholds and the "at least 2 channels" count are already on main. The similarity percentage is not.
   - Option A. The percentage line includes `(provisional)` next to the threshold. `explain diff` says the threshold stays provisional until calibration (#17). Frame lines and phrase lines do not gain a new mark.
   - Option B. The threshold is printed as a bare number, with no provisional mark.
   - Recommendation: A. The number is not in the PRD and has not been calibrated. The mark sits on the threshold. The line does not add the label near-duplicate, and it does not say safe or original.

9. **How many evidence videos a frame line lists.** Needs the maintainer's decision. A frame line says `seen in N of M titles` and then lists videos. The PRD does not cap that list. The transcript quote cap does not apply: a public title only identifies a video. The near-duplicate line already names one video.
   - Option A. Every video in that frame, in title-list order. No cap. The count stays `seen in N of M titles`.
   - Option B. The first 5 in title-list order. The count still uses the full N and M.
   - Recommendation: A. The count is the evidence, and the titles are how a reader checks N. Cutting the list hides videos that make up N. The illustration's frame has three videos, so both options list the same three. A test with six videos in one frame is written only after this choice.
