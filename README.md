# Unbox: Channel Teardown

**English** · [Tiếng Việt](docs/readme/README.vi.md)

[![npm version](https://img.shields.io/npm/v/unbox-channel?style=flat-square)](https://www.npmjs.com/package/unbox-channel) [![npm downloads](https://img.shields.io/npm/dm/unbox-channel?style=flat-square)](https://www.npmjs.com/package/unbox-channel) [![CI](https://img.shields.io/github/actions/workflow/status/udify-hq/unbox-channel/ci.yml?branch=main&style=flat-square&label=CI)](https://github.com/udify-hq/unbox-channel/actions/workflows/ci.yml) [![license](https://img.shields.io/badge/license-Apache--2.0-blue?style=flat-square)](LICENSE) [![sister project: unslop-channel](https://img.shields.io/badge/sister_project-unslop--channel-8A2BE2?style=flat-square)](https://github.com/udify-hq/unslop-channel) [![unbox-channel MCP server – quality and maintenance score on Glama](https://glama.ai/mcp/servers/nhule9279/unbox-channel/badges/score.svg)](https://glama.ai/mcp/servers/nhule9279/unbox-channel)

**Learn from top channels without becoming a copy.**

![Sample Unbox report for a fictional channel, Volt Bench Repairs: a one-line finding, four key figures, every video's views against the channel's usual level with three standouts in magenta, and three columns: Keep, Change to stand apart, Do this next, each line with "N of 9"](.github/assets/report.png)

<sub>Sample of the planned HTML report's first screen (after 0.2.0), on a fictional channel. Not real output yet.</sub>

Unbox takes a YouTube channel apart from public data: upload cadence, title forms, top and newest videos, topic groups, length, and which videos did well against the channel's own usual level. Then it breaks down the hook, structure and pace of its videos, and tells you two things: what system is worth keeping, and what you have to change so your channel does not become a copy. Every line says how often it was seen ("seen in 7 of 10 videos") and which videos show it.

> **Status: 0.2.0, an early release.** The `channel` command lists the most viewed and newest long-form videos with views relative to the channel's usual level, gives videos at 3.0× or more an "outperformer (provisional)" label, and tries top videos vs the rest on length, title forms and repeated title frames, topic groups, and thumbnail measures and families, with the inflection point (provisional). It saves an HTML report in the cache folder and prints its path, and `share` draws a share card from it. A first calibration run on 5 real channels kept the thresholds; the "provisional" marks stay until a wider run supports them. On `main`, ahead of the next release, `explain` prints how each number is computed and the thresholds it uses; `explain <signal>` prints one. `channel` also takes up to 5 channels and, with two or more, leads Markdown and JSON with one column per channel and a summary row "seen in N of M channels". The HTML report on `main` is one file with English and Vietnamese; `--lang en|vi` sets which is checked when the file opens (default `en`). Markdown, JSON, the share card and `explain` stay English. The Markdown on `main` also has an Upload cadence section and the first long-form upload; `explain cadence` prints how that number is computed. This is on `main` and was not in release 0.2.0. On `main`, `unbox-channel mcp` is a read-only MCP server with `teardown_channel` (the same JSON as `channel --json`) and `explain_signal` (the same text as `explain`). It does not write the HTML report. `break_down_channel`, `teardown_video` and `check_differentiation` are not on the server. On main, the skills `channel-breakdown` and `video-teardown` only word a result that code returned; they never produce a number. A Claude Code plugin installs those skills with the MCP server. The plugin starts the server with `npx -y github:udify-hq/unbox-channel mcp`, because the published npm package 0.2.0 does not include `mcp`. On `main`, ahead of the next release, `breakdown --from <snapshot.json>` prints the selected list (up to 5 most-viewed long-form videos from the last 365 days and up to 5 newest long-form videos, with no repeated video id) and the transcript sources, then reads those videos' transcripts with the existing reader, then prints keep, change to stand apart, and what not to copy. `--confirm` prints the list and exits 0 before the transcript read. Without `--confirm`, it prints the list and then reads. Stderr on that pause is `Paused before reading transcripts. Run the same command without --confirm to read them.` A live channel argument is refused with an English error. When the snapshot was not read with an API key, missing exact dates may be read from candidate video pages before the list is printed. That is a date read. `channel` stays the default command. `breakdown` is not the default, and `break_down_channel` is not an MCP tool. `unbox-channel video` measures one video's hook, structure and pace. Visual style is not in this command. `teardown_video` is not an MCP tool, and there is no HTML video report. Saved number files hold no transcript and no quote text. This is on `main` and was not in release 0.2.0. See [ROADMAP.md](ROADMAP.md) and the requirements in [docs/PRD.md](docs/PRD.md).

**Sister project:** [Unslop: AI Channel Check](https://github.com/udify-hq/unslop-channel) checks your own channel against YouTube's policies on repetitive and reused content before you publish. Use Unbox to learn from other channels, and Unslop to check that your own does not become repetitive.

## What you get (planned, after 0.2.0)

- **Channel teardown** of a reference channel. On `main`, `channel` also compares up to 5 channels side by side, and each channel's teardown includes upload cadence and the first long-form upload.
- **Channel breakdown** of 10 representative videos: **keep**, **change to stand apart** and **what not to copy** (the reference channel's signature), each line with a count and evidence. On `main`, ahead of the next release, `breakdown --from` prints the selected list, reads those videos' transcripts, and prints keep, change to stand apart, and what not to copy. Recurrence level is on keep lines only, and stays provisional until calibration. The shared check for short evidence quotes is on main after #94. Breakdown quotes stay empty until a caller attaches one. Series names are not computed.
- **Video teardown** of one video. On `main`, ahead of the next release, `unbox-channel video` measures the hook (the first 30 seconds), structure (named beats) and pace (words per minute, questions per 1,000 words, and you/your per 1,000 words, per kept beat). Each number sits next to the median of other videos of the same channel only when at least 5 other videos have saved analysis results. Quotes come only from `selectQuotes`, within the principle 8 cap. Breakdown quotes stay empty. Without timestamps, positions are estimated from word count and labelled "estimated from word count". Visual style (editing pace, footage type, on-screen text, colour, from public preview frames) is not in this command.
- **Differentiation check** of your draft titles against the channels you broke down.
- **Next video ideas**: up to 3 directions for your next video (topic, title angle, hook type), each with the evidence it rests on.
- **What viewers say and what thumbnails show** on top videos compared with the rest.
- **Your channel next to theirs** (`--mine`).

One sentence or one command with a channel is enough: the report opens by itself, and inside an agent (Claude Code, Claude desktop or claude.ai, Codex, Cursor) the same summary will appear in the chat. Its first screen sums up the channel, every line opens its evidence, and a share card shows what you learned and your own angle, without the other channel's numbers or name unless you add it.

## Try it

```bash
npx unbox-channel channel @somechannel                 # reads public pages, no key needed
npx unbox-channel channel @somechannel --json
YOUTUBE_API_KEY=... npx unbox-channel channel @somechannel
```

Node 22 or later. From a clone, with the invented example channel:

```bash
git clone https://github.com/udify-hq/unbox-channel && cd unbox-channel
npm install && npm run build
node dist/cli.js channel --from examples/channels/outliers-channel.json
node dist/cli.js channel --from examples/channels/outliers-channel.json --from examples/channels/flat-channel.json   # two channels, side by side (on main)
node dist/cli.js channel --from examples/channels/outliers-channel.json --lang vi   # HTML checks Tiếng Việt (on main)
node dist/cli.js share --angle "My own angle"           # card from the last report (on main)
node dist/cli.js explain                                # how each number is computed (on main)
node dist/cli.js explain length                         # one signal
node dist/cli.js explain cadence                        # upload cadence and the first long-form upload (on main)
node dist/cli.js breakdown --from examples/channels/outliers-channel.json --confirm   # prints the list and exits before the transcript read (on main)
node dist/cli.js explain breakdown-selection            # how that list is chosen (on main)
node dist/cli.js explain video-teardown                 # hook, structure and pace of one video (on main)
node dist/cli.js mcp                                    # read-only MCP server on stdin/stdout (on main)
```

On `main`, `channel` saves a self-contained HTML report (no script, no images) in the cache folder and prints its path; `--html <file>` also writes a copy. Title frames and thumbnail families used across much of the channel appear as "Change" lines. `--thumbnail-labels <file.json>` adds what each thumbnail shows, as labelled by an agent; lines built from those labels are marked "judgment". `share` draws a 1200×630 PNG and a text version about what you learned. It shows no views or ratios, and it hides the other channel's name unless you add `--show-name`. `explain` prints how each number is computed and the thresholds it uses. Name a signal to print that one.

That HTML file holds both languages. Two controls at the top, labelled English and Tiếng Việt, choose which block is visible. There is no script. `--lang en|vi` only sets which control is checked when the file opens; the default is `en`. Any other value prints `--lang must be en or vi, got "<value>".` on stderr, exits 2, and writes no report. The saved path is unchanged: one file, with no second file and no `-vi` suffix, and `--html <file>` copies that same file. `<html lang>` stays `en`. The Vietnamese block is `lang="vi"`. Unbox's own sentences in that block are in Vietnamese, except the upload-cadence evidence and the limits lines that have no Vietnamese wording. Channel names, video titles, topic keywords and title-frame patterns stay as published. Counts, dates and ratios use the same digits in both languages (`12,000`, `YYYY-MM-DD`, `5.2×`). The English block's Evidence section is the English Markdown. The Vietnamese block shows that evidence under Bằng chứng. It does not include the rest of that English Markdown. Its cadence part is the English section, under the heading Nhịp đăng. Limits and Giới hạn add an English Not measured sentence from this section only when some video that is not a known Short has no exact date. When every such video has an exact date, that sentence is absent, even when fewer than 10 long-form videos have an exact date. When a video lacks a date and the first upload is not measured, the sentence is that first-upload reason: "Not measured: the oldest long-form video has no exact date…" when the oldest known long-form video has no exact date, or "Not measured: no long-form videos." when there is no known long-form video. When a video lacks a date, the oldest known long-form video has an exact date, and cadence is not measured, the sentence is the cadence Not measured sentence. When that oldest video has an exact date and cadence is measured, no such sentence is added, even if another video has no exact date. Whenever the channel has a known long-form video, Giới hạn also shows this English sentence: "Livestreams and premieres are not told apart. One that is long-form and dated is counted as an upload." The usual-level sentence about a premiere's first days stays Vietnamese. The cadence key figure's wording is translated. The column headings in the Vietnamese block are Giữ lại, Thay đổi để khác biệt and Làm tiếp theo. Commands, flags, paths and the tokens `outperformer`, `(provisional)`, `Not measured` and `Unbox estimate · not YouTube data` stay in English. The `not-english` line still means the titles are not English. Markdown on stdout, the JSON report, the share card and `explain` stay English. With several channels, each HTML file is still one channel and still holds both languages, and the same `--lang` is checked on each file.

`channel` takes up to 5 channels: repeat `--from <snapshot.json>`, or pass several channel arguments. Each channel is torn down on its own. With two or more, Markdown and JSON lead with one column per channel and a summary row "seen in N of M channels". A pattern is listed in that summary only when it passes that signal's own rule in at least 2 channels. A pattern on only one channel stays on that channel's own teardown. The same channel id given more than once is rejected after the inputs resolve, before comparison or any report is written: stderr says `The same channel was given more than once (<id>). Give each channel once.` and the command exits 2. Two channels that only share a display title still compare, and the column header names the channel id. One channel's Markdown, JSON and HTML are unchanged. Saved HTML is still one channel per file; with several channels, `--html <file>` writes one copy per channel, with the channel id before the extension.

On `main`, ahead of the next release and not in 0.2.0, each channel's Markdown has an Upload cadence section. The same counts are on the teardown JSON as `cadence`. With several channels, that section stays on each channel's own teardown. The side-by-side summary stays title traits, title frames, topic groups, traits more common among top videos, thumbnail families and the inflection point. `explain` lists `cadence` after `length`, and `explain cadence` prints how the section is computed.

The first upload is the oldest known long-form video, a known length over 180 seconds, and only when that video has an exact date. A later dated video is not used instead. Shorts and videos of unknown length older than that video are counted, and they are not the first long-form upload. Channel age runs from that first long-form date to the snapshot time. The snapshot time is the time passed into the teardown, or the snapshot's `fetchedAt` when that parses. The teardown does not read the clock. With no snapshot time, or a snapshot time before that date, channel age is not measured.

Cadence is videos per month, the median gap and the UTC weekday, for the whole history and per calendar quarter. The minimum is 10 dated long-form videos. The 80% dated-share gate is not applied to this section. A month is 30 days. Videos per month is the dated long-form count divided by the span from the first dated long-form upload to the latest, measured in months of 30 days. That span ends at the latest dated long-form upload. A span under 30 days is the count and the span, and there is no monthly rate. The median is of the unrounded gaps between known long-form uploads, rounded only for display. A gap that spans undated known long-form uploads is divided by the uploads it spans. Below 10 dated long-form videos, videos per month, the median gap, the weekday and the quarters say Not measured, with the existing hint to set `YOUTUBE_API_KEY`. First upload and channel age stay under their own rules: one dated oldest long-form video is enough. Weekdays are listed Sunday-first as "seen in N of M". A quarter is a row when it has at least one dated long-form video. A calendar quarter with fewer than 3 dated long-form videos shows n/a for the rate, the gap and the weekday, and still shows the dated count. A gap that crosses a quarter boundary stays in the whole-history median and in neither quarter. The section says "Counts of public upload dates. Correlation, not cause." It carries no "Unbox estimate · not YouTube data" label and no provisional mark. A long-form dated livestream or premiere is counted as an upload.

The HTML cadence figure is unchanged. It still needs 10 videos on its list with an exact date and at least 80% of that list dated, and it rounds each gap before the median. Its median can differ from the section. The section can be measured while the figure stays Not measured. When the figure is measured and the oldest long-form video has an exact date, the lead is "{wording} uploads since YYYY-MM" from that date. In the Vietnamese block the same lead is "Đăng {wording} từ YYYY-MM". When that video has no exact date, the lead is left out. The Markdown header gives the source, the long-form count and the median length. It does not carry a first-upload clause.

On `main`, ahead of the next release and not in 0.2.0, `breakdown --from <snapshot.json>` selects the videos for a channel breakdown and prints that list and the transcript sources. It takes one snapshot. A live channel argument is refused with an English error: `A channel argument is not accepted by breakdown. This command reads a snapshot with --from. A live fetch is a later command.` The command selects up to 5 most-viewed long-form videos from the last 365 days and up to 5 newest long-form videos, with no repeated video id. Long-form here is a known length over 180 seconds. A known length of 180 seconds or less is left out and counted, and a video with no known length is left out and counted. On a duplicate, the most-viewed group keeps the video and the newest group takes the next one. The newest group follows snapshot order among long-form videos, and it is not limited to the 365-day window. A missing date does not move a video in that group. Most viewed is the public view count, highest first, then video id. A video with no numeric view count is not in that ranking. The window is 365 days ending at the snapshot's `fetchedAt` when that parses, and the start instant is inside. With no parseable `fetchedAt`, the most-viewed group is not selected. The printed heading calls that window the last 12 months. The command prints the transcript sources, in this order: a file you provide, this machine's cache from the last 7 days, a public caption track, the transcript panel in Chrome. After the list, it reads those videos' transcripts with that reader, then prints keep, change to stand apart, and what not to copy. It does not write the R4 video teardown. It is not the default command. `channel` stays the default. `break_down_channel` is not an MCP tool.

`--drop` removes that position in the printed list. Positions start at 1. Repeated `--drop` refers to the list before those drops. `--add` takes an 11-character video id or a watch URL and appends it. `--more <n>` adds that many videos: the next most viewed in the last 365 days, then the next newest. `--confirm` prints the list and exits 0 before the transcript read. Stderr says `Paused before reading transcripts. Run the same command without --confirm to read them.` Without `--confirm`, the command prints the list and then reads. Drops are applied, then adds, then `--more`. `--drop`, `--add`, `--more` and `--confirm` belong to `breakdown`.

When the snapshot was not read with an API key, and fewer than 5 long-form videos in the window already have an exact date, `breakdown` names the undated long-form videos that have a numeric view count, most viewed first, and reads those public video pages for the missing exact dates before it prints the list. The walk stops once 5 long-form videos in the window have an exact date, or when the pages run out. That is a date read, not a transcript read. If YouTube refuses, it stops and does not retry. Livestreams and premieres are not told apart. A long-form one can be selected. `explain breakdown-selection` prints how the selection is computed. The 5 and the 5, and the 365-day window, are the definition of this list. They are not a threshold waiting on calibration, and the list has no provisional mark.

Transcript patterns need at least 6 readable transcripts, whatever the selection size. Below that they are not measured. The shared check for short evidence quotes is on main after #94. The cap is one sentence of at most 25 words, at most 5 quotes per video, and quote words divided by transcript words at most 0.10; never two consecutive sections and never a full script. It is not a calibrated threshold. Breakdown quotes stay empty until a caller attaches one. Saved breakdown JSON has no quote text. The `video` command can attach a quote through `selectQuotes`. Breakdown quotes stay empty. A five-token window is not printed. When the floor is met, each distinct five-token window that occurs in at least two readable videos is its own line. Series names are not computed: `Not measured: series names. A named phrase is not defined.` Recurrence level is on keep lines only, and stays provisional until calibration. The JSON file is `<cache dir>/breakdowns/<channel id>.json` and contains no transcript. The path is printed on stderr. `--json` prints the same object to stdout, and the list goes to stderr. `explain breakdown` prints how these lines are computed, prints that cap, and still prints `Quotes stay empty until #28`. This was not in release 0.2.0.

On `main`, ahead of the next release and not in 0.2.0, `unbox-channel video [<id or watch URL>] [--transcript <file|->] [--from <snapshot.json>] [--beats <file.json>] [--confirm] [--json]` measures one video's hook, structure and pace. It takes one video id or watch URL, and at most one `--from`. The hook is the first 30 seconds. A segment counts when its start is strictly below 30, and the whole segment counts. A start of exactly 30, or a missing start, is outside. With no such segment and a known duration, the hook is a word-index cut labelled "estimated from word count". A question counts only when the whole sentence is inside that cut. With no timestamps and no duration, the hook is not measured. A question is a sentence that ends with `?`. You/your counts the words `you` and `your`. A number in the hook is a word that starts with a digit. Structure is the beats the caller named in `--beats`: opening, main question, body, turn and ending, one of each, in the caller's order. The main question's second is the read start of the beat named main question. The command does not choose which question that is. A beat with no read time is placed from its word index and labelled "estimated from word count". Pace is one row per kept beat: words per minute, questions per 1,000 words, and you/your per 1,000 words. Length is reported for body and ending. Words per minute need a measured length in seconds. A late turn stays not measured: `Not measured: late turn. No share is defined.` The turn's own share is still printed. Against the channel, each number sits next to the median of other videos of the same channel, only when at least 5 other videos have saved analysis results for that field. This video is not part of its own median. Below that floor, only this video's numbers. The 30 seconds and the floor of 5 are the numbers R4 and section 9 state. They are not a calibrated threshold, and there is no provisional mark. The median is a median of counts. It carries no "Unbox estimate · not YouTube data" label. Quotes come only from `selectQuotes`, within the principle 8 cap. An estimated second is not passed. With no video id, the counts are still computed and no quote is attached. Breakdown quotes stay empty. `explain breakdown` still prints `Quotes stay empty until #28`. A transcript the user gives is measured even below 20 words. A fetched transcript under 20 words stays `Not measured: no narration.` `--confirm`, when a fetch would run, prints the video id and the four transcript sources and exits 0 before the read. A file or paste is not a fetch. Saved number files are `<cache dir>/video-teardowns/<channel id>/<video id>.json`. They hold the video id, the channel id, the title when the command has one, and the numbers. They hold no transcript and no quote text. They stay until the next run of that video overwrites them. The path is printed on stderr. `--json` prints the teardown JSON. The command does not write an HTML report. `teardown_video` is not an MCP tool. Visual style is R6 and is not in this command. `channel` stays the default. `explain video-teardown` prints how these numbers are computed.

## Why you can trust the number

- Every number is computed by code from public data. A language model may explain a result; it never produces the number.
- The same input gives the same output.
- Results describe what videos have in common ("seen in N of M"), never what causes views. There is no viral score and no prediction of views or revenue.
- Until calibration on real channels supports a threshold, any label (such as "outperformer" at 3× the usual level) is marked "provisional".
- Below the data minimum a part says "Not measured", with the reason.
- Numbers that compare a video with the channel's usual level are labelled "Unbox estimate · not YouTube data".

## Use it from your agent

On main, `unbox-channel mcp` is a read-only MCP server. The tools that exist today are `teardown_channel` (the same JSON as `channel --json`, for one channel or up to 5, including `--from` snapshots) and `explain_signal` (the same text as `explain`). The server does not write the HTML report. `breakdown` on `main` prints the selected list from `--from`, reads those transcripts, and prints keep, change to stand apart, and what not to copy. It is not an MCP tool. `video` on `main` measures one video's hook, structure and pace. It is not an MCP tool. `break_down_channel`, `teardown_video` and `check_differentiation` are not on the server. The skills `channel-breakdown` and `video-teardown` only word a result those tools returned. They never produce a number.

The Claude Code plugin installs the skills and the server:

```text
/plugin marketplace add udify-hq/unbox-channel
/plugin install unbox-channel@unbox
```

The plugin starts the server with `npx -y github:udify-hq/unbox-channel mcp`. That installs the default branch, which has the `mcp` command. The published npm package 0.2.0 does not, so the plugin does not pin `unbox-channel@0.2.0`. See [ROADMAP.md](ROADMAP.md). Inside an agent, the same summary will appear in the chat:

![Mock of the planned Unbox summary inside a Claude chat, for a fictional channel: a headline, four key figures, next video ideas, what to learn and what not to copy, each with "seen in N of M"](.github/assets/chat-summary.png)

<sub>Mock of the planned chat summary, on a fictional channel. Not real output yet.</sub>

## Your data

- Unbox runs on your machine. No account, no telemetry.
- It reads public YouTube pages (`www.youtube.com`), and the YouTube Data API (`www.googleapis.com`) only when `YOUTUBE_API_KEY` is set. It also reads each video's public thumbnail (`i.ytimg.com`) to measure it.
- It caches the public upload list, and the transcripts it reads from public video pages, on your machine for up to 7 days (set `UNBOX_CACHE_DIR` to move it). Thumbnails are kept in that cache for 7 days too and never leave your machine; only numbers measured from them reach a report. Later versions will cache public preview frames the same way. The cache never leaves your machine, and reports never contain images.
- It never downloads video or audio, never signs in, and stops at the first refusal from YouTube.

Reading public pages outside the official API is a risk we accept and state openly.

## What it will not do

- Predict views, virality or revenue.
- Help you imitate another channel, or reproduce other creators' scripts. It quotes only a short line as evidence (one sentence, a few per video, with its timestamp).
- Publish rankings of channels.
- Rate another creator's channel for policy risk.
- Analyse Shorts.

## How it is built

TypeScript, Node 22+. The public-page reader is copied from [Unslop: AI Channel Check](https://github.com/udify-hq/unslop-channel), a sister tool that checks your own channel against YouTube's repetitive-content policy (see [NOTICE](NOTICE)). Contributions: [CONTRIBUTING.md](CONTRIBUTING.md) and [AGENTS.md](AGENTS.md).

## Roadmap

The ordered plan is in [ROADMAP.md](ROADMAP.md), and the requirements behind it are in [docs/PRD.md](docs/PRD.md).

- [x] 0.1.0: the `channel` command (most viewed and newest long-form videos, views relative to the channel's usual level, sorted, not labelled)
- [x] 0.2.0: the "outperformer (provisional)" label, top videos vs the rest (length, title forms, topic groups, thumbnails), the HTML report and the share card
- [x] On main, after 0.2.0: `explain` prints how each number is computed and the thresholds it uses
- [x] On main, after 0.2.0: several channels side by side (up to 5; with two or more, one column per channel and "seen in N of M channels")
- [x] On main, after 0.2.0: the HTML report is one file in English and Vietnamese; `--lang en|vi` chooses which is checked (default `en`)
- [x] On main, after 0.2.0: upload cadence and the first long-form upload (10 dated long-form videos; the HTML cadence figure is unchanged)
- [x] On main, after 0.2.0: MCP server (`unbox-channel mcp`) with `teardown_channel` and `explain_signal`
- [x] On main, after 0.2.0: `breakdown --from` prints the selected list (up to 5 most-viewed long-form videos from the last 365 days and up to 5 newest, no repeated video id) and the transcript sources, then reads those transcripts and prints keep, change to stand apart, and what not to copy. `--confirm` exits 0 before the read. The readable floor is 6, whatever the selection size. The shared check for short evidence quotes is on main after #94. Breakdown quotes stay empty until a caller attaches one. Recurrence level is on keep lines only and stays provisional. `channel` stays the default. `break_down_channel` is not an MCP tool
- [ ] Channel teardown: title forms, topic groups, length
- [ ] Quotes in a breakdown (the shared check is on main after #94; breakdown quotes stay empty until a caller attaches one), and series names
- [x] On main, after 0.2.0: `unbox-channel video` measures one video's hook, structure and pace. Quotes come only from `selectQuotes`, within the principle 8 cap. Breakdown quotes stay empty. No visual style, no MCP `teardown_video`, no HTML video report. Saved number files hold no transcript and no quote text
- [ ] Visual style: editing pace, footage type, on-screen text, colour, from public preview frames
- [ ] Differentiation check for draft titles, next video ideas, your channel next to theirs
- [x] On main, after 0.2.0: agent skills `channel-breakdown` and `video-teardown` (they only word a result; they never produce a number), and a Claude Code plugin that installs them with the MCP server
- [ ] Chat summary inside agents, and the remaining MCP tools
- [ ] Calibration on more real channels, then the 0.3 release

## Prior art

vidIQ Outliers, 1of10, OutlierKit, NexLev, Subscribr and kirbah/mcp-youtube compare videos with a channel's average or score them with AI. Unbox is open source, local, publishes its formulas, and adds the "change to stand apart" part. Details in [docs/PRD.md](docs/PRD.md#12-prior-art-and-the-gap).

## Contributing

Got a result you think is wrong? Open a [wrong call report](https://github.com/udify-hq/unbox-channel/issues/new?template=wrong-call.md). Confirmed wrong calls become test fixtures, always fictional.

Good places to start are fictional example channels, wording and translations. See [CONTRIBUTING.md](CONTRIBUTING.md) and [AGENTS.md](AGENTS.md).

## License

Apache-2.0. Not affiliated with YouTube or Google.
