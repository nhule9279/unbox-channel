#!/usr/bin/env node
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { dirname, extname, join } from "node:path";
import { parseArgs } from "node:util";
import { runBreakdownCommand } from "./breakdown-run.ts";
import { runChannelCommand } from "./channel-run.ts";
import { runDiffCommand } from "./diff-run.ts";
import { CHANNELS } from "./config.ts";
import { explainResult } from "./explain.ts";
import { cacheDir } from "./ingest/cache.ts";
import { startMcpServer } from "./mcp.ts";
import { buildReport, type Report } from "./report/build.ts";
import { buildCard, cardText, renderCardPng, renderCardSvg } from "./report/card.ts";
import { renderHtml } from "./report/html.ts";
import { saveReport } from "./report/save.ts";
import { THUMBNAIL_LABELS } from "./signals/thumbnails.ts";
import { runVideoCommand } from "./video-run.ts";
import { VERSION } from "./version.ts";

const HELP = `Unbox: Channel Teardown ${VERSION}

Usage:
  unbox-channel channel <channel...> [--json] [--top <n>] [--lang en|vi] [--html <file>] [--thumbnail-labels <file.json>] [--comment-theme-names <file.json>]
  unbox-channel channel --from <snapshot.json> [--from <snapshot.json> ...] [--json] [--top <n>] [--lang en|vi] [--html <file>] [--thumbnail-labels <file.json>] [--comment-theme-names <file.json>]
  unbox-channel breakdown --from <snapshot.json> [--drop <n>] [--add <video>] [--more <n>] [--confirm] [--json] [--mine <snapshot.json>]
  unbox-channel video [<id or watch URL>] [--transcript <file|->] [--from <snapshot.json>] [--beats <file.json>] [--confirm] [--json]
  unbox-channel diff --title "..." [--against <breakdown.json>] [--json]
  unbox-channel share [--from <report.json>] [--angle "<one line>"] [--show-name] [--out <card.png>]
  unbox-channel explain [signal]
  unbox-channel mcp
  unbox-channel --version

Options:
  --json      Print JSON instead of Markdown.
  --top <n>   How many most viewed and newest videos to list (default 5).
  --lang en|vi  Which language is checked when the HTML report opens (default en). Both languages are in the one file.
  --html <file>  Also write a copy of the HTML report to this file.
              With several channels, one copy per channel: the channel id is added before the extension.
  --thumbnail-labels <file.json>  What each thumbnail shows, labelled by an agent: {"<video id>": ["face", ...]}.
              Labels: ${THUMBNAIL_LABELS.join(", ")}. Lines built from them are marked "judgment".
  --comment-theme-names <file.json>  A name for a comment keyword: {"<keyword>": "<name>"}. The name is marked "judgment".
              The command does not write a name.

Up to ${CHANNELS.maxPerRun} channels. With ${CHANNELS.minShared} or more, one column per channel and a summary row: "seen in N of M channels". One channel prints as before.

share makes a 1200×630 card (PNG) and a text version about what you learned, from the last report
(or --from). The reference channel's name is hidden unless --show-name. The card shows no views,
ratios or labels about the reference channel. Nothing is uploaded.

breakdown prints the videos for a channel breakdown, then reads those videos' transcripts and prints what to keep, what to change to stand apart, what not to copy, and next video ideas. After the transcript walk, it reads those videos' public storyboard preview frames, unless that walk stopped on a refusal. It is not the default command. Give one snapshot with --from. A channel argument is not accepted. --drop removes that position in the printed list (positions start at 1). Repeated --drop refers to the list before those drops. --add takes an 11-character video id or a watch URL and appends it. --more <n> adds that many videos: the next most viewed in the last 12 months, then the next newest. --confirm prints the list and exits before the transcript read. --json prints the breakdown JSON, and the list goes to stderr. The JSON file is written under this machine's cache, and its path is printed. The file contains no transcript and no image. --mine <snapshot.json> adds that channel as a column next to this reference. It takes one snapshot file and does not fetch a live channel.

When the snapshot was not read with an API key and some long-form videos have no exact date, breakdown names those public video pages, reads them, and then prints the list. If YouTube refuses, it stops and does not retry.

video prints one video's hook, structure and pace, then a visual style section from public storyboard preview frames. Give an 11-character video id or a watch URL, or --transcript. --transcript <file> reads a .srt, a .vtt or a .txt file. --transcript - reads pasted text from stdin and has no timestamps. --from gives one snapshot: the channel id, the title, the duration and a transcript already on that video. --beats gives the beat names the caller already decided. --confirm skips the storyboard read. When a transcript fetch would run, --confirm prints the video id and the four transcript sources and exits before the read. When the transcript is a file or paste, --confirm does not exit, and the storyboard read is still skipped. A file or paste is not a transcript fetch. When the command has a video id, the public storyboard preview frames are still read, unless --confirm skips that read, or the transcript walk stopped on a refusal. --json prints the teardown JSON. The number file is written under this machine's cache, and its path is printed. The file contains no transcript, no quote and no image. Storyboard sheets from i.ytimg.com are kept in the local frame cache for 7 days.

diff checks one or more draft titles against saved breakdowns. --title repeats, once per draft. --against repeats, once per breakdown JSON file. With no --against, the newest breakdown JSON in the cache is used. The check reads those files and does not read YouTube. It writes no direction. --json prints the check JSON.

explain prints how each number is computed and the thresholds it uses. Name a signal to print that one.

mcp runs a read-only MCP server on stdin and stdout. teardown_channel returns the same JSON as channel --json (one channel, or several, from arguments or --from snapshots) and does not write the HTML report. explain_signal returns the same text as explain.

The HTML report is saved on this machine, in Unbox's cache folder, and its path is printed.

Reads public data only: the channel's feed and public uploads list (or the YouTube Data API
when YOUTUBE_API_KEY is set), each video's public thumbnail, and storyboard sheets from i.ytimg.com.
Thumbnails and storyboard sheets are kept in the local cache for 7 days and never written anywhere else.
No video or audio is downloaded. Nothing is sent anywhere else.
`;

