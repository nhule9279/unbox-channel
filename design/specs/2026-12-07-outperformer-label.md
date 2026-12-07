# Spec: provisional "outperformer" label at 3×

- Issue: #27
- PRD: section 7 (The "outperformer" label), principle 4, section 14 item 8
- Amends: [2026-12-07-usual-level-ratio.md](2026-12-07-usual-level-ratio.md), which says "No label"
- Status: approved by the maintainer on 2026-12-07 (#49)

## What changes

Videos whose ratio to the channel's usual level is 3 or more get the label **"outperformer (provisional)"**, printed next to the ratio. Nothing else about the usual level or the ratio changes: same eligible videos, same window, same minimums, same sort (ratio descending, then id).

The label is the definition of a **top video** everywhere else in Unbox (top videos vs the rest, topic groups, thumbnails, comment themes, the report). Specs that need "top videos" point here, so the threshold lives in one place.

## Rule

- `ratioShown = round(ratio, 1)`, the same number the report prints ("3.0×").
- A video is labelled when `ratioShown >= OUTPERFORMER.ratio` (3).

The label is decided on the printed number, not the unrounded one, so a reader never sees "3.0×" without the label or "2.9×" with it. A ratio of 2.95 prints "3.0×" and is labelled; 2.94 prints "2.9×" and is not. Rounding is one function used by both the printer and the label (half away from zero, on the ratio computed in float), so they cannot disagree.

Only measured videos can be labelled. A video with no ratio (too recent, too close to the edge, usual level under 100, channel below the minimum) is never labelled, and when the part is Not measured there is no label at all.

## Configuration and explain

`src/config.ts`:

```ts
/** "Outperformer" label (spec: design/specs/2026-12-07-outperformer-label.md). Provisional until calibration (#17). */
export const OUTPERFORMER = { ratio: 3, provisional: true } as const;
```

`src/explain.ts`, entry `usual-level`: the last line "There is no label until calibration sets one" becomes "Videos with a ratio of 3.0× or more, as printed, are labelled 'outperformer (provisional)'. The threshold is Unbox's own, not YouTube's, and stays provisional until calibration (#17) supports it."

When calibration supports a threshold, a later pull request sets `provisional: false` with the calibration numbers; the word "(provisional)" is printed from that flag, never typed into templates.

## Output

Markdown table of the usual-level part gets a Label column:

```
| Title | Views | Usual level | Ratio | Label | Date |
|---|---|---|---|---|---|
| Building a crystal set | 31,200 | 6,000 | 5.2× | outperformer (provisional) | 2026-09-07 |
| Fixing a dead power bank | 13,800 | 6,000 | 2.3× | | 2026-06-22 |
```

and one sentence after the heading paragraph: "4 of 42 measured videos are at 3.0× or more (outperformer, provisional threshold)." With none: "0 of 42 measured videos are at 3.0× or more." The sentence is printed even at 0 so calibration and readers can see the share.

JSON: each line in `usualLevel.videos` gets `outperformer: boolean`; `usualLevel` gets `outperformer: { ratio: 3, provisional: true, count }` (count = labelled videos). When not measured, `outperformer` is `{ ratio: 3, provisional: true, count: 0 }` and no video carries `true`.

Wording: always "outperformer (provisional)" while the flag is set, never the bare word, never "viral", "hit" or "winner". The label never appears on the share card (R8).

## Misleading results it must not produce

Tests on fictional fixtures:

1. **Boundary:** a video at exactly 3.0× is labelled; one at 2.9× is not; one at 2.95× prints 3.0× and is labelled; one at 2.94× prints 2.9× and is not.
2. **Not measured:** a channel with 19 eligible videos has no labelled video and count 0.
3. **No ratio, no label:** a high-view video among the 5 newest eligible (too close to the edge) is not labelled.
4. **Flat and rising channels** (`flat-channel.json`, `rising-channel.json`): count 0.
5. **Provisional always printed:** every place the label is rendered (Markdown, JSON consumers in the report) prints "(provisional)" while `OUTPERFORMER.provisional` is true; a test greps the rendered output for the bare label.

## Also in this change

- README status line: "views relative to the channel's usual level, with an 'outperformer (provisional)' label at 3×".
- The usual-level spec gets a line under Decisions pointing to this spec.

## Not in this change

- Removing "provisional" (calibration, #17).
- Any colour or ranking beyond the label; the report's timeline marks (R8 spec) reuse this flag.
