# Spec: inflection point

- Issue: #8
- PRD: R1 (Inflection point), R8 (it leads the summary when there is one), section 9 (minimum: 30 videos, at least 2×, held for 8 videos), section 14 item 18
- Depends on: [2026-12-07-usual-level-ratio.md](2026-12-07-usual-level-ratio.md) (eligible videos), and for the before/after lines on [title forms](2026-12-07-title-forms.md), [topic groups](2026-12-07-topic-groups.md) and [length](2026-12-07-top-vs-rest-and-length.md)
- Status: approved by the maintainer on 2026-12-07 (#49)

## What is measured

The position in the channel's upload history where its usual level of views rises clearly and stays up, and what differs in cadence, length, title forms and topic groups before and after it. A rise only; a fall is not reported in v0.1 (the PRD asks for the point where a channel took off). Everything here is "Unbox estimate · not YouTube data", and the threshold is provisional until calibration (#17).

## Data

The **eligible** videos of the usual-level part (long-form, views known, at least 28 days old), in upload order, oldest first: `v[0..n-1]` their views. Videos too recent to be eligible never take part, so a new video still gathering views cannot create or hide a point.

Minimum: n ≥ 30 (`INFLECTION.minEligible`). Below it: "No clear inflection: 24 eligible videos, 30 needed".

## Rule

For a position p (the first video of the "after" side), with `med` the median:

- **Level before** `B(p) = med(v[p−10 .. p−1])`, the 10 eligible videos just before p. Needs p ≥ 10.
- **Rolling level** `m(i) = med(v[i .. i+4])`, five videos starting at i.
- **Rises clearly and is held:** `m(i) ≥ 2 × B(p)` for every i from p to p+7, that is 8 rolling levels in a row, which covers 12 videos from p. Needs p + 11 ≤ n − 1.
- **Stays:** the median of all eligible videos from p to the newest is at least `2 × B(p)`.
- **Floor:** `B(p) ≥ 100` views (the same floor as the usual level, because rounded no-key views make small levels swing).

`2`, `8`, `10` and `5` are `INFLECTION.minRise`, `heldFor`, `before` and `rolling` in `src/config.ts`. 2× and 8 come from the PRD (section 9); 10 and 5 are proposed.

**Picking one position.** Positions that pass come in runs (a step at upload 34 makes p = 32, 33, 34 pass, because a five-video median tolerates one or two lower videos). Within each run, the position chosen is the one that best splits the views into a low and a high level: the p with the smallest

`cost(p) = Σ |log v_i − log B(p)| over i in p−10..p−1  +  Σ |log v_i − log A(p)| over i in p..p+9`, with `A(p) = med(v[p..p+9])`,

ties to the earliest p. If two or more runs exist (two separate rises), the report shows the one with the largest `A(p) / B(p)` and says "1 other rise passes the rule" with its position.

**Where.** The point is "upload 34 of 60". When video p has an exact date, it is given; without one (no-key mode), the nearest dated videos on each side bound it: "between 2026-03-02 and 2026-04-10".

## Before and after

Compared over up to 20 eligible videos on each side of p (`INFLECTION.compareWindow`):

| What | Shown as |
|---|---|
| Usual level | "about 1,900 before, about 6,200 after (3.3×)", from `B(p)` and `A(p)` |
| Cadence | median gap in days on each side, only when at least 80% of the videos on that side have an exact date; else "n/a (no dates without an API key)" |
| Length | median length on each side |
| Title forms | each title trait and frame (title forms spec): "before: 3 of 20 titles, after: 14 of 18" |
| Topic groups | each group: "before: 0 of 20 videos, after: 6 of 18" |

A title trait, frame or group is listed when its share differs by at least 20 percentage points between the sides and it is in at least 3 videos on the side where it is more common (`INFLECTION.minChangePoints`, proposed). At most 5 are listed, by size of the difference, then by id. Cadence, length and usual level are always printed. No permutation test is run here: these lines describe the two sides and say so ("seen around the point; not tested, correlation, not cause").

## Output

```
## Inflection point (provisional)

Unbox estimate · not YouTube data. The usual level rose about 3.3× around upload 34 of 60
(2026-03-09) and stayed there: about 1,900 views before, about 6,200 after.

Around this point (20 videos before, 18 after; correlation, not cause):
- Title frame "[-ing word] a […]": before 3 of 20, after 14 of 18
- Group "radio · crystal": before 0 of 20, after 6 of 18
- Median length: before 11:40, after 17:05
- Upload gap: before 7 days, after 7 days
```

With no point: "No clear inflection: the usual level never rose 2× and held for 8 videos (60 eligible videos)." In the R8 summary, the point, when there is one, leads; otherwise the summary says "No clear inflection" in one line.

The timeline in the HTML report draws a vertical marker at the point, labelled "inflection (provisional)".

JSON: `inflection: { found, notMeasured?, position?, of, date?, dateBetween?, before?, after?, rise?, otherRises, changes: [{ kind, id, label, before: [n, of], after: [n, of] }], cadence, length }`.

## Files

`src/signals/inflection.ts`, `src/config.ts` (`INFLECTION`), `src/explain.ts` (entry `inflection`).

## Misleading results it must not produce

Tests on fictional fixtures:

1. **Flat channel:** no point.
2. **Steady growth:** views rising linearly from 1,000 to 3,000 over 60 videos give no point (no 10-video step doubles).
3. **One big video:** a single video at 20× among flat videos gives no point (not held).
4. **Short burst:** 6 high videos, then back to the old level, gives no point (held for fewer than 8 rolling levels, and does not stay).
5. **A real step:** 33 videos around 1,900 then 27 around 6,200 give the point at exactly upload 34, not 32 or 33.
6. **A fall:** a step down gives no point.
7. **Below the minimum:** 29 eligible videos give "No clear inflection" with the count.
8. **Recent videos:** a jump in the last 3 weeks (too recent to be eligible) gives no point.
9. **No-key dates:** an undated point is bounded by the nearest dated videos.
10. **Before/after lines:** a title frame in 3 of 20 before and 14 of 18 after is listed; one in 4 of 20 and 6 of 18 is not.
11. **Determinism:** same snapshot and `now`, same output.

## Calibration

Calibration (#17) reports, for the growing and non-growing channels of the sample, how many get a point and where, against the manual analysis. The threshold stays "provisional" until then.
