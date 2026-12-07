# Spec: title forms and repeated title frames

- Issue: #5
- PRD: R1 (Title forms), R3 (Change: the reference channel's own title frame), R5 (reuses the frames), section 7 (top vs rest)
- Depends on: [2026-12-07-top-vs-rest-and-length.md](2026-12-07-top-vs-rest-and-length.md) for the top-vs-rest comparison
- Status: approved by the maintainer on 2026-12-07 (#49)

Packaging, for Unbox, is the title and the thumbnail. This spec covers titles; thumbnails are in [2026-12-07-thumbnail-patterns.md](2026-12-07-thumbnail-patterns.md). Both send their traits to the same top-vs-rest comparison, so "title and packaging patterns of top videos vs the rest" is one table in the report.

## Data

Public titles of the channel's long-form videos, from the snapshot. Titles are shown in reports only to identify a video (CONTRIBUTING rule 4); a frame is shown as a masked pattern, never as a title to fill in.

## Part 1. Title traits

For each title, code computes (all yes/no, so they can go to top vs rest):

| Trait id | Yes when |
|---|---|
| `words-short` | 6 words or fewer |
| `words-long` | 11 words or more |
| `number` | contains a token starting with a digit ("3", "1970s", "$500") |
| `question` | ends with "?" or starts with how / why / what / when / where / which / who / can / is / are / do / does / should |
| `you` | contains you / your / you're / yourself (case-insensitive) |
| `caps-word` | contains a word of 3+ letters written all in capitals that is not a known acronym list entry (TV, USA, DIY, …, a short fixed list in `src/signals/title-text.ts`) |
| `brackets` | contains ( ) or [ ] |
| `colon-or-dash` | contains ":", " - ", " – ", " — " or " | " separating two parts |
| `frame:<id>` | uses repeated frame `<id>` (Part 2) |

Word counts use `words()` from `src/text.ts`. Language: these rules are written for English titles; on a channel where fewer than half of the titles look English (share of words in the stopword list below 15%, proposed), traits other than `number`, `brackets`, `colon-or-dash`, `words-*` and frames are "Not measured: titles are not in English". Other languages come later.

**Channel line:** each trait as "seen in N of M titles". Traits seen in fewer than 2 titles are not printed (they are still tried in top vs rest only if they pass that comparison's own minimum).

**Top vs rest:** every trait above goes to the comparison; reported lines read "Title contains a number: 4 of 5 top videos vs 6 of 22 others · more common among top videos (provisional)".

## Part 2. Repeated title frames

A **title frame** is the word sequence a channel reuses once the words that change from video to video are masked.

### Masking

For each title, take the **main part**: the text before the first separator (colon, " - ", " – ", " — ", " | ", an opening bracket). Then replace each word:

| Word | Becomes |
|---|---|
| starts with a digit | `[number]` |
| a proper noun (capitalized mid-title in at least 2 of the channel's titles, as `maskedTokens` does over the whole set) | `[name]` |
| ends in "-ing", 5+ letters, not in the stopword list | `[-ing word]` |
| a stopword (`STOPWORDS` in `src/text.ts`) | kept, lowercased |
| a content word that appears in at least 3 of the channel's titles and in at most 60% of them | kept, lowercased (a word the channel reuses, like "explained" or "repair") |
| any other word | `[…]` |

Consecutive `[…]` collapse into one; so do consecutive `[name]`.

Example (fictional): "Fixing a dead power bank", "Making a test lead set", "Building a crystal set" all become `[-ing word] a […]`.

### Frames

- A frame is a masked main part shared **exactly** by at least 3 titles and by at least 15% of the channel's long-form titles (`TITLE_FRAMES.minTitles`, `TITLE_FRAMES.minShare`, proposed).
- A frame must have at least 3 tokens and must contain at least one kept content word or one `[number]` / `[name]` / `[-ing word]` slot. A frame of stopwords and `[…]` only ("why do we […]") is not a template and is not reported.
- Frames are listed by number of titles, then alphabetically. Each title belongs to one frame (its own masked main part), so counts never overlap.

Exact matching after masking is used, not a fuzzy match, so that a frame is easy to explain and to check by hand. The LCS comparison copied from Unslop (`lcs` in `src/text.ts`) is used by R5 to say how close a draft title is to an existing title; this spec does not change it.

### Output

```
## Title forms

Measured on 27 long-form titles.

| Trait | Seen in |
|---|---|
| 6 words or fewer | 19 of 27 |
| Contains a number | 6 of 27 |
| Addresses the viewer ("you") | 3 of 27 |

Repeated title frames
- "[-ing word] a […]": 14 of 27 titles. Evidence: (titles listed)
```

When no frame passes: "No repeated title frame (27 titles)". When no trait is in at least 2 titles: "No clear pattern".

A frame is `measured`. The agent may name its angle and promise ("a hands-on build, named by the object") as `judgment`, shown after the measured line.

**In R3,** the channel's most used frame, when it is in at least 30% of titles (proposed), is a Change line: "Title frame '[-ing word] a […]', seen in 14 of 27 titles. If your titles use this frame, your channel will look like this one", with policy basis Generic or Repetitive Content and evidence level "creators' reports" (PRD R3 table). That line is assembled by the R3 spec; this spec only provides the frame and its count.

JSON: `titleForms: { measured, titles, traits: [{ id, label, seen }], frames: [{ id, pattern, titles: [videoId] }], notMeasured? }`.

## Configuration

```ts
export const TITLE_FRAMES = { minTitles: 3, minShare: 0.15, keepWordMinTitles: 3, keepWordMaxShare: 0.6, changeLineMinShare: 0.3 } as const;
```

## Files

`src/signals/title-forms.ts`, `src/signals/title-text.ts` (acronym list, separator split; `src/text.ts` stays as copied from Unslop), `src/config.ts`, `src/explain.ts` (entry `title-forms`).

## Misleading results it must not produce

Tests on fictional fixtures:

1. **Varied titles:** 30 titles with no shared structure report no frame and "No clear pattern" for traits seen in fewer than 2 titles.
2. **Stopword-only frame:** 10 titles "Why do we [x]?" give no frame.
3. **A real frame:** 14 of 27 titles "[-ing word] a […]" give one frame with 14, listing those 14 videos.
4. **Topic words change, frame stays:** "The 1970s radio nobody fixed" and "The 1985 amp nobody fixed" share "the [number] […] nobody fixed" (with "nobody" and "fixed" in 3+ titles).
5. **A channel word used everywhere:** a word in 90% of titles (the channel's name in every title) is masked, so it does not turn every title into one frame.
6. **Two frames, no double counting:** counts add up to at most the number of titles.
7. **Non-English titles:** language-dependent traits are "Not measured", frames and numbers still work.
8. **Determinism:** same snapshot, same frames and order.