function parseFailure(err: unknown): string {
  const message = err instanceof Error ? err.message : String(err);
  if (message.includes("--more") && message.includes("argument missing")) return "--more needs a whole number of 1 or more, for example --more 10.\n";
  if (message.includes("--drop") && message.includes("argument missing")) return "--drop needs a whole number of 1 or more.\n";
  if (message.includes("--add") && message.includes("argument missing")) return "--add needs an 11-character video id or a watch URL.\n";
  if (message.includes("--title") && message.includes("argument missing")) return "--title needs a title.\n";
  if (message.includes("--against") && message.includes("argument missing")) return "--against needs a breakdown JSON file.\n";
  if (message.includes("--mine") && message.includes("argument missing")) return "--mine needs a snapshot JSON file.\n";
  return `Could not read the command. ${message}\n`;
}

function parseArgv(argv: string[]) {
  return parseArgs({
    args: argv,
    allowPositionals: true,
    options: {
      from: { type: "string", multiple: true },
      json: { type: "boolean", default: false },
      top: { type: "string" },
      lang: { type: "string" },
      html: { type: "string" },
      angle: { type: "string" },
      "show-name": { type: "boolean", default: false },
      out: { type: "string" },
      "thumbnail-labels": { type: "string" },
      "comment-theme-names": { type: "string" },
      drop: { type: "string", multiple: true },
      add: { type: "string", multiple: true },
      more: { type: "string" },
      confirm: { type: "boolean", default: false },
      transcript: { type: "string" },
      beats: { type: "string" },
      title: { type: "string", multiple: true },
      against: { type: "string", multiple: true },
      mine: { type: "string", multiple: true },
      version: { type: "boolean", default: false },
      help: { type: "boolean", short: "h", default: false },
    },
  });
}

