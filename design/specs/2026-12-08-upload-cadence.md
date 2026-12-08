# Spec: upload cadence and first upload

- Issue: #4
- PRD: R1 (First upload, Cadence), the R1 input table (exact dates with and without a key), section 9 (cadence minimum: 10 videos with exact dates), principles 1, 3 and 5, section 8 (dates and cadence are measured by code)
- Notion PRD (fetched 2026-12-08, edited 2026-12-07) uses the same two rows: "Ngày đăng đầu" / "Nhịp đăng", and the same minimum. It adds no formula.
- Already approved, and not changed by this spec: [HTML report](2026-12-07-html-report.md) (the cadence key figure), [inflection point](2026-12-07-inflection-point.md) (upload gap before and after), [length](2026-12-07-top-vs-rest-and-length.md) (what a period is for length), [usual level](2026-12-07-usual-level-ratio.md) (which videos are long-form)
- Status: waiting for the maintainer. The four answers in Decisions were agreed in chat on 2026-12-08 and are written into this file. Chat agreement is not approval. Approved only by a comment "duyệt spec" on the pull request that adds this file.

## What is measured

Two R1 rows, both measured by code, neither of them agent judgment.

**First upload.** The first long-form video in the history, and the channel's age counted from that video's date to the snapshot time.

**Cadence.** Videos per month, the median gap between uploads, and the day of week, for the whole history and again per calendar quarter.

The whole-history median gap, the day-of-week counts, videos per month, the quarter, and channel age are defined below. The minimum stays section 9: 10 long-form videos with exact dates.

## Public data

A pure function of one channel snapshot. No network, no clock, no model. The snapshot time is an argument, the same resolution `teardownChannel` already uses: the caller's `now` when it is passed, otherwise `Date.parse(fetchedAt)` when that parses. The function does not read the clock. The snapshot time is the end of channel age. It is not used for videos per month, the gaps, the weekdays or the quarters. With no caller `now` and no parseable `fetchedAt`, those four are unchanged and channel age is Not measured.

Long-form is the definition the usual-level spec already uses: length known and over 180 seconds (`SHORTS_MAX_SECONDS`). A Short is left out and counted. A video with no known length is left out and counted. The teardown's `long` list still includes unknown lengths; this part does not. Unknown lengths are excluded from the sequence before holes are marked, so a video that is both undated and of unknown length leaves no slot.

An exact date is a `publishedAt` that `Date.parse` accepts. The R1 input table says where those dates come from:

- No key: the public uploads playlist has the whole history and no dates. Exact dates exist for the feed's 15 newest videos and for video pages that were read.
- With `YOUTUBE_API_KEY`: the YouTube Data API snapshot has exact dates for the whole history.

This part does not fetch. A missing date stays missing (principle 5).

The snapshot lists videos newest first. History order is that list reversed, oldest first.

Weekdays and calendar dates use UTC. The snapshot has no timezone. `getUTCDay` and `toISOString().slice(0, 10)` are the clock the HTML figure and the length quarters already use.

Livestreams and premieres are not told apart, the same limit as the usual-level spec. One that is long-form and dated is counted as an upload. A Limits line says so.

## First upload

The oldest long-form video in history order.

When that video has an exact date, the part reports it: the UTC date `YYYY-MM-DD`, the public title (to identify the video), and the video id.

When that video has no exact date, first upload is "Not measured: the oldest long-form video has no exact date (D of L long-form videos have one)." A later video's date is not used in its place. With no long-form video at all: "Not measured: no long-form videos."

Shorts and unknown-length videos older than that long-form video are counted: "2 Shorts and 1 video of unknown length are older and are not the first long-form upload." The count is omitted when it is zero.

This line does not use the cadence minimum. Section 9 attaches "10 videos with exact dates" to Cadence. One dated oldest long-form video is enough for first upload.

### Channel age

Channel age runs from that video's date, the first long-form date, to the snapshot time. The snapshot has no channel-creation date. The end is the snapshot time, not the newest long-form video and not the latest dated upload.

