# Spec: views relative to the channel's usual level

- Issue: #2
- PRD: R1 (Top and newest videos), section 7 (Videos that did well), section 9 (data minimums)
- Status: draft, waiting for the maintainer's approval

## What is measured

For each eligible long-form video of one channel:

- **Usual level** = the median views of its neighbours: up to 10 eligible videos uploaded just before it and up to 10 just after it, by upload order, not counting the video itself.
- **Ratio** = views / usual level.

Upload order is used, not dates, because the uploads list has no dates in no-key mode. The snapshot lists videos newest first; that order is the upload order.

## Data

From the channel snapshot only (pure function, no network, no model):

- `views`: rounded by YouTube in no-key mode ("1.4K"), exact with `YOUTUBE_API_KEY`.
- `durationSeconds`: to leave out Shorts (180 seconds or less, the existing `SHORTS_MAX_SECONDS`).
- `publishedAt`: when known, to leave out recent videos.

## Which videos count

A video is **eligible** when all of these hold:

1. It is long-form: its length is known and over 180 seconds. A video with no known length is left out and counted ("length unknown").
2. Its view count is known. Hidden or missing views are left out and counted.
3. It is at least 28 days old. Age is known when the video has a date, or when a video *newer* in upload order has a date that is at least 28 days old (upload order implies the older video is older still). Otherwise its age is unknown and it is left out and counted ("too recent or age unknown").
4. It is not a livestream or premiere. The no-key reader cannot tell these apart today, so this is not checked in this change and is listed under Limits. With an API key, a later change can read `liveStreamingDetails`.

Neighbours are taken from eligible videos only, so the views of a video posted last week (still growing) never pull a usual level down.

## Minimums

- **Channel:** at least 20 eligible videos. Below that, the whole part says "Not measured: N eligible long-form videos older than 28 days, 20 needed" and only absolute views are shown (section 9).
- **Video:** at least 10 neighbours. At the start and end of the history a video has fewer on one side; it still gets a ratio when the two sides together give 10 or more. Otherwise that video has no ratio and is counted.
- **Usual level of 0:** no ratio for that video; counted.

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
- Ratio printed with one decimal and "×". Usual level rounded to a whole number.
- **No label.** No "outperformer", no levels, no colours, until calibration (issue #17) sets a threshold.
- Videos left out, with the count per reason, go under Limits. In no-key mode a Limits line says views are rounded by YouTube.

JSON adds a `usualLevel` object: `{ measured: boolean, eligible, excluded: { short, lengthUnknown, viewsUnknown, tooRecentOrAgeUnknown, tooFewNeighbours, zeroUsualLevel }, videos: [{ id, title, views, usualLevel, ratio, neighbours }] }` with every eligible video that has a ratio, sorted as above. The full list is there so calibration can count shares of videos at 2×, 3× and 5× outside the code.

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
6. **Growth over time:** on a channel whose views rise steadily, a video's usual level follows its own period, so early videos are not all low ratios and late videos are not all high ratios (checked on a ramp fixture).
7. **Same input, same output:** two runs give identical JSON.

## What is not in this change

- The "outperformer" label and any threshold on the ratio (after calibration, #17).
- Top-vs-rest trait comparison and the permutation test (#7).
- Inflection point (#8), which will reuse the usual level.
- Livestream and premiere detection.

## Open question for the maintainer

The minimum of 10 neighbours per video is my proposal; the PRD sets only the channel minimum (20). It keeps a ratio from resting on a handful of videos at the edges of the history. Approve or change it with this spec.
