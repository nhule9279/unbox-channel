# Spec: views relative to the channel's usual level

- Issue: #2
- PRD: R1 (Top and newest videos), section 7 (Videos that did well), section 9 (data minimums)
- Status: approved by the maintainer on 2026-12-07, with both open questions approved as proposed

## What is measured

For each eligible long-form video of one channel:

- **Usual level** = the median views of its neighbours: the same number k of eligible videos uploaded just before it and just after it, by upload order, not counting the video itself, with k = the smaller of 10, the number of eligible videos before it and the number after it.
- **Ratio** = views / usual level.

Upload order is used, not dates, because the uploads list has no dates in no-key mode. The snapshot lists videos newest first; that order is the upload order.

The window is symmetric on purpose. On a channel whose views keep rising, a one-sided window at the newest end would hold only older, lower-view videos, and every new video would look high. With the same number on each side, a video on a steady rise gets a ratio near 1.

## Reference time

The function is pure: it takes the reference time `now` as an input and never reads the clock. The CLI passes the snapshot's `fetchedAt` when there is one and the current time otherwise. Tests always pass a fixed `now`, so the same snapshot and `now` give the same output.

## Data

From the channel snapshot only (pure function, no network, no model):

- `views`: rounded by YouTube in no-key mode ("1.4K"), exact with `YOUTUBE_API_KEY`.
- `durationSeconds`: to leave out Shorts (180 seconds or less, the existing `SHORTS_MAX_SECONDS`).
- `publishedAt`: when known, to leave out recent videos.

## Which videos count

A video is **eligible** when all of these hold:

1. It is long-form: its length is known and over 180 seconds. A Short is left out and counted ("Short"); a video with no known length is left out and counted ("length unknown").
2. Its view count is known. Hidden or missing views are left out and counted.
3. It is at least 28 days old. Age is known when the video has a date, or when a video *newer* in upload order has a date that is at least 28 days old (upload order implies the older video is older still). Otherwise its age is unknown and it is left out and counted ("too recent or age unknown").

Each left-out video is counted under the first reason that applies, in the order above (Short, then length unknown, then views unknown, then too recent or age unknown). Eligible videos that get no ratio are then counted under "too close to the start or end of the history" or "usual level under 100 views", in that order. When the channel is under the 20-video minimum, its eligible videos are counted under "channel below the minimum" instead. So every video in the snapshot is counted exactly once: `measuredCount` plus all `excluded` counts equals the number of videos, and a test checks that.

**Not checked in this change: livestreams and premieres.** The no-key reader cannot tell them apart, so they can be eligible, listed and used as neighbours. A Limits line in the output says so, because a premiere's first-days views can skew a usual level. With an API key, a later change can read `liveStreamingDetails`.

Neighbours are taken from eligible videos only, so the views of a video posted last week (still growing) never pull a usual level down.

## Minimums

- **Channel:** at least 20 eligible videos. Below that, the whole part says "Not measured: N eligible long-form videos older than 28 days, 20 needed" and only absolute views are shown (section 9).
- **Video:** k of at least 5, so at least 10 neighbours, 5 on each side. The 5 newest and 5 oldest eligible videos therefore get no ratio; they are counted as "too close to the start or end of the history". This is the price of the symmetric window.
- **Usual level under 100 views:** no ratio for that video; counted. No-key views are rounded, so a very small usual level makes the ratio swing on rounding alone. 100 is a proposal and goes to `src/config.ts`.
- **No dates at all:** in no-key mode the age of every video is inferred from dated ones. If no video has a date, every video is left out as "age unknown", and the part says "Not measured: no video has a known date, so videos under 28 days cannot be told apart" with a hint about `YOUTUBE_API_KEY`.

## Output

Markdown, under the existing tables:

```
## Views relative to the channel's usual level

Unbox estimate · not YouTube data. Usual level: median views of up to 10 videos before
and 10 after, by upload order. 42 of 57 long-form videos measured.

| Title | Views | Usual level | Ratio | Date |
|---|---|---|---|---|
| ... | 210,500 | 11,350 | 18.5× | 2026-08-21 |
```

- Sorted by ratio, descending; ties by video id. The first `--top n` rows (default 5) are shown.
- Ratio printed with one decimal and "×". Usual level rounded to a whole number. A video with no known date shows "n/a" in the Date column (it is still eligible when its age is inferred from upload order).
- **No label.** No "outperformer", no levels, no colours, until calibration (issue #17) sets a threshold.
- Videos left out, with the count per reason, go under Limits. In no-key mode a Limits line says views are rounded by YouTube. A Limits line always says livestreams and premieres are not told apart.

JSON adds a `usualLevel` object: `{ measured: boolean, measuredCount, eligible, excluded: { short, lengthUnknown, viewsUnknown, tooRecentOrAgeUnknown, channelBelowMinimum, tooCloseToEdge, usualLevelUnder100 }, videos: [{ id, title, views, usualLevel, ratio, neighbours }] }` with every eligible video that has a ratio, sorted as above. The full list is there so calibration can count shares of videos at 2×, 3× and 5× outside the code.

## Wording

- "Views relative to the channel's usual level", "usual level", "ratio". Never "outlier score", "viral", "outperformer" (before calibration), "what works", or a cause.
- The label "Unbox estimate · not YouTube data" sits in the heading paragraph of this part.

## Misleading results it must not produce

Each one is a test on a fictional fixture:

1. **Flat channel:** all videos with similar views. Ratios stay close to 1; nothing is called out (there is no label anyway), and the order is stable.
2. **Too few videos:** 19 eligible videos gives "Not measured", with the count, and no ratio column.
3. **Recent videos:** a video uploaded 3 days ago with low views is neither listed nor used as a neighbour.
4. **Unknown age in no-key mode:** undated videos older than a dated video of 28+ days count as old enough; undated videos only newer than recent dated ones are left out as "age unknown".
5. **Shorts and unknown length:** never listed, never neighbours.
6. **Growth over time:** on a fixture whose views rise linearly with upload order, every measured video has a ratio between 0.9 and 1.1, and the 5 newest and 5 oldest eligible videos are counted as "too close to the start or end of the history".
7. **No dates:** a snapshot with no dated video gives "Not measured" with the reason above.
8. **Tiny channel numbers:** neighbours with views around 50 give no ratio and are counted under "usual level under 100 views".
9. **Same input, same output:** two runs on the same snapshot and the same `now` give identical JSON.

## What is not in this change

- The "outperformer" label and any threshold on the ratio (after calibration, #17).
- Top-vs-rest trait comparison and the permutation test (#7).
- Inflection point (#8), which will reuse the usual level.
- Livestream and premiere detection.

## Decisions

Approved by the maintainer with the spec (the PRD sets only the channel minimum of 20):

1. A symmetric window with at least 5 videos on each side. The 5 newest eligible videos get no ratio; in exchange, a growing channel does not make every new video look high.
2. A floor of 100 views on the usual level.
Amendment proposed: the "outperformer (provisional)" label at 3× is specified in [2026-12-07-outperformer-label.md](2026-12-07-outperformer-label.md) (#27), which replaces "No label" above once approved.