`channelAgeDays` is `(snapshotTime - firstLongFormDate) / 86_400_000`, unrounded. The Markdown line rounds it with `Math.round`.

`Channel age: 304 days, from the first long-form upload 2024-03-02 to the snapshot time 2024-12-31.`

When first upload is Not measured, channel age is Not measured for the same reason. The Markdown line is "Channel age: not measured, for the same reason." JSON stores no second copy of that sentence: `channelAgeDays` is absent and `firstUploadNotMeasured` is the reason.

When the oldest long-form video has a date and there is no snapshot time: "Not measured: no snapshot time, so the channel age has no end." First upload is still reported. When the snapshot time is earlier than that date: "Not measured: the snapshot time is before the first long-form upload." The part does not print a negative age. `channelAgeNotMeasured` is that sentence, a string.

## Cadence

### Minimum

Ten long-form videos with an exact date (`REPORT.minDatedForCadence`, already 10). Shorts and unknown lengths do not count toward the ten.

Below that, videos per month, the median gap, the day of week and the per-quarter table are replaced by one sentence, with the count and the existing unlock hint:

- Some dates: `Not measured: 6 videos with an exact date, 10 needed. Set YOUTUBE_API_KEY (free) to read exact dates: https://github.com/nhule9279/unbox-channel#try-it`
- None: `Not measured: no long-form video has an exact date. Set YOUTUBE_API_KEY (free) to read exact dates: https://github.com/nhule9279/unbox-channel#try-it`

The hint is the `few-dated` / `no-dates` text already in `src/report/unlock.ts`. No rate, gap, weekday or quarter is printed. First upload and channel age stay, under their own rules.

This part uses only that minimum. It does not add the 80% dated-share gate the HTML figure uses (`REPORT.datedShareForCadence`). Ten dated long-form videos are enough when the other long-form videos have no date. The "from D of L" clause on the gap line is what keeps those ten from being read as the whole history.

### Median gap

When the part is measured, the gaps are `uploadGapsDays` (`src/stats.ts`) on the known long-form videos in history order, oldest first. An undated video whose length is known and over 180 seconds stays in that sequence as an empty slot. A video with no known length is not in the sequence, dated or not, so an undated video of unknown length leaves no slot. A Short leaves no slot either.

A gap between two dated uploads with undated known-long-form uploads between them is divided by the number of uploads it spans and counted once per upload, so one skipped date does not become one long silence. This is the same gap series the HTML figure and the inflection side-gaps use, on this part's list. The figure's list still includes unknown lengths; this part's list does not.

The median gap is `median` of that unrounded series, in days. JSON stores the unrounded median. The Markdown line rounds only that median, with `Math.round`.

The HTML figure does the reverse. It rounds each gap with `Math.round`, then takes the median (`src/report/build.ts`). The two medians can differ, so the section can print one day count while the figure's band or its "N of M gaps are D days" line names another. They agree on a run of exact 7-day gaps. They are not required to agree on any other fixture. This spec does not change the figure.

`Median gap: 7 days, median of 11 gaps, from 12 videos with an exact date of 12 long-form videos.`

The "from D of L" clause is always there, including when D equals L.

### Day of week

When the part is measured, each dated long-form video counts toward the UTC weekday of its `publishedAt`. Days with at least one video are listed Sunday-first (`getUTCDay`, Sunday = 0), each as "seen in N of M". M is the number of dated long-form videos. The counts sum to M. Days with zero videos are omitted. A tie is two lines with equal counts. The section does not add a label that one day is the channel's upload day.

`Saturday, seen in 12 of 12 videos.`

Evidence for a day is the titles of those videos, up to `REPORT.maxEvidence` (10), then "and N more".

### Videos per month

Dated long-form videos, divided by the months from the first dated long-form upload to the latest dated long-form upload.