async function main(argv: string[]): Promise<number> {
  let parsed: ReturnType<typeof parseArgv>;
  try {
    parsed = parseArgv(argv);
  } catch (err) {
    process.stderr.write(parseFailure(err));
    return 2;
  }
  const { values, positionals } = parsed;
  if (values.version) {
    process.stdout.write(`${VERSION}\n`);
    return 0;
  }
  const [command, input] = positionals;
  if ((values.mine?.length ?? 0) > 0 && command !== "breakdown") {
    process.stderr.write("--mine belongs to the breakdown command.\n");
    return 2;
  }
  if (values["comment-theme-names"] !== undefined && command !== "channel") {
    process.stderr.write("--comment-theme-names belongs to the channel command.\n");
    return 2;
  }
  if (command === "mcp" && !values.help) {
    await startMcpServer();
    return -1;
  }
  const files = values.from ?? [];
  if (values.help) {
    process.stdout.write(HELP);
    return 0;
  }
  const breakdownOnly = (values.drop?.length ?? 0) > 0 || (values.add?.length ?? 0) > 0 || values.more !== undefined;
  if (breakdownOnly && command !== "breakdown") {
    process.stderr.write("--drop, --add and --more belong to the breakdown command.\n");
    return 2;
  }
  if (values.confirm && command !== "breakdown" && command !== "video") {
    process.stderr.write("--confirm belongs to the breakdown command and the video command.\n");
    return 2;
  }
  if ((values.transcript !== undefined || values.beats !== undefined) && command !== "video") {
    process.stderr.write("--transcript and --beats belong to the video command.\n");
    return 2;
  }
  if (((values.title?.length ?? 0) > 0 || (values.against?.length ?? 0) > 0) && command !== "diff") {
    process.stderr.write("--title and --against belong to the diff command.\n");
    return 2;
  }
  if (command === "breakdown") {
    if (values.top !== undefined || values.lang !== undefined || values.html !== undefined || values.angle !== undefined || values["show-name"] || values.out !== undefined || values["thumbnail-labels"] !== undefined) {
      process.stderr.write("breakdown takes --from, --drop, --add, --more, --confirm, --json and --mine.\n");
      return 2;
    }
    if ((values.mine?.length ?? 0) > 1) {
      process.stderr.write("breakdown takes one --mine.\n");
      return 2;
    }
    const run = await runBreakdownCommand({
      files,
      refs: positionals.slice(1),
      drop: values.drop ?? [],
      add: values.add ?? [],
      ...(values.more !== undefined ? { more: values.more } : {}),
      ...(values.mine?.[0] !== undefined ? { mine: values.mine[0] } : {}),
      confirm: values.confirm,
      json: values.json,
      write: (text) => {
        process.stdout.write(text);
      },
      writeError: (text) => {
        process.stderr.write(text);
      },
    });
    return run.status;
  }
  if (command === "video") {
    if (values.top !== undefined || values.lang !== undefined || values.html !== undefined || values.angle !== undefined || values["show-name"] || values.out !== undefined || values["thumbnail-labels"] !== undefined) {
      process.stderr.write("video takes a video id, --transcript, --from, --beats, --confirm and --json.\n");
      return 2;
    }
    if (files.length > 1) {
      process.stderr.write("video takes one --from.\n");
      return 2;
    }
    const refs = positionals.slice(1);
    if (refs.length > 1) {
      process.stderr.write("video takes one video id.\n");
      return 2;
    }
    const pasted = values.transcript === "-" ? readFileSync(0, "utf8") : undefined;
    const run = await runVideoCommand({
      ...(refs[0] !== undefined ? { ref: refs[0] } : {}),
      ...(values.transcript !== undefined && values.transcript !== "-" ? { transcriptPath: values.transcript } : {}),
      ...(pasted !== undefined ? { stdin: pasted } : {}),
      ...(files[0] !== undefined ? { from: files[0] } : {}),
      ...(values.beats !== undefined ? { beatsPath: values.beats } : {}),
      confirm: values.confirm,
      json: values.json,
      write: (text) => {
        process.stdout.write(text);
      },
      writeError: (text) => {
        process.stderr.write(text);
      },
    });
    return run.status;
  }
  if (command === "diff") {
    if (positionals.length > 1 || files.length > 0 || values.top !== undefined || values.lang !== undefined || values.html !== undefined || values.angle !== undefined || values["show-name"] || values.out !== undefined || values["thumbnail-labels"] !== undefined) {
      process.stderr.write("diff takes --title, --against and --json.\n");
      return 2;
    }
    const run = runDiffCommand({
      titles: values.title ?? [],
      against: values.against ?? [],
      json: values.json,
      write: (text) => {
        process.stdout.write(text);
      },
      writeError: (text) => {
        process.stderr.write(text);
      },
    });
    return run.status;
  }
  if (command === "share") {
    if (files.length > 1) {
      process.stderr.write("share takes one --from.\n");
      return 2;
    }
    return share(files[0], values.angle, values["show-name"], values.out);
  }
  if (command === "explain") return explain(input, positionals);
  const refs = positionals.slice(1);
  if (command !== "channel" || (files.length === 0 && refs.length === 0)) {
    process.stdout.write(HELP);
    return 2;
  }
  const prepared = await runChannelCommand({
    files,
    refs,
    top: values.top,
    lang: values.lang,
    thumbnailLabelsPath: values["thumbnail-labels"],
    commentThemeNamesPath: values["comment-theme-names"],
    json: values.json,
  });
  if (prepared.status === 2) {
    process.stderr.write(prepared.stderr);
    return 2;
  }
  process.stdout.write(prepared.stdout);
  for (const item of prepared.items) {
    const report = buildReport(item.teardown);
    const copyTo = values.html === undefined ? undefined : prepared.items.length === 1 ? values.html : htmlCopy(values.html, item.teardown.channel.id);
    const saved = saveReport(report, renderHtml(report, { markdown: item.markdown, lang: prepared.lang }), copyTo === undefined ? {} : { copyTo });
    process.stderr.write(`Report: ${saved.html}\n${saved.copy ? `Copy: ${saved.copy}\n` : ""}`);
  }
  return 0;
}

