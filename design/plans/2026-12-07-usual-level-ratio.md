# Plan: views relative to the channel's usual level

Spec: [design/specs/2026-12-07-usual-level-ratio.md](../specs/2026-12-07-usual-level-ratio.md). Issue: #2.

Each step is test first, then code.

1. **Config.** `src/config.ts` with `USUAL_LEVEL` = window 10, minimum per side 5, channel minimum 20, minimum age 28 days, usual-level floor 100. Test: values match the spec.
2. **Eligibility.** `src/signals/usual-level.ts`, `classify(snapshot, now)`: each video gets one reason or "eligible", in the spec's order; age inferred from newer dated videos. Tests: cases 3, 4, 5, 7.
3. **Window and ratio.** Symmetric window over eligible videos, median, floor, sort by ratio then id. Tests: cases 1, 6, 8.
4. **Channel minimum and counts.** Under 20 eligible: not measured, all eligible under `channelBelowMinimum`. Test: case 2, and `measuredCount` plus `excluded` equals the number of videos in every test.
5. **Determinism.** Test: case 9.
6. **Teardown and output.** `teardownChannel(snapshot, { now })` adds `usualLevel`; Markdown table, label, Limits lines (rounded views, livestreams and premieres, counts per reason). The CLI passes `fetchedAt` or the current time. Tests on the example channel and the CLI.
7. **Explain entry.** `src/explain.ts` with the entry for `usual-level`; test that it names every threshold in the config.
8. **Verify.** typecheck, test, build, example CLI command.