The count is D, the dated long-form videos. The span is the earliest exact `publishedAt` among them to the latest, in milliseconds, divided by `86_400_000`. Call that `spanDays`. JSON stores it unrounded. Endpoints are those two timestamps, not a video's place in the list, and not the snapshot time. Undated videos, Shorts and unknown lengths are not endpoints and are not in D.

A month is 30 days (`CADENCE.monthDays`). The rate is `D / (spanDays / 30)`. JSON stores that unrounded number. The Markdown rate is one decimal, `ratioShown` of the unrounded rate, printed with one decimal (`5` prints as `5.0`).

The divisor is that span. It is not a count of calendar months the dates touch, and it is not the time from the first upload to the snapshot time. A later snapshot does not change the rate.

When `spanDays` is under 30, there is no monthly rate. JSON has `spanDays` and no `videosPerMonth`. The line prints the count and the span. The printed span is `spanDays` to one decimal (`ratioShown`), printed with one decimal, so 77 prints as `77.0`. When that rounding would show `30.0` or more while `spanDays` is still under 30, the line says "under 30" in place of the number.

`Videos per month: 10 dated long-form videos across 12.0 days. The span is under 30 days, so this is not a monthly rate.`

When `spanDays` is 30 or more:

`Videos per month: 4.7 (12 dated long-form videos across 77.0 days, from the first dated long-form upload 2024-03-02 to the latest 2024-05-18).`

That sample is 12 videos, 7 days apart, from 2024-03-02 through 2024-05-18: `12 / (77 / 30) = 4.675…`, printed `4.7`. A span of exactly 30 days is a rate. A span of 0 days (every dated video on one timestamp) is under 30 days: the count and the span, no rate.

### Per quarter

A period is a calendar quarter, UTC. The label is the one length already uses for quarters: `` `${year} Q${quarter}` `` with `getUTCFullYear()` and `Math.floor(getUTCMonth() / 3) + 1`. Oldest first. This part does not use length's other period, the blocks of 10, and it does not require length's 80% dated share. Quarters are the periods even when most long-form videos have no date, as long as the minimum of 10 dated long-form videos is met.

A quarter is a row when it contains at least one dated long-form video. A quarter with none is omitted, including a quarter that falls between two listed quarters.

Each row has the dated count, then videos per month, the median gap and the day of week, computed on that quarter the same way as the whole history:

- Videos per month uses only that quarter's dated long-form videos, and the span from the earliest of those timestamps to the latest. The same 30-day rule applies. The snapshot time is not the end of the span.
- The median gap is the median of the unrounded whole-history gaps whose two dated endpoints both fall in the quarter. A gap that crosses a quarter boundary stays in the whole-history median and in neither quarter. An undated known-long-form slot between two dated videos in the same quarter still splits that gap. JSON stores the unrounded median; the cell rounds it with `Math.round`.
- Day of week uses M equal to the dated long-form videos in the quarter. The cell is the "seen in N of M" phrases, Sunday-first. The title list stays on the whole-history day lines.

A quarter with fewer than 3 dated long-form videos shows `n/a` for those three cells, and still shows the dated count. The 3 is `LENGTH.minPerPeriod`, the same cutoff length uses. JSON omits `videosPerMonth`, `spanDays`, `medianGapDays`, `gaps` and `weekdays` on that row. `n/a` is not a number.

A quarter with 3 or more and a span under 30 days shows the count and the span in the videos-per-month cell, not `n/a` and not a rate. Its gap and weekday cells are still filled.

## What the HTML report already computes

`src/report/build.ts` `cadence()` is the key figure from the HTML spec. This spec does not change it.

On the teardown's `longVideos` list (newest first, reversed; unknown lengths included):

