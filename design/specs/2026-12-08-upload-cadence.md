# Spec: upload cadence and first upload

- Issue: #4
- PRD: R1 (First upload, Cadence), the R1 input table (exact dates with and without a key), section 9 (cadence minimum: 10 videos with exact dates), principles 1, 3 and 5, section 8 (dates and cadence are measured by code)
- Notion PRD (fetched 2026-12-08, edited 2026-12-07) uses the same two rows: "Ngày đăng đầu" / "Nhịp đăng", and the same minimum. It adds no formula.
- Already approved, and not changed by this spec: [HTML report](2026-12-07-html-report.md) (the cadence key figure), [inflection point](2026-12-07-inflection-point.md) (upload gap before and after), [length](2026-12-07-top-vs-rest-and-length.md) (what a period is for length), [usual level](2026-12-07-usual-level-ratio.md) (which videos are long-form)
- Status: waiting for the maintainer. Approved only by a comment "duyệt spec" on the pull request that adds this file. The open questions at the end are not decided here.

## What is measured

Two R1 rows, both measured by code, neither of them agent judgment.

**First upload.** The first long-form video in the history, and the channel's age counted from videos.

**Cadence.** Videos per month, the median gap between uploads, and the day of week, each also per period.

The whole-history median gap and the day-of-week counts are defined below. Videos per month, the period, and the end of the channel age are not in the PRD. They stay out of the output until the maintainer answers the open questions and those answers are written into this file.

## Public data

A pure function of one channel snapshot. No network, no clock, no model. The reference time `now` is an argument, as in the teardown: the caller's `now`, otherwise the snapshot's `fetchedAt`. The function does not read the clock. Until channel age has an end point, `now` does not change the output.

Long-form is the definition the usual-level spec already uses: length known and over 180 seconds (`SHORTS_MAX_SECONDS`). A Short is left out and counted. A video with no known length is left out and counted. The teardown's `long` list still includes unknown lengths; this part does not.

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

Channel age is counted from that video's date, not from a channel-creation date. The snapshot has no creation date. When first upload is Not measured, channel age is Not measured for the same reason. The PRD does not say what the age runs until (open question 4), so the output has no age line.

## Cadence

### Minimum

Ten long-form videos with an exact date (`REPORT.minDatedForCadence`, already 10). Shorts and unknown lengths do not count toward the ten.

Below that, videos per month, the median gap, the day of week and the per-period lines are replaced by one sentence, with the count and the existing unlock hint:

- Some dates: `Not measured: 6 videos with an exact date, 10 needed. Set YOUTUBE_API_KEY (free) to read exact dates: https://github.com/nhule9279/unbox-channel#try-it`
- None: `Not measured: no long-form video has an exact date. Set YOUTUBE_API_KEY (free) to read exact dates: https://github.com/nhule9279/unbox-channel#try-it`

The hint is the `few-dated` / `no-dates` text already in `src/report/unlock.ts`. No rate, gap or weekday is printed.

Section 9 is the minimum this part uses. The HTML figure also stays quiet when under 80% of its list is dated. That extra gate is open question 1. This spec does not add it.

### Median gap

When the part is measured, the gaps are `uploadGapsDays` (`src/stats.ts`) on the known long-form videos in history order, oldest first. An undated long-form video stays in the sequence as an empty slot. A gap between two dated uploads with undated long-form uploads between them is divided by the number of uploads it spans and counted once per upload, so one skipped date does not become one long silence. This is the gap series the HTML figure and the inflection side-gaps already use.

The median gap is `median` of that series, in days. JSON stores the unrounded median. The Markdown line rounds it with `Math.round`, the same rounding the inflection line uses for its upload gap.

`Median gap: 7 days, median of 11 gaps, from 12 videos with an exact date of 40 long-form videos.`

The "from D of L" clause is always there, including when D equals L. Ten dated videos of a much longer history are enough for section 9, and the clause is what keeps those ten from being read as the whole history.

### Day of week

When the part is measured, each dated long-form video counts toward the UTC weekday of its `publishedAt`. Days with at least one video are listed Sunday-first (`getUTCDay`, Sunday = 0), each as "seen in N of M". M is the number of dated long-form videos. The counts sum to M. Days with zero videos are omitted. A tie is two lines with equal counts. The section does not add a label that one day is the channel's upload day.

