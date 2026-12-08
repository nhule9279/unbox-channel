# Plan: Vietnamese report and a language switch

Spec (approved 2026-12-08, card in chat, commit `7f8fb215dac2a67dd66923db20eb455344ca7a00` of #78): [Vietnamese report](../specs/2026-12-08-vietnamese-report.md). Uses the approved HTML report spec [2026-12-07-html-report.md](../specs/2026-12-07-html-report.md).

One pull request. Tests first, on fictional fixtures. No change to how a number is computed. The spec file is not edited.

`buildReport` still decides the lines in English. `renderHtml` lays out both languages from the report and from `report.teardown`. It does not compute a median, a ratio or a threshold again. Markdown stdout, JSON string values, the share card and `explain` stay English.

Test 13 reads the glossary's H3-phrase column (`H3_PHRASE` in `src/report/wording.ts`), not the Keep/Change label column (`LINE_LABEL`). The length-below-q25 label starts with a capital on purpose ("Nằm trong một phần tư video ngắn nhất của kênh"). Its H3 phrase starts with a lowercase letter ("nằm trong một phần tư video ngắn nhất của kênh") so it continues "{a} video {phrase}". A test that read the label column would fail that row for the wrong reason.

| Step | Behaviour | Fixture and test | Files |
|---|---|---|---|
| 1 | Both language blocks in one file. Exactly one checked radio (`name="unbox-lang"`, ids `lang-en` and `lang-vi`, labels `English` then `Tiếng Việt`). No `<script`, no external `src`, same CSP. One `esc`, so a hostile title is escaped in both blocks. Inputs are clipped, not `display: none`. | `test/report.test.ts`, hostile title on the fictional channel helper | `src/report/html.ts`, `src/report/wording.ts` |
| 2 | Default and `--lang en` check English. `--lang vi` checks Vietnamese. Any other `--lang` writes an English error, returns 2 (the same code a bad `--top` returns), and writes no report. | CLI on `examples/channels/outliers-channel.json` and `renderHtml` | `src/cli.ts`, `src/report/html.ts` |
| 3 | Every number, date and ratio in the English block appears with the same digits in the Vietnamese block. View grouping stays `en-US`. A comma counts only as a thousands separator, and a percentile's English ordinal (`75th`) is not a second number: the glossary names that percentile in words, and the measured length is the clock. | Fictional channel. The printed grouped figures are `10,000` and `51,000` (a top video is 50,000 times the fixture's wobble). The Vietnamese block does not print `10.000` or `51.000`. | `src/report/html.ts`, `src/report/build.ts` (cadence gap, weekday and counts only, already computed) |
| 4 | Channel name and video titles are the same strings in both blocks. | Hostile-title channel and a normal fictional channel | `src/report/html.ts`, `src/report/timeline-svg.ts` |
| 5 | Vietnamese block contains the English commands and `YOUTUBE_API_KEY`, and not `công thức`, `đảm bảo` or `điểm viral`. | `examples/channels/no-dates-channel.json`, plus a report whose commands are turned on | `src/report/unlock.ts`, `src/report/html.ts` |
| 6 | A Keep line from a known trait id uses the glossary phrase. An id missing from the glossary throws. No English fallback. | `length-below-q25` / `words-short` on the fictional top-vs-rest channel; a line id `trait:missing-trait` | `src/report/wording.ts` |
| 7 | The `not-english` line is still about titles, in both languages. | Fictional titles that are not English | `src/report/wording.ts`, `src/report/unlock.ts` |
| 8 | Same snapshot and same `--lang` produce byte-identical HTML. No `toLocaleString()` without `"en-US"`. | The fictional channel helper, called twice | `src/report/html.ts`, `src/report/timeline-svg.ts` |
| 9 | The hidden language stays hidden in print. The test reads the `@media print` block and requires both `display: none` rules with `!important`. Screen CSS alone does not pass. | The rendered stylesheet | `src/report/html.ts` |
| 10 | Weekday names come from `getUTCDay()` (0 Sunday … 6 Saturday). English and Vietnamese are the glossary row for that index. | Uploads dated on a known UTC Sunday | `src/report/build.ts`, `src/report/wording.ts` |
| 11 | One bilingual HTML file for a fictional 500-video channel stays under 1 MB. Also render `flat-channel.json` and `small-channel.json`. No 500-video file is committed. | Built in the test the same way `test/report.test.ts` builds a channel | `src/report/html.ts` |
| 12 | Vietnamese `<details>` use "và còn {n} nữa" when English says "and {n} more", with the same title and ratio digits. The Vietnamese block has "Bằng chứng" and "Nhiều lượt xem nhất", and not the heading "Most viewed". The English block still has "Most viewed". | A Keep line with `more`, and the English Markdown passed into `renderHtml` | `src/report/html.ts` |
| 13 | Every H3 phrase starts with a lowercase letter. The test reads `H3_PHRASE` only. | The glossary object, including `length-below-q25` | `src/report/wording.ts`, `src/report/headline.ts` |

Headline Vietnamese uses `headline.template` and the numbers already on the teardown (the same trait sort as `headline()`). Timeline captions are drawn twice, same points. Vietnamese Evidence sections are laid out from `report.teardown` in the English Markdown's order. The English view keeps the Markdown `<pre>`.

Unchanged: `src/report/save.ts`, `src/report/card.ts`, `src/teardown.ts`, `src/config.ts`, `src/explain.ts`, README, ROADMAP.md, docs/PRD.md, and this issue's spec.