- Not measured when fewer than 10 videos have an exact date, or when fewer than 80% of that list have one (`REPORT.datedShareForCadence`). This part uses only the 10. On a fixture with 10 or more dated long-form videos and under 80% dated, the section is measured and the figure stays Not measured.
- Otherwise the big text is the median of the gaps after each gap is rounded: "Daily" at 1.5 days or less, "2–3 a week" up to 3.5, "Weekly" from 6 to 8, "Every 2 weeks" from 12 to 16, "Monthly" from 27 to 33, and "Every {d} days" otherwise. The HTML spec's table lists Weekly, 2–3 a week, Every 2 weeks, Monthly, and Every {d} days. The shipped figure also prints "Daily". Recorded here, not changed.
- The small text is "{k} of {n} gaps are {d} days", with "{weekday}s, " in front when one UTC day is at least half of the dated videos. The day is the one with the highest count, ties broken toward Sunday. `{d}` is `Math.round` of the median of the already-rounded gaps.
- Because the figure rounds each gap before the median, and this part rounds only the median, the two can differ. Case 11 records one fixture where the section prints 7 days and the figure says Weekly, with small text of 8 days.
- `estimate` is false. The figure does not carry "Unbox estimate · not YouTube data".
- The lead sentence, when this figure is measured and `firstUpload` is set, is "{big} uploads since {YYYY-MM}". When `firstUpload` is absent the sentence is left out, which the HTML spec already allows.

The inflection spec's before/after line is a separate median gap, per side, and only when at least 80% of that side is dated. This spec does not change that line.

Today `firstUpload` is the earliest parseable date among videos that are not known Shorts, and the Markdown header says "Earliest dated upload" when any of those videos lacks a date. The limits line says the first upload date is the earliest of the dated ones. That can name a video that is not the oldest long-form video. The implementation of this spec sets `firstUpload` only from the rule above, removes that header clause (median length stays on the header line), and replaces that limits sentence with the section's own reason. The lead then names a month only when the oldest long-form video has a date.

The figure's list and this part's list can still disagree, because the figure includes unknown lengths and applies the 80% gate. Pointing the figure at this part would be a change to the HTML report. It is not part of this spec.

## Wording

The section is `measured`. Fixed line under the heading: "Counts of public upload dates. Correlation, not cause."

These numbers are counts of public dates, so the section does not carry "Unbox estimate · not YouTube data". Principle 4 puts that label on scores and estimates. The cadence figure already sets `estimate: false`. The 30-day month is the definition of the rate, not a label, and it is not marked provisional.

No cause, no prediction of views or revenue, no viral score. None of: clone, copy what works, viral score, safe, guaranteed, secret, formula, what works, or a feature that "makes" a video perform (CONTRIBUTING rule 3, principle 3).