`Tuesday, seen in 8 of 12 videos. Friday, seen in 4 of 12 videos.`

Evidence for a day is the titles of those videos, up to `REPORT.maxEvidence` (10), then "and N more".

### Videos per month, and per period

The PRD row asks for both. It does not say how "videos per month" is divided, and it does not say what a period is. Length's approved spec defines a period for the length row only: a calendar quarter when at least 80% of those videos are dated, otherwise blocks of 10 by upload order. This spec does not copy that definition across.

Until open questions 2 and 3 are written into this file, the output has no videos-per-month line and no per-period table. Whatever is added later has to use exact dates only, count known long-form videos only, state the counts it rests on, and stay correlation.

## What the HTML report already computes

`src/report/build.ts` `cadence()` is the key figure from the HTML spec. This spec does not change it.

On the teardown's `longVideos` list (newest first, reversed; unknown lengths included):

- Not measured when fewer than 10 videos have an exact date, or when fewer than 80% of that list have one (`REPORT.datedShareForCadence`).
- Otherwise the big text is the median of the gaps after each gap is rounded: "Daily" at 1.5 days or less, "2–3 a week" up to 3.5, "Weekly" from 6 to 8, "Every 2 weeks" from 12 to 16, "Monthly" from 27 to 33, and "Every {d} days" otherwise. The HTML spec's table lists Weekly, 2–3 a week, Every 2 weeks, Monthly, and Every {d} days. The shipped figure also prints "Daily". Recorded here, not changed.
- The small text is "{k} of {n} gaps are {d} days", with "{weekday}s, " in front when one UTC day is at least half of the dated videos. The day is the one with the highest count, ties broken toward Sunday.
- `estimate` is false. The figure does not carry "Unbox estimate · not YouTube data".
- The lead sentence, when this figure is measured and `firstUpload` is set, is "{big} uploads since {YYYY-MM}". When `firstUpload` is absent the sentence is left out, which the HTML spec already allows.

The inflection spec's before/after line is a separate median gap, per side, and only when at least 80% of that side is dated. This spec does not change that line.

Today `firstUpload` is the earliest parseable date among videos that are not known Shorts, and the Markdown header says "Earliest dated upload" when any of those videos lacks a date. The limits line says the first upload date is the earliest of the dated ones. That can name a video that is not the oldest long-form video. The implementation of this spec sets `firstUpload` only from the rule above, removes that header clause (median length stays on the header line), and replaces that limits sentence with the section's own reason. The lead then names a month only when the oldest long-form video has a date.

The figure's list and this part's list can still disagree, because the figure includes unknown lengths and applies the 80% gate. Pointing the figure at this part would be a change to the HTML report. It is not part of this spec.

## Wording

The section is `measured`. Fixed line under the heading: "Counts of public upload dates. Correlation, not cause."

These numbers are counts of public dates, so the section does not carry "Unbox estimate · not YouTube data". Principle 4 puts that label on scores and estimates. The cadence figure already sets `estimate: false`.

No cause, no prediction of views or revenue, no viral score. None of: clone, copy what works, viral score, safe, guaranteed, secret, formula, what works, or a feature that "makes" a video perform (CONTRIBUTING rule 3, principle 3).

