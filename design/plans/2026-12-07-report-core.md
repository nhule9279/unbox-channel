# Plan: report core

Specs (approved 2026-12-07, #49): [outperformer label](../specs/2026-12-07-outperformer-label.md), [top vs rest and length](../specs/2026-12-07-top-vs-rest-and-length.md), [title forms](../specs/2026-12-07-title-forms.md), [topic groups](../specs/2026-12-07-topic-groups.md), [thumbnail patterns](../specs/2026-12-07-thumbnail-patterns.md), [inflection point](../specs/2026-12-07-inflection-point.md), [HTML report](../specs/2026-12-07-html-report.md).

One pull request per stage. Every step is test first.

**Who does what (maintainer's request, 2026-12-07).** Stages 3, 4 and 5a are well isolated and go to Grok (`agent:grok`); the rest stays with Claude. Stage 1 lands first: it adds the shared pieces Grok's stages build on (`Trait` in `src/signals/traits.ts`, the `TITLE_FRAMES`, `TOPICS` and `THUMBNAILS` constants in `src/config.ts`). Grok's stages add new files only, and never edit `src/config.ts`, `src/explain.ts`, `src/teardown.ts`, `src/types.ts` or `src/cli.ts`; Claude wires each finished module into the teardown, the top-vs-rest comparison, the output and `explain`, in a follow-up pull request.

| Stage | Owner | Files |
|---|---|---|
| 1 Outperformer label, shared pieces | Claude | `src/config.ts`, `src/stats.ts`, `src/signals/usual-level.ts`, `src/signals/traits.ts`, `src/teardown.ts`, `src/explain.ts` |
| 2 Top vs rest and length | Claude | `src/signals/top-vs-rest.ts`, `src/signals/length.ts`, `src/stats.ts` |
| 3 Title forms | Grok | `src/signals/title-forms.ts`, `src/signals/title-text.ts`, `test/title-forms.test.ts` |
| 4 Topic groups | Grok | `src/signals/topics.ts`, `test/topics.test.ts` |
| 5a Thumbnail measures and cache | Grok | `src/signals/thumbnail-measure.ts`, `src/ingest/thumbnail-cache.ts`, `test/thumbnail-measure.test.ts` |
| 5b Thumbnail families, traits, ingest wiring | Claude | `src/signals/thumbnails.ts`, `src/ingest/thumbnails.ts`, `src/types.ts` |
| 6 Inflection point | Claude | `src/signals/inflection.ts` |
| 7 HTML report and share card | Claude | `src/report/*` |

Grok's issues get the `agent:grok` label only after stage 1 is merged, because the label starts the work. Every step is test first on a fictional fixture, then code. Each stage ends with typecheck, test, build and the example CLI command.

## Stage 1. Outperformer label (#27)

1. `OUTPERFORMER` in `src/config.ts`. Test: values match the spec.
2. `ratioShown` (one decimal, half away from zero) in `src/stats.ts`, used by the label and the printer. Tests: 2.95 → 3.0, 2.94 → 2.9.
3. `outperformer` on each ratio line and `usualLevel.outperformer` counts. Tests: spec cases 1–4.
4. Markdown: Label column and the count sentence, "(provisional)" from the flag. Test: case 5 (no bare label anywhere in output).
5. `explain` entry and README status line. Test: explain names the threshold.

## Stage 2. Top vs rest and length (#7)

1. `mulberry32`, `shuffle`, `quantile`, `permutationP`, `holm` in `src/stats.ts`, each with a small test.
2. `src/signals/top-vs-rest.ts`: groups, trait interface, minimums, rule, shuffle count `max(1000, 40 × m)`. Tests: spec cases 1–8 and many traits (case 9).
3. `src/signals/length.ts`: distribution, periods (quarters or blocks of 10), length traits. Test: case 10.
4. Teardown output (Markdown, JSON), `explain` entries.

## Stage 3. Title forms (#5)

1. Separator split, acronym list, English check in `src/signals/title-text.ts` (not `src/text.ts`, which is copied from Unslop). Tests.
2. Title traits. Tests: each trait on hand-made titles.
3. Masking and frames. Tests: spec cases 1–6.
4. Language fallback, determinism. Tests: cases 7–8.
5. Export `titleForms(snapshot)` and `titleTraits(result): Trait[]`. Wiring into the teardown, output and `explain` is Claude's follow-up.

## Stage 4. Topic groups (#6)

1. Keywords from titles, plural strip, description confirmation. Tests: cases 3, 4.
2. Candidates, merge, greedy groups. Tests: cases 1, 2, 5, 6, 8.
3. Per-group numbers. Test: case 7.
4. Export `topicGroups(snapshot, ratios)` and `topicTraits(result): Trait[]`. Wiring is Claude's follow-up.

## Stage 5. Thumbnail patterns (#40)

5a (Grok):
1. Binary cache files with 7-day expiry in `src/ingest/thumbnail-cache.ts`, using `cacheDir()`. Test: spec case 9.
2. Pixel measures in `src/signals/thumbnail-measure.ts` on generated pixel arrays: brightness, contrast, hues, textShare, largestShare.

5b (Claude):
3. Ingest: cache the JPEG, measure from the cache, keep numbers in the snapshot.
4. Families and traits; agent labels from a file, marked judgment. Tests: cases 2–8.
5. No-image test over every output (case 1); README "Your data".

## Stage 6. Inflection point (#8)

1. Rule and position choice. Tests: cases 1–8.
2. Before/after lines from title forms, groups, length, cadence. Test: case 10.
3. Output, `explain`, determinism (case 11).

## Stage 7. HTML report and share card (#33, #34)

1. `buildReport` with headline templates, key figures, columns, Do this next, unlock registry. Tests 1–6.
2. `renderHtml` with timeline SVG and evidence `<details>`; script-free, escaped. Test 7, 9.
3. Report saved in the cache folder, path printed, `--html <file>`.
4. `buildCard`, `renderCardSvg`, `renderCardPng` (`@resvg/resvg-wasm`, one OFL font, NOTICE). Test 8.
5. `share` command; `explain` entry `report`; README.
