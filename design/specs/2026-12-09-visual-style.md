# Spec: visual style from preview frames

- Issue: [#29](https://github.com/udify-hq/unbox-channel/issues/29)
- PRD: [R6](../../docs/PRD.md) (visual style in the video teardown and the breakdown, from public preview frames); [R4](../../docs/PRD.md) (the visual-style row of the video teardown); [R3](../../docs/PRD.md) (a visual pattern may be a keep line or a change line); principles 1, 2, 3, 5, 6, 7 and 8; section 8 (picture changes, colour, brightness and the share of frames with large text are measured; footage type, framing and what on-screen text does are judgment); section 9 (a storyboard with frames at most 10 seconds apart, for 6 of the 10 breakdown videos; the video teardown's median uses 5 other videos); section 11 (preview frames stored 7 days; reports never contain images read from YouTube; a refusal stops the read); section 14 items 7 and 16. The keep floor (at least half) and the recurrence levels are section 9 and the approved breakdown spec. This spec does not retune them.
- Already on main, and not redefined here: `unbox-channel video` measures hook, structure and pace (`src/signals/video-teardown.ts`, `VIDEO_TEARDOWN.hookSeconds` 30, `VIDEO_TEARDOWN.minCompared` 5). It does not read `frames`. The R4 spec file is `design/specs/2026-12-09-video-teardown.md` at `46eecb5` on PR #96. That file is not on main. The command on main follows it and leaves visual style out. `buildBreakdown` (`design/specs/2026-12-08-breakdown-keep-change.md`) does not read preview frames. Its keep floor, its recurrence on keep lines only, and its change-row floor of half where a row has no percent of its own, stay. The storyboard reader (`src/ingest/storyboard.ts`, `src/ingest/enrich.ts`) parses a public storyboard spec from `i.ytimg.com` or `i<digits>.ytimg.com`, hashes each frame, and does not keep the picture. A flat frame (spread under 6) is the empty hash. The sheet cap on that path is 12 (`maxSheetsPerVideo` default). Thumbnail measures (`src/signals/thumbnail-measure.ts`, `THUMBNAILS`) stay the thumbnail signal. `selectQuotes` and the breakdown's empty quotes stay.
- Not this spec: hook, structure, pace, quotes, and the late-turn sentence. An MCP tool, including `teardown_video`. A change to `skills/video-teardown/` or `skills/channel-breakdown/`. The HTML report, the share card, and the chat summary (R8), except the rule that no report contains image data. `--mine` (R9). Next video ideas (R7). The differentiation check (R5). Comment themes (R10). A new thumbnail trait (R11). Making `video` or `breakdown` the default. A browser extension. A video or audio download, a sign-in, a faked token, or a proxy. A version bump. README, ROADMAP.md, docs/PRD.md, and `package.json` (0.2.0).
- Status: waiting for the maintainer. Pipeline mode is `grok`. AGENTS.md says the maintainer approves a spec by commenting "duyệt spec" on the pull request. The maintainer asked, for this spec, that approval be given in chat and that a "duyệt spec" comment on the pull request not be posted and not count. The decisions below are open. The illustration uses the recommendations. None of them is approved until the maintainer picks it in chat. An approval that does not pick one of these leaves that item open, and the implementation waits on it.

This pull request adds this file only. It does not add a command and it does not read a frame. Approving it does not close #29.

## Preview frames

Public storyboard frames only. They are the sheets YouTube serves for the player's seek bar: one public image (WebP, sometimes JPEG) from `i.ytimg.com` or `i<digits>.ytimg.com`, a grid of small frames a few seconds apart. The watch page's storyboard spec is the only source. No video file, no audio, no thumbnail used as a stand-in for a missing storyboard, no frame from any other host.

The sheet bytes are cached on this machine for 7 days (principle 8, section 14 item 7), under `<cache dir>/frames/`. A second run within 7 days reads the sheets from that cache and does not request them again. Files older than 7 days are deleted when the cache is next used. The clock is passed in. The pure function does not read it.

No image data in a report, and none in a file outside that cache. Markdown, JSON on stdout, the saved video-teardown file, the saved breakdown file, the HTML report, the share card, and any snapshot the command writes hold numbers, labels, video ids, and public titles. They do not hold sheet bytes, a decoded pixel buffer, a `data:image` URL, an `i.ytimg.com` URL, or a base64 image. The hash JSON the reader already stores under the text cache is hashes, not the picture. This spec does not put sheet bytes into it. Fixtures do not contain a real sheet. Tests build pixels or sheet bytes in the test.

The agent sees frames in memory, from that cache only. The path is decision 1. Under the recommendation, this issue's functions and commands never return pixels. A later skill may open the cache in the agent's process, hold the picture in memory, and pass labels. It does not write a copy.

## What is measured

One video's visual style is a section of the video teardown. The same measurements, counted across the breakdown's selected videos, are keep lines and change lines. Compared with that channel's videos already analysed: each number next to the median. That median is not the views usual-level ratio.

| Part | Computed by code (`measured`) | Agent judgment (`judgment`) |
| --- | --- | --- |
| Editing pace | Picture changes per minute, from changes between consecutive preview frames, per section (hook, body, ending). Labelled "estimated from preview frames". A lower bound | No |
| Footage type | The count of labels | Share of labelled frames that look like stock, animation, an AI-generated look, screen recording, talking head, maps, or text cards. The agent labels. Code counts |
| Framing | The count of labels | Close-up, wide shot, or a layout: split screen, picture-in-picture, full-screen text |
| On-screen text | Share of frames with large text, from contrast and edge patterns | What the text does: title card, caption, or label |
| Colour and brightness | Dominant colours, brightness and contrast per section; share of near-black frames | No |
| Against the channel | Each of those numbers next to the median of the channel's videos already analysed | No |

Footage labels, in the issue's list: `stock`, `animation`, `ai-generated look`, `screen recording`, `talking head`, `maps`, `text cards`. The PRD's "animation or illustration" is `animation`. The PRD's "AI-generated images" is `ai-generated look`. Framing labels: `close-up`, `wide shot`, `split screen`, `picture-in-picture`, `full-screen text`. Text-role labels: `title card`, `caption`, `label`. A label outside its list is dropped. The function does not invent a label, merge two labels, or read the words on a card.

"AI-generated" is a look. The line says so. It is never a claim about how the video was made.

The same input gives the same JSON. No network, no clock, no model, no cache, no browser, inside the function. A judgment never changes a measured number (principle 2).

## The pure function

`buildVisualStyle(input)` in `src/signals/visual-style.ts`.

`input` for one video:

```
{
  videoId?: string,
  title?: string,
  channelId?: string,
  durationSeconds?: number,
  intervalSeconds?: number,
  hashes?: string[],
  frames?: [{
    index: number,
    brightness?: number,
    contrast?: number,
    textShare?: number,
    nearBlack?: boolean,
    hues?: { name: string, share: number }[]
  }],
  labels?: [{ index: number, footage?: string, framing?: string, textRole?: string }],
  beats?: [{ name: string, startSeconds: number | null }],
  priors?: [{ videoId: string, numbers: Record<string, number> }]
}
```

`hashes[i]` is the hash of frame `i`, in time order. The empty string is the flat frame `hashSheet` already returns. `intervalSeconds` is the gap the storyboard states. It is used only when it is a finite number greater than 0. `frames` carries numbers already measured from pixels. The function does not accept image bytes, a sheet URL, or a pixel buffer. A field that arrives only as bytes cannot appear in the output.

`labels` are the frames the agent looked at (decision 10). Each `index` refers to `hashes`. An index that is not an integer in range is dropped. `beats` are the beats the video teardown already kept. This function does not name a beat.

`priors` are numbers from earlier visual-style results. No hashes, no labels, no image. A prior whose `videoId` equals this video is ignored.

`title` is copied through to identify the video. It is not a description of the picture.

For the breakdown, `buildVisualLines(input)` takes one entry per selected video, in the selection order, plus that video's status when visual style was not measured. It counts. It does not read a transcript and it does not change a title line, a thumbnail line, or a catchphrase line.

## Editing pace

A picture change is decision 3. Under the recommendation, two consecutive hashes that differ are one change. A flat frame (the empty hash) followed by any other hash, or the reverse, is a change. Two identical hashes are not. The function does not set a bit distance and does not retune the flat-frame spread.

A change counts only when both frames of the pair lie in the section. A section of n frames has at most n−1 changes. The pair that crosses from the last frame of the previous section into the first frame of this section is not a change in this section. The pace is that count divided by the minutes from the first frame of the section to the last. The JSON stores the unrounded division. One frame, or a zero span, has no pace: `Not measured: editing pace for <section>. The section has fewer than two frames.`

Every printed pace says it is estimated from preview frames and that it is a lower bound. A cut shorter than the frame gap is not seen. The words are `estimated from preview frames` and `lower bound`.

Which frames fall in hook, body, and ending is decision 5. Under the recommendation:

- Frame time is `index * intervalSeconds`, with index 0 the first kept frame. This is the storyboard's own spacing. It is not estimated from word count.
- The hook is the frames whose time is strictly below `VIDEO_TEARDOWN.hookSeconds` (30). A time of exactly 30 is outside. The 30 is the number R4 states. It is not a new threshold.
- Body and ending use the read `startSeconds` of the beats named `body` and `ending`. A beat with no finite `startSeconds` does not place frames. An estimated word-count time is not a read time and does not place frames. That section says `Not measured: editing pace for <section>. The section has no read time.`
- Where a placed section ends is the next placed section's start, or `durationSeconds` when that is a finite number greater than 0 and this is the last placed section. Frames at or after the end are outside.

The gate on spacing is decision 2. Under the recommendation, when `intervalSeconds` is greater than 10, or any gap between consecutive kept frames is greater than 10 seconds, the whole visual style of that video is not measured. The sentence is `Not measured: visual style. The preview frames are more than 10 seconds apart.` No pace is invented. The 10 is the number section 9 proposes. `explain` prints it. It is not a calibrated threshold and it has no provisional mark. Changing it is a new spec.

No storyboard, no interval, or no hashes: `Not measured: visual style. This video has no storyboard.`

## Footage, framing, and on-screen text

Decision 10 is which frames the agent labels, and what a share divides by. Under the recommendation, the caller passes the frames it looked at. A few frames is that list. The share of a footage label is how many of those labelled frames carry it, divided by how many frames were labelled. The line says `of the frames labelled`, with the count. An unlabelled frame is not counted as another type. With no labels, footage type, framing, and what the text does each say `Not measured: <part>. No frames were labelled.` The measured pace, text share, colour, and brightness are still printed.

Large text is decision 6. Under the recommendation, a frame has large text when its `textShare` is at least the thumbnail signal's `THUMBNAILS.textLarge`. The share of frames is how many frames in the section meet it, divided by the frames in the section. The line says `large text (estimated)`, because the number comes from contrast and edges and is not read text. The words on the card are not printed.

What the text does is the text-role label, judgment, counted the same way as footage.

## Colour and brightness

Decision 6. Under the recommendation, brightness, contrast, and hue buckets are the thumbnail measures, computed per frame before this function runs and passed in as numbers. This function does not decode a picture. For each placed section it reports mean brightness, mean contrast, the up to 2 dominant hue names by the sum of their pixel shares, and the share of frames with `nearBlack`. `nearBlack` uses the thumbnail measure's dark bucket. The report does not call that share a thumbnail trait and does not run the top-vs-rest test.

A section with no frame numbers says `Not measured: colour and brightness for <section>. No frame measurement.`

## Against the channel

Section 9's video-teardown floor, already on main: the median uses `priors` only, not this video. Fewer than 5 priors that remain: the video's numbers are printed and no median is. The sentence is `Not measured: comparison with the channel. Fewer than 5 other videos of this channel have analysis results.` No channel id: `Not measured: comparison with the channel. No channel id.`

When at least 5 priors remain, each numeric field gets a median when at least 5 of those priors have that field as a finite number. The median is `median` in `src/stats.ts`, stored unrounded. A field fewer than 5 priors have is printed without a median. The median is a median of these numbers. It does not carry `Unbox estimate · not YouTube data`. The pace line still carries `estimated from preview frames`.

## Breakdown lines

Section 9. Visual lines need a usable storyboard on enough of the selected videos. Decision 7 is that count when the selection is not 10. Under the recommendation, the floor is 6 videos whose visual style was measured, whatever the selection size. A list of 4 never meets it. Below the floor, every visual line says not measured, with each selected video's status. The sentence names the count: `Not measured: visual style. Storyboards for 5 of 10 selected videos. 6 needed.` Title lines, thumbnail lines, and transcript lines are not visual lines. They can still appear. A transcript that failed does not, by itself, fail visual style. A refusal that already stopped the command does not start the frame read (section 11).

M for a visual line is the videos whose visual style was measured. The line says `seen in N of M videos`.

A keep line is a footage label, a framing label, or a text-role label present on at least half of those videos (section 9). A video has the label when at least one of its labelled frames carries it. Below half, the label is not shown. Recurrence follows the approved breakdown table, unrounded, and is printed `seen in N of M videos · recurrence high (provisional)`. The mark stays until calibration. This spec does not add a way to turn it off. Kind is `judgment`. The example "text card at each section start, seen in 7 of 9" shows the sentence shape. Decision 8 says whether "at each section start" is its own rule. Under the recommendation, it is not. The line uses the label and the count.

A change line is decision 8. Under the recommendation:

- A framing label on at least half of M is a reused layout. Kind `judgment`. The count is measured.
- One dominant hue name on at least half of M is a reused colour scheme. Kind `measured`.
- Below half, the row is not shown. One video is not a reused scheme.

Policy section: Generic or Repetitive Content. Evidence level: `creators' reports`. The fixed sentence is the breakdown's: `If your channel copies this, it will look like <the pattern>.` The line does not say the reference channel breaks a rule or will be penalised. Change lines do not carry a recurrence level. That matches the approved breakdown spec. Pace, brightness, and contrast are numbers on the video section. They are not keep lines and not change lines. The PRD's examples of a visual pattern are a text card and a reused layout or colour scheme. A framing change line is independent of the approved breakdown's `layout` row (distinctive thumbnail style). A framing label does not fill `layout`. A `layout` value does not fill the visual change line.

When the floor is met and no visual keep line is shown, the visual keep part adds nothing. It does not replace `No clear pattern.` When no visual change line is shown, it does not replace `No change line.`

Characters, mascots, art style, logo, and palette stay the caller-supplied `signature` labels from the approved breakdown spec. Decision 9. Under the recommendation, this issue does not label them from frames. The sentence that says this breakdown does not read preview frames is no longer true once the command reads frames, so the implementation replaces it. With no `signature` labels, the sentence is `Not measured: characters, mascots, art style, logo and palette. No signature labels were supplied. Visual style does not label them.` A `signature` value still omits that sentence, as the approved spec already does. Visual-style labels are not copied into `signature`.

## The reads

`video` and `breakdown` read storyboards for the videos they already handle. `video` reads the one video. `breakdown` reads the selected ids only, in the printed order. `sampleVideos` is not used. A video outside that set is not read.

The read uses the existing storyboard parser and the existing image fetcher. Requests stay paced. A `Refused` stops the walk. Nothing is retried. Sheets not yet read are `Not measured: visual style. YouTube stopped answering.` A missing storyboard spec on a page that was read is `Not measured: visual style. This video has no storyboard.` That is not a refusal.

Sheet bytes are written only under `<cache dir>/frames/`. The command decodes a sheet in memory, measures the numbers decision 6 names, and does not write the decoded buffer. The pure function then sees numbers and labels.

`--confirm` on `video` already exits before a fetch. The storyboard read is a fetch and does not run. A transcript file or a paste is not a storyboard. `--confirm` on `breakdown` already exits before the transcript read. The frame read does not run on that path. Without `--confirm`, the frame walk starts only after the transcript walk has finished. It does not start when that walk stopped on a refusal.

Progress, one line per video as its sheets finish, including a video taken from the frame cache: `Read preview frames 4 of 10`. The second number is 1 for `video` and the size of the selection for `breakdown`.

Decision 4 is how many sheets are read when a finer level would pass the 10-second gate and a coarser level fits in 12 sheets. Under the recommendation, the command does not raise the cap of 12. It does not sample sheets so that the gap exceeds 10 seconds and then report a pace. If every level that fits in 12 sheets is more than 10 seconds apart, the video is not measured, with the spacing sentence. If a level with an interval of at most 10 seconds fits in 12 sheets, that level is read in full.

No video id: the R4 counts still run, and visual style is `Not measured: visual style. This video has no storyboard.`

## Saved files and reports

The video-teardown JSON already saved under `<cache dir>/video-teardowns/<channel id>/<video id>.json` gains the visual numbers. It still holds no transcript, no quote text, and no image. It stays until the next run of that video overwrites it. It is an analysis result. The 7-day rule does not delete it. The 7-day rule deletes sheet files.

The breakdown JSON gains the visual lines on the keep and change arrays. It still holds no transcript and no image. Quotes on those lines stay empty.

The frame cache is the only directory this issue's commands write image bytes into.

## Output

The video command prints the R4 sections as it does today, then a `Visual style` section. `--json` adds a `visual` object. The breakdown command prints visual keep lines inside Keep and visual change lines inside Change to stand apart.

The illustration uses the recommendations. Where a decision goes another way, the illustration is wrong on that point and the test follows the decision.

One video, fictional id `fict0000001`, duration 60 seconds, interval 5 seconds, 12 hashes alternating two values, so every pair of neighbours differs. Hook frames are the six with time 0, 5, 10, 15, 20 and 25. Five changes between those six, over 25 seconds, is 12 per minute. The hook pace line is `12 picture changes per minute, estimated from preview frames, a lower bound`. Body has a read start at 30. Ending has none, so body runs to the duration. Body frames are the six with time 30, 35, 40, 45, 50 and 55. Five changes between those six, over 25 seconds, is 12 per minute. The pair from 25 to 30 has one frame in the hook and one in the body, so it is in neither pace. Counting it in the body would be 6 changes over 25 seconds, 14.4 per minute, and that is the wrong number. Ending: `Not measured: editing pace for ending. The section has no read time.` Four other saved results exist, so there is no median. Labels are absent: `Not measured: footage type. No frames were labelled.` The same sentence is used for framing and for what the text does, with the part name. No image field is present.

A breakdown of 10 selected videos, 9 with a measured storyboard, the label `text cards` on 7 of those 9, no framing label and no hue at half: Keep includes `Text cards, seen in 7 of 9 videos · recurrence medium (provisional)`, kind `judgment`. 7/9 is below 0.80, so the level is medium. Change has no visual line. The signature sentence is the replacement under decision 9's recommendation.

## Wording

Correlation. `seen in N of M videos` on a breakdown line. The pace label is the R6 label, `estimated from preview frames`, plus `lower bound`. Footage, framing, and text role say `judgment`. Colour, brightness, contrast, large text, and pace say `measured`. Large text also says `estimated`. `ai-generated look` is a look.

None of these lines uses `clone`, `copy what works`, `viral score`, `safe`, `guaranteed`, `secret`, `formula`, or `makes`. None predicts views or revenue. None carries `Unbox estimate · not YouTube data`. A keep line carries `provisional` on its recurrence. A change line carries the policy section and `creators' reports`.

On-screen words are not quoted. A public title may appear, to identify a video.

## Files

This pull request does not add these files. The implementation does, after the maintainer picks the open decisions.

`src/signals/visual-style.ts` (the pure functions), `src/ingest/frame-cache.ts` (sheet bytes, 7-day expiry), the storyboard read on `video` and `breakdown`, `src/config.ts` (`VISUAL_STYLE`, the proposed 10 seconds, the floor of 6, `cacheDays` 7), `src/explain.ts` (an entry `visual-style`). README "Your data" lists the storyboard host `i.ytimg.com` and the frame cache: sheets from that host are kept in the local cache for 7 days, and only numbers and labels reach a report. The sentence that later versions will cache public preview frames is removed there. Tests live under `test/` and use fictional frames.

`src/signals/video-teardown.ts` stays the hook, structure, and pace function. It still does not read frames.

## Tests the implementation adds

Each one is on fictional frames built in the test. No real storyboard, no real video id, no image file committed. Where the expected value depends on a decision, the test asserts the maintainer's choice. Until that choice is made, that test is not written.

1. **Quiet.** Twelve identical generated frames, interval 5 seconds, no labels. The hook pace is 0 and the line contains `estimated from preview frames` and `lower bound`. Footage type, framing, and what the text does each say no frames were labelled. No visual keep line. No visual change line. No recurrence on an absent line. No banned word.
2. **No storyboard.** `hashes` absent. The section is `Not measured: visual style. This video has no storyboard.` No pace number. On a breakdown where that is the only gap that leaves the measured count under the floor, the not-measured sentence names each video's status.
3. **No image in any report output.** A run that measured fictional frames writes Markdown, JSON, the saved video-teardown file, and the saved breakdown file with no `data:image`, no JPEG, PNG, or WebP magic bytes, no base64 block over 200 characters, and no `i.ytimg.com` URL. Every file the command writes outside `<cache dir>/frames/` fails that same check. The sheet bytes exist only under that cache.
4. **Frames more than 10 seconds apart.** Under decision 2's recommendation, interval 11 seconds is the spacing sentence, and there is no pace. Interval 10 is still measured.
5. **A lower bound.** Alternating generated frames at 5 seconds, as in the illustration, report 12 per minute for the hook and 12 per minute for the body, with the estimate label. The body does not count the pair that crosses in from the hook. The number is the changes between frames that are both in the section. It is not a count of cuts inside the gap.
6. **Judgment is counted and labelled.** `text cards` on 7 of 9 measured videos is the keep line in the illustration, kind `judgment`, recurrence medium, with `(provisional)`. 8 of 10 is high. 4 of 9 is not shown. `ai-generated look` on a labelled frame is worded as a look. The line does not say the video was produced by a model. With no labels, the measured pace remains.
7. **The function never sees a picture.** The input has no byte field. A recording writer is not called. The function does not import `src/ingest/`.
8. **Cache expiry.** A generated sheet older than 7 days is deleted when the cache is next used. A newer generated sheet is kept. The test passes `now`.
9. **Determinism.** The same hashes, frame numbers, and labels give the same JSON.
10. **Median.** Four other videos: no median, and the video's own pace is still printed. Five other videos with a hook pace: the median is present, and this video's id is not among them.
11. **A refusal stops the read.** A `Refused` on the second selected video does not fetch the third sheet. Nothing is retried.

## Decisions

These are open. The docs state the requirement and leave the choice. Each recommendation is what the illustration uses. None of them is approved until the maintainer decides it.

Public storyboard frames only, the 7-day cache, and no image data in a report or in a file outside the cache are not in this list. They are settled above. So is the rule that the pure function computes the numbers and the agent only supplies labels.

1. **How the agent sees frames in memory.** Needs the maintainer's decision. The issue asks for that path. The PRD says the agent looks at a few frames in memory and labels them. It does not say what carries the pixels.
   - Option A. Sheet bytes exist only in the 7-day frame cache. `buildVisualStyle` and both commands accept labels and numbers. They do not return pixels on stdout, in JSON, in a saved file, or from an MCP tool. A later skill may read the cache in the agent's process and pass labels. It does not write a copy. Without labels, the judgment rows are not measured and the measured rows are still printed.
   - Option B. `video --json` includes the decoded frames so the agent sees them in the tool result. The report renderer strips them before it writes.
   - Option C. The command writes a folder of sample frames next to the report. The agent opens that folder.
   - Recommendation: A. Option B puts image data in an output. Option C is a file outside the cache. The measured numbers do not need a model.

2. **The 10-second gate.** Needs the maintainer's decision. Section 9 and the R6 wording say frames more than 10 seconds apart are not measured. Both mark 10 as proposed.
   - Option A. Use 10 seconds. `explain` prints it. It is not a calibrated threshold and it has no provisional mark. A wider gap is `Not measured: visual style. The preview frames are more than 10 seconds apart.`
   - Option B. Do not apply a gap rule until calibration sets one. Any storyboard with at least two frames is measured, and the pace label still says the pace is a lower bound.
   - Recommendation: A. The table states the gate. Leaving it unset would report a pace from frames too far apart to support the number.

3. **What a picture change is.** Needs the maintainer's decision. The PRD says changes between consecutive preview frames. It does not say how different two frames must be.
   - Option A. Any difference between consecutive hashes, including a change to or from the empty hash `hashSheet` already uses for a flat frame. Both frames of the pair are in the section. Pace is that count divided by the minutes from the first frame of the section to the last. No new distance.
   - Option B. A Hamming distance above a new constant.
   - Option C. A mean-luma difference above a new constant.
   - Recommendation: A. The hash is already computed. A new distance would be a threshold the PRD does not state.

4. **How many sheets are read.** Needs the maintainer's decision. The reader on main takes at most 12 sheets and may sample them across the video. Sampling can push the gap past 10 seconds. This decision matters if decision 2 is option A. If decision 2 is option B, the command keeps today's sheet cap and may sample.
   - Option A. Raise the cap until a level with an interval of at most 10 seconds is read in full.
   - Option B. Keep 12, sample when a level needs more, and still report a pace when the sampled gap exceeds 10 seconds.
   - Option C. Keep 12. Read a level in full only when its interval is at most 10 seconds and its sheets fit. Otherwise the video is not measured, with the spacing sentence. Do not sample past the gate and then report a pace.
   - Recommendation: C. The gate is about the frames that are used. Option A is a larger request budget than the reader on main. Option B reports a pace the gate excludes.

5. **Which frames are hook, body, and ending.** Needs the maintainer's decision. R6 asks for pace per those sections. R4 places body and ending from beats, and an estimated time is labelled `estimated from word count`.
   - Option A. Hook frames are those with storyboard time strictly below 30. Body and ending use a finite read `startSeconds` only. An estimated time does not place a frame. A section with no read time is not measured.
   - Option B. Also place body and ending from the estimated word-count time, and label that pace `estimated from word count` as well as `estimated from preview frames`.
   - Recommendation: A. Frame time is already a read time from the storyboard. Mixing in a word-count estimate would put one estimate on top of another. The hook does not need a beat.

6. **How large text, brightness, contrast, dominant colour, and near-black are computed.** Needs the maintainer's decision. The PRD names contrast and edge patterns for large text, and dominant colours, brightness, contrast, and the share of near-black frames. It does not set the cutoffs.
   - Option A. Reuse the thumbnail measures already on main (`textShare`, brightness, contrast, hue buckets, the dark bucket). A frame has large text at `THUMBNAILS.textLarge`. The function receives those numbers. It does not decode a picture and it does not run the thumbnail top-vs-rest test. The line says `large text (estimated)`.
   - Option B. Define a new cutoff set in `VISUAL_STYLE` and do not call the thumbnail measures.
   - Recommendation: A. The words already have a tested meaning. A second cutoff would be a new threshold the PRD does not state.

7. **The storyboard floor when the selection is not 10.** Needs the maintainer's decision. Section 9 says a storyboard for 6 of the 10 breakdown videos. `--more` can make a longer list. A short channel can make a shorter one.
   - Option A. At least 6 videos with a measured visual style, whatever the selection size. A list of 4 never meets it. A list of 20 still needs 6.
   - Option B. At least 6, and at least 60% of the selected videos.
   - Option C. At least 60% of the selected videos. A list of 4 with 4 measured meets it.
   - Recommendation: A. The table states a count of 6. The approved transcript floor uses that same shape. A short list stays not measured until 6 storyboards exist.

8. **What a reused layout or colour scheme is, and the text-card example.** Needs the maintainer's decision. The PRD gives the change line a policy and an evidence level, and it gives one keep example, "text card at each section start, seen in 7 of 9". It does not define "reused" or "at each section start".
   - Option A. A framing label, or one dominant hue name, on at least half of the videos with a measured visual style, is one change line. A footage or text-role label at that half is a keep line. There is no separate "section start" rule. The example shows the sentence shape.
   - Option B. Option A, and `text cards` is a keep line only when the label is also on the first frame of each placed section.
   - Option C. Print the counts on the video section only. Do not add a keep line or a change line until a percent is written into the PRD.
   - Recommendation: A. Half is the floor the approved breakdown spec already uses for a change row with no percent of its own, and it is section 9's keep floor. Option B adds a position rule the table does not state.

9. **Characters, mascots, art style, logo, and palette.** Needs the maintainer's decision. The R3 signature row says the agent looks at thumbnails and preview frames. The approved breakdown spec counts `signature` only when the caller supplies it. Issue #29's goal lists the R6 rows. It does not list that signature row.
   - Option A. Do not label them from frames. Keep the caller-supplied `signature` path. Replace the sentence that says this breakdown does not read preview frames, as Saved files and the breakdown section describe.
   - Option B. The agent also labels those signature elements from frames, and code counts them into what not to copy.
   - Recommendation: A. Option B would define a character detector the issue does not state. The approved path already counts a label the caller supplies.

10. **Which frames the agent labels, and what a share divides by.** Needs the maintainer's decision. The PRD says the agent looks at a few frames, and it says a share of frames.
    - Option A. The caller passes the frames it labelled, each with its index. The share divides by the labelled frames. The line says `of the frames labelled`. An unlabelled frame is left out of that share. With no labels, the judgment rows are not measured.
    - Option B. The command picks three indexes (first, middle, last). Only those may be labelled. The share divides by 3.
    - Option C. Every frame is labelled. The share divides by all frames.
    - Recommendation: A. The PRD says a few frames. It does not fix the count at three, and it does not require every frame.