/** `--html out/report.html` with several channels writes `out/report-<channel id>.html` for each. */
function htmlCopy(file: string, channelId: string): string {
  const ext = extname(file);
  const stem = ext ? file.slice(0, -ext.length) : file;
  return `${stem}-${channelId.replace(/[^\w-]/g, "_")}${ext || ".html"}`;
}

function explain(signal: string | undefined, positionals: string[]): number {
  if (positionals.length > 2) {
    process.stderr.write("explain takes at most one signal.\n");
    return 2;
  }
  const result = explainResult(signal);
  if (result.stderr) process.stderr.write(result.stderr);
  if (result.stdout) process.stdout.write(result.stdout);
  return result.status;
}

async function share(from: string | undefined, angle: string | undefined, showName: boolean, out: string | undefined): Promise<number> {
  const file = from ?? latestReport();
  if (!file) {
    process.stderr.write("No report found. Run `unbox-channel channel <channel>` first, or give --from <report.json>.\n");
    return 2;
  }
  let report: Report;
  try {
    report = JSON.parse(readFileSync(file, "utf8")) as Report;
  } catch {
    process.stderr.write(`${file} is not an Unbox report. Give the .json saved next to a report (the path is printed when a report is made).\n`);
    return 2;
  }
  if (!report || !Array.isArray((report as { figures?: unknown }).figures)) {
    process.stderr.write(`${file} is not an Unbox report. Give the .json saved next to a report (the path is printed when a report is made).\n`);
    return 2;
  }
  const card = buildCard(report, { ...(angle ? { angle } : {}), showName });
  const png = out ?? file.replace(/\.json$/, "") + "-card.png";
  mkdirSync(dirname(png), { recursive: true });
  writeFileSync(png, await renderCardPng(renderCardSvg(card)));
  process.stdout.write(cardText(card));
  process.stderr.write(`Card: ${png}\n`);
  return 0;
}

function latestReport(): string | undefined {
  const dir = join(cacheDir(), "reports");
  if (!existsSync(dir)) return undefined;
  const files = readdirSync(dir).filter((f) => f.endsWith(".json")).map((f) => join(dir, f));
  return files.sort((a, b) => statSync(b).mtimeMs - statSync(a).mtimeMs)[0];
}

main(process.argv.slice(2)).then(
  (code) => {
    // The MCP server stays up on stdin. Every other command exits with its code.
    if (code >= 0) process.exit(code);
  },
  (err: unknown) => {
    process.stderr.write(`${err instanceof Error ? err.message : String(err)}\n`);
    process.exit(1);
  },
);
