# Roadmap

Where Unbox is going, in order. The reasons and the requirements for each item are in [docs/PRD.md](docs/PRD.md).

Last updated: 2026-12-08. There are no dates here on purpose: items ship when their tests pass, and the order is the commitment.

## Shipped

- **0.1.0** (early release on npm): the `channel` command, which lists the most viewed and newest long-form videos and views relative to the channel's usual level (sorted, not labelled). Not yet run on the calibration sample.
- **0.2.0** (early release on npm): what was on main after 0.1.0. A first calibration run on 5 real channels kept the thresholds and lost no finding; the outperformer share was 12 to 17%, a little above the 5 to 15% target (#17), so the "provisional" marks stay.
  - **R1 (part):** the "outperformer (provisional)" label at 3×, top videos vs the rest (permutation test with Holm correction), length, title forms and repeated title frames, topic groups, and the inflection point (provisional). Several channels side by side was not in this release.
  - **R11 (part):** thumbnail measures (brightness, contrast, colours, large text, largest shape) and families by perceptual hash, compared between top videos and the rest; agent labels from `--thumbnail-labels`, marked judgment. Thumbnails stay in the local cache for 7 days.
  - **R3 (part, before the breakdown):** the channel's own title frame (30% or more of titles) and thumbnail family (50% or more) as "Change" lines.
  - **Reading without a key:** view counts are read for the whole upload history, not only the first 100 videos (#66).
  - **R8 (part):** the HTML report (summary screen, timeline, evidence in one click, Not measured with how to unlock it) and the share card (`share`), which shows no performance numbers and hides the reference channel's name by default. The Vietnamese view and `--lang` were not in this release.

## On main, not yet released

- **`explain`:** `unbox-channel explain` prints how each signal is computed and the thresholds it uses, which live in `src/config.ts`. `unbox-channel explain <signal>` prints one. An unknown name is refused and the names are listed.
- **Several channels:** `unbox-channel channel` takes up to 5 channels (repeat `--from <snapshot.json>`, or several channel arguments). Each channel is torn down on its own. With two or more, Markdown and JSON lead with one column per channel and a summary row "seen in N of M channels". A pattern is listed in that summary only when it passes that signal's own rule in at least 2 channels. A pattern on only one channel stays on that channel's own teardown. The same channel id given more than once is rejected after the inputs resolve, before comparison or any report is written: stderr says `The same channel was given more than once (<id>). Give each channel once.` and the command exits 2. Two channels that only share a display title still compare, and the column header names the channel id. One channel's Markdown, JSON and HTML are unchanged. Saved HTML is still one channel per file; `--html <file>` writes one copy per channel, with the channel id before the extension.
- **Vietnamese HTML report:** the HTML file `channel` saves holds English and Vietnamese. Two controls, labelled English and Tiếng Việt, choose which block is visible. There is no script. `--lang en|vi` sets which control is checked when the file opens (default `en`). Any other value prints `--lang must be en or vi, got "<value>".` on stderr, the command exits 2, and no report is written. The saved path is unchanged: one file, no second file and no `-vi` suffix. `<html lang>` stays `en`; the Vietnamese block is `lang="vi"`. Unbox's own sentences are in Vietnamese. Channel names, video titles, topic keywords and title-frame patterns stay as published. Counts, dates and ratios use the same digits in both languages. The English Evidence section is the English Markdown; the Vietnamese block shows that evidence under Bằng chứng. Commands, flags, paths and the tokens `outperformer`, `(provisional)`, `Not measured` and `Unbox estimate · not YouTube data` stay in English. The `not-english` line still means the titles are not English. Markdown, JSON, the share card and `explain` stay English. With several channels, each HTML file is still one channel and still holds both languages, and the same `--lang` is checked on each file.

## Now

1. **PRD v0.1.** Approved; English copy in [docs/PRD.md](docs/PRD.md).
2. **Repository scaffold.** Workflow, CI, review workflow, templates; public-page reading copied from Unslop with its tests; a minimal `channel` command on a fictional example channel.
3. **Issues and the first spec.** One issue per v0.1 part, labelled for the agent that takes it; a spec for the first signal.

## Next (0.3)

- **R1 Channel teardown:** cadence, title forms, top and newest, topic groups, length, ratio to the channel's usual level (sorted, with an "outperformer (provisional)" label at 3× until calibration), inflection point.
- **Transcript reader for Unbox:** keeps segment timestamps; transcripts read from YouTube are cached on the user's machine for 7 days.
- **R2 Channel breakdown:** 10 videos (5 most viewed in 12 months, 5 newest), `--drop`, `--add`, `--more 10`.
- **R3 Keep / change to stand apart / what not to copy:** every line "seen in N of M" with a recurrence level (high, medium, low, provisional until calibration), policy and evidence level.
- **R4 Video teardown:** hook, structure, pace, with timestamps; short quotes as evidence (hook line, section openers) within a fixed cap.
- **R5 Differentiation check:** draft titles against saved breakdowns.
- **One sentence to a report:** default command is the breakdown, first-run check, the report opens by itself, no wait for confirmation.
- **R8 Report experience:** one-screen summary, evidence in one click, how to unlock each "Not measured", share card that is not a rating of the reference channel; the same summary inside agents as a fixed chat summary (#41).
- **R9 Your channel next to the reference** (`--mine`).
- **R7 Next video ideas:** up to 3 directions (topic, title angle, hook type) from measured evidence.
- **R10 Viewer comment themes** and **R11 thumbnail patterns**, top videos vs the rest.
- **Surfaces:** MCP server, `channel-breakdown` and `video-teardown` skills, Claude Code plugin.
- **Calibration** on more channels and niches on the maintainer's machine (removes the "provisional" marks it supports), then the 0.3 release.

## Later

- **Candidate, not decided: `watch`.** Re-runs the teardown of saved reference channels and shows what is new since the last run. Runs only when the user types it; no background process.
- Draft script check against reference channels.
- Calling the Unslop engine directly instead of copied code.