No provisional mark. This spec adds no label. The minimum of 10 is the one section 9 already states. Calibration (#17) can change `REPORT.minDatedForCadence` later. The output does not call the minimum provisional; the other minimums are printed the same way ("20 needed", "30 needed"). `CADENCE.monthDays` is 30 because that is the agreed length of a month and the short-span gate, not a threshold waiting on calibration.

## Evidence

- First upload: that one video, title and date.
- Channel age: that date, the snapshot time, and the day count.
- Median gap: "median of N gaps, from D videos with an exact date of L long-form videos."
- Day of week: "seen in N of M" plus the titles, capped at 10.
- Videos per month: D, the span in days, and the two endpoint dates. When the span is under 30 days, the evidence is the count and the span, and there is no rate.
- A quarter: its dated count. When the count is 3 or more, the same evidence for the rate, the gap and the weekdays of that quarter. When the count is under 3, the count is the evidence and the other cells are `n/a`.

## Output

Markdown, as its own section. The header no longer has a first-upload clause.

Sample, fictional. Twelve known long-form videos, dated 2024-03-02 and then every 7 days through 2024-05-18 (Saturday, UTC). Two Shorts are older. Snapshot time 2024-12-31T00:00:00.000Z. Span 77 days, age 304 days. Quarter one is 2024-03-02 through 2024-03-30 (5 videos, span 28 days). Quarter two is 2024-04-06 through 2024-05-18 (7 videos, span 42 days, `7 / (42 / 30) = 5`). The gap from 2024-03-30 to 2024-04-06 crosses the boundary and is only in the whole-history median.

```
## Upload cadence

Counts of public upload dates. Correlation, not cause.

First upload: 2024-03-02, "The first fictional tape".
2 Shorts are older and are not the first long-form upload.
Channel age: 304 days, from the first long-form upload 2024-03-02 to the snapshot time 2024-12-31.

Videos per month: 4.7 (12 dated long-form videos across 77.0 days, from the first dated long-form upload 2024-03-02 to the latest 2024-05-18).
Median gap: 7 days, median of 11 gaps, from 12 videos with an exact date of 12 long-form videos.
Day of week, UTC: Saturday, seen in 12 of 12 videos. Evidence: The first fictional tape; The second fictional tape; The third fictional tape; The fourth fictional tape; The fifth fictional tape; The sixth fictional tape; The seventh fictional tape; The eighth fictional tape; The ninth fictional tape; The tenth fictional tape and 2 more.

Per quarter (calendar quarters, UTC). A quarter with fewer than 3 dated long-form videos shows n/a.

| Quarter | Dated videos | Videos per month | Median gap | Day of week |
|---|---|---|---|---|
| 2024 Q1 | 5 | 5 videos across 28.0 days | 7 days | Saturday, seen in 5 of 5 videos |
| 2024 Q2 | 7 | 5.0 | 7 days | Saturday, seen in 7 of 7 videos |
```

A channel-level span under 30 days, with the minimum already met, keeps the gap, the weekday and the table, and replaces only the rate:

```
Videos per month: 10 dated long-form videos across 12.0 days. The span is under 30 days, so this is not a monthly rate.
```

A quarter under 3 dated long-form videos is a row with the count and `n/a`. It is not dropped, and it is not a block of 10:

```
| 2024 Q4 | 2 | n/a | n/a | n/a |
```

A Not measured cadence keeps the first-upload lines and the channel-age line, and replaces the rate, the gap, the weekday and the table with the one sentence in Minimum. A Not measured first upload is that reason and no date, and the age line says it is not measured for the same reason.

JSON on the teardown, `cadence`:

```
{
  measured: boolean,
  dated: number,
  longForm: number,
  needed: 10,
  notMeasured?: string,
  firstUpload?: { videoId: string, title: string, date: string },
  firstUploadNotMeasured?: string,
  olderLeftOut: { shorts: number, unknownLength: number },
  channelAgeDays?: number,
  channelAgeNotMeasured?: string,
  spanDays?: number,
  videosPerMonth?: number,
  medianGapDays?: number,
  gaps?: number,
  weekdays?: [{ day: number, seen: number, of: number }],
  quarters?: [{
    label: string,
    dated: number,
    spanDays?: number,
    videosPerMonth?: number,
    medianGapDays?: number,
    gaps?: number,
    weekdays?: [{ day: number, seen: number, of: number }]
  }]
}
```

`notMeasured`, when present, is a string: the Not measured sentence from Minimum, the same words as the Markdown line. It is present only when `measured` is false. `firstUploadNotMeasured`, when present, is a string: the Not measured sentence from First upload ("the oldest long-form video has no exact date…", or "no long-form videos"). It is present only when `firstUpload` is absent. Neither field is a boolean, a code, or a count.

`channelAgeNotMeasured`, when present, is a string: the Not measured sentence for age when first upload has a date and age itself cannot be computed. `channelAgeDays` is the unrounded day count, present only when first upload has a date and a snapshot time that is not before it.

`date` is `YYYY-MM-DD` in UTC. `day` is 0 for Sunday through 6 for Saturday. `spanDays` and `videosPerMonth` are unrounded. `videosPerMonth` is present only when the span is 30 days or more. A span under 30 days stores `spanDays` and omits `videosPerMonth`. It is not stored as 0.

`medianGapDays`, `gaps`, `weekdays`, `spanDays` and `quarters` are present only when `measured` is true. On a quarter row, `videosPerMonth` is omitted when `dated` is under 3 or that quarter's span is under 30 days. `medianGapDays`, `gaps` and `weekdays` are omitted when `dated` is under 3. `spanDays` on a quarter is omitted when `dated` is under 3.

## Files

Implementation, in a later pull request, not this one:

- `src/signals/cadence.ts` — the part.
- `src/teardown.ts` — call it, set `firstUpload` from it, render the section, drop the old header clause and the old limits sentence.
- `src/explain.ts` — add `cadence` to `SIGNALS`, after `length`, and an entry that quotes this spec: the minimum of 10 and no 80% gate; the gap rule (median of the unrounded gaps, round only for display, and that this can differ from the figure); the weekday rule; videos per month (`CADENCE.monthDays` of 30, the span from the first dated long-form upload to the latest, no rate under 30 days, not divided through the snapshot time); calendar quarters and `n/a` under `LENGTH.minPerPeriod`; channel age from the first long-form date to the snapshot time. #14 is on main. The implementation merges `main` first. `src/explain.ts` and `src/config.ts` are files where two branches collide.
- `src/config.ts` — `REPORT.minDatedForCadence` stays 10. This part does not read `REPORT.datedShareForCadence`. Add `CADENCE = { monthDays: 30 }`. The quarter cutoff stays `LENGTH.minPerPeriod` (3). No new provisional flag.
- Tests on fictional fixtures, including the cases below. `test/teardown.test.ts` ("first upload is the earliest exact date") and `test/examples.test.ts` (the no-dates limits sentence) change with the new first-upload rule.

This pull request does not add those files. It does not change `src/`.

## Misleading results it must not produce

Each one is a test on a fictional fixture.

1. **Below the minimum.** 9 dated long-form videos give "Not measured" with the count 9, the hint about `YOUTUBE_API_KEY`, and no gap, weekday, monthly rate or quarter table. `notMeasured` is that sentence, a string. The minimum stays 10.
2. **No dates.** Long-form videos exist and none have an exact date. `notMeasured` is the string "Not measured: no long-form video has an exact date." followed by the `YOUTUBE_API_KEY` hint. `firstUpload` is absent. `firstUploadNotMeasured` is the string "Not measured: the oldest long-form video has no exact date (0 of L long-form videos have one)." A channel with no long-form video at all uses the string "Not measured: no long-form videos." for `firstUploadNotMeasured`, and the same cadence sentence.
3. **Shorts.** 10 dated Shorts and 9 dated long-form videos stay Not measured. The first upload is the oldest long-form video, never a Short. A Short between two dated long-form videos leaves no slot.
4. **Unknown length.** Left out of the ten, out of the gap sequence and out of the weekday counts, and counted in `olderLeftOut` when it is older than the first long-form video. A video that is both undated and of unknown length leaves no slot. On a fixture that already has 10 dated long-form videos, two dated ones 10 days apart with only an undated unknown-length video between them in the snapshot contribute one gap of 10 days. The same pair with an undated known-long-form video between them contributes two gaps of 5 days (case 6).
5. **Oldest video undated, and no 80% gate.** 12 long-form videos have dates, the oldest does not, and 28 other long-form videos have no date (12 of 40, which is 30%). First upload is Not measured, and `firstUploadNotMeasured` is that sentence, a string. Channel age is not measured for the same reason. The earliest of the 12 is not printed as the first upload. Cadence is measured, because the minimum of 10 is met, and the 80% gate is not applied. The gap line says "from 12 videos with an exact date of 40 long-form videos". Videos per month counts those 12 and spans the earliest of their dates to the latest. The HTML figure on this fixture is Not measured, because fewer than 80% of its list is dated. The figure stays that way.
6. **A hole is not a long silence.** On a fixture that already has 10 dated long-form videos, two dated ones 10 days apart with one undated known-long-form video between them contribute two gaps of 5 days, not one gap of 10. The part's median equals `median(uploadGapsDays(...))` on the known-long-form sequence.
7. **No invented dates.** A snapshot with holes is unchanged. The output contains no `publishedAt` the snapshot did not have.
8. **Weekday.** A fixture with known UTC days lists those days, the counts sum to the dated count, and Sunday-first order is stable. No line says the channel uploads on one day.
9. **Wording.** The section has the correlation line, has none of the banned words, and does not carry "Unbox estimate · not YouTube data". The rate and the age carry no provisional mark.
10. **Determinism.** The same snapshot and the same snapshot time give the same JSON. A different snapshot time changes `channelAgeDays` and the age line only. It does not change `videosPerMonth`, `spanDays`, the gaps, the weekdays or the quarters.
11. **The figure is left as it is, and the two medians can differ.** A fixture the figure already calls "Weekly" (the report test's 7-day channel) still has big text "Weekly" after the section exists. This spec's median on that fixture is 7 days, and the two agree. A second fixture has 11 dated long-form videos and 10 gaps, five of 6.6 days and five of 7.6 days, every video dated so the figure's 80% gate passes. This part's unrounded median is 7.1, shown as 7 days. The figure rounds the gaps to five 7s and five 8s, median 7.5, so its big text stays "Weekly" and its small text says 8 days. The test asserts 7 for the section and does not change the figure.
12. **Videos per month uses the dated span.** The sample above prints 4.7. Moving the snapshot time from 2024-12-31 to 2025-12-31 (669 days after 2024-03-02) leaves the rate at 4.7. The rate is not `12 / (304 / 30)` and not `12 / (669 / 30)`. Ten dated long-form videos whose timestamps span exactly 12.0 days print the count and "12.0 days", and `videosPerMonth` is absent. A span of exactly 30 days stores a rate.
13. **Quarters.** The sample's table is 2024 Q1 and 2024 Q2 as written, with Q1 not a rate and not `n/a`, and Q2 equal to 5.0. The boundary gap is in the 11 whole-history gaps and in neither quarter (4 gaps in Q1, 6 in Q2). A further fixture adds two dated long-form videos in 2024 Q4 and keeps at least 10 dated long-form videos: that row is `| 2024 Q4 | 2 | n/a | n/a | n/a |`. Case 5's channel, 12 dated of 40, is listed by calendar quarter too, not by blocks of 10.
14. **Channel age ends at the snapshot time.** The sample's age is 304 days, from 2024-03-02 to 2024-12-31, not the 77 days to the latest upload. The oldest long-form video undated (case 5) prints no age from a later date. No snapshot time, with a dated oldest long-form video, prints "Not measured: no snapshot time, so the channel age has no end." and `channelAgeNotMeasured` is that string. A snapshot time before that date prints "Not measured: the snapshot time is before the first long-form upload." and no negative number.

## Decisions

Agreed by the maintainer in chat on 2026-12-08 and written into this file above. The spec still waits for "duyệt spec". These four are the whole of that agreement.

1. **Dated share.** Only the section 9 minimum of 10 long-form videos with exact dates (`REPORT.minDatedForCadence`, already 10). The 80% dated-share gate used by the HTML cadence figure is not added.
2. **Videos per month.** Dated long-form videos divided by the months from the first dated long-form upload to the latest dated long-form upload. A month is 30 days. When that span is under 30 days, the line is the count and the span, not a monthly rate. The span does not run through the snapshot time.
3. **Period.** Calendar quarters. A quarter with fewer than 3 dated long-form videos shows `n/a`, like length.
4. **Channel age.** From the first long-form date to the snapshot time.

Three notes from the review on this pull request are written in above, and none of them changes those answers. The median section states that this part medians the unrounded gaps and rounds only for display, that the figure rounds each gap first, and that the two can differ. The gap section states that an undated video of unknown length leaves no slot, because unknown lengths are excluded from the sequence. The JSON section states that `notMeasured` and `firstUploadNotMeasured` are strings, each the Not measured sentence.