No provisional mark. This spec adds no label and no new threshold. The minimum of 10 is the one section 9 already states. Calibration (#17) can change `REPORT.minDatedForCadence` later. The output does not call the minimum provisional; the other minimums are printed the same way ("20 needed", "30 needed").

## Evidence

- First upload: that one video, title and date.
- Median gap: "median of N gaps, from D videos with an exact date of L long-form videos."
- Day of week: "seen in N of M" plus the titles, capped at 10.
- Videos per month and per period, once defined: the video count and the month or period count the number rests on.

## Output

Markdown, as its own section. The header no longer has a first-upload clause.

```
## Upload cadence

Counts of public upload dates. Correlation, not cause.

First upload: 2024-03-02, "The first fictional tape".
2 Shorts are older and are not the first long-form upload.

Median gap: 7 days, median of 11 gaps, from 12 videos with an exact date of 12 long-form videos.
Day of week, UTC: Tuesday, seen in 8 of 12 videos. Evidence: Alpha; Beta; Gamma; Delta; Epsilon; Zeta; Eta; Theta.
Friday, seen in 4 of 12 videos. Evidence: Iota; Kappa; Lambda; Mu.
```

A Not measured cadence keeps the first-upload lines and replaces the gap and weekday lines with the one sentence in Minimum. A Not measured first upload is that reason and no date.

JSON on the teardown, `cadence`:

```
{
  measured, dated, longForm, needed: 10, notMeasured?,
  firstUpload?: { videoId, title, date },
  firstUploadNotMeasured?,
  olderLeftOut: { shorts, unknownLength },
  medianGapDays?, gaps?,
  weekdays?: [{ day, seen, of }]
}
```

`medianGapDays`, `gaps` and `weekdays` are present only when `measured` is true. `day` is 0 for Sunday through 6 for Saturday. There is no videos-per-month field and no period field until the open questions are answered in this file.

## Files

Implementation, in a later pull request, not this one:

- `src/signals/cadence.ts` — the part.
- `src/teardown.ts` — call it, set `firstUpload` from it, render the section, drop the old header clause and the old limits sentence.
- `src/explain.ts` — an entry `cadence` that quotes this spec's minimum, the gap rule and the weekday rule. Another branch is editing `src/explain.ts` for #14. The implementation merges `main` first and does not share uncommitted edits with that branch.
- `src/config.ts` — no new threshold. The minimum stays `REPORT.minDatedForCadence`.
- Tests on fictional fixtures, including the cases below. `test/teardown.test.ts` ("first upload is the earliest exact date") and `test/examples.test.ts` (the no-dates limits sentence) change with the new first-upload rule.

This pull request does not add those files.

## Misleading results it must not produce

Each one is a test on a fictional fixture.

1. **Below the minimum.** 9 dated long-form videos give "Not measured" with the count 9, the hint about `YOUTUBE_API_KEY`, and no gap, weekday or monthly rate.
2. **No dates.** The no-dates sentence, the same hint, `firstUpload` absent.
3. **Shorts.** 10 dated Shorts and 9 dated long-form videos stay Not measured. The first upload is the oldest long-form video, never a Short.
4. **Unknown length.** Left out of the ten, out of the gap sequence and out of the weekday counts, and counted in `olderLeftOut` when it is older than the first long-form video.
5. **Oldest video undated.** 12 long-form videos have dates, the oldest does not, and 28 other long-form videos have no date (12 of 40). First upload is Not measured. The earliest of the 12 is not printed as the first upload. Cadence is measured, because section 9 is met, and the gap line says "from 12 videos with an exact date of 40 long-form videos".
6. **A hole is not a long silence.** On a fixture that already has 10 dated long-form videos, two dated ones 10 days apart with one undated long-form video between them contribute two gaps of 5 days, not one gap of 10. The part's median equals `median(uploadGapsDays(...))` on the whole sequence.
7. **No invented dates.** A snapshot with holes is unchanged. The output contains no `publishedAt` the snapshot did not have.
8. **Weekday.** A fixture with known UTC days lists those days, the counts sum to the dated count, and Sunday-first order is stable. No line says the channel uploads on one day.
9. **Wording.** The section has the correlation line, has none of the banned words, and does not carry "Unbox estimate · not YouTube data".
10. **Determinism.** The same snapshot and the same `now` give the same JSON. A different `now` gives the same JSON, because no age is printed yet.
11. **The figure is left as it is.** A fixture the figure already calls "Weekly" (the report test's 7-day channel) still has big text "Weekly" after the section exists. This spec's median on that fixture is 7 days.

If the maintainer answers question 1 by adding the 80% gate, case 5 stays Not measured instead, and the test follows the updated spec.

## Open questions

Not decided in this spec. The pull request asks them. Implementation of videos per month, of the per-period table, and of channel age waits until the answers are written here.

1. **Dated share.** Section 9 measures cadence at 10 long-form videos with exact dates. The HTML figure also stays Not measured under 80% dated, and the inflection and length specs use 80% for their own date gates. Should this part use only the section 9 minimum?
2. **Videos per month.** Which videos are counted, and divided by which span? The PRD does not say.
3. **Period.** The row says the numbers are per period and does not define one. Length's period (quarters, or blocks of 10) is defined for length only. What is a period for cadence?
4. **Channel age.** The start is the first long-form video's date. What does the age run until: the newest long-form video, or the time the snapshot was read?
