#!/usr/bin/env node
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { dirname, extname, join } from "node:path";
import { parseArgs } from "node:util";
import { compareChannels, renderChannelsMarkdown } from "./channels.ts";
import { CHANNELS } from "./config.ts";
import { explainResult } from "./explain.ts";
import { cacheDir } from "./ingest/cache.ts";
import { fetchChannel } from "./ingest/youtube.ts";
import { loadSnapshot } from "./ingest/files.ts";
import { buildReport, type Report } from "./report/build.ts";
import { buildCard, cardText, renderCardPng, renderCardSvg } from "./report/card.ts";
import { renderHtml } from "./report/html.ts";
import { saveReport } from "./report/save.ts";
import { THUMBNAIL_LABELS, type ThumbnailLabels } from "./signals/thumbnails.ts";
import { renderMarkdown, teardownChannel, type ChannelTeardown } from "./teardown.ts";
import type { ChannelSnapshot } from "./types.ts";
import { VERSION } from "./version.ts";

const HELP = `Unbox: Channel Teardown ${VERSION}

Usage:
  unbox-channel channel <channel...> [--json] [--top <n>] [--lang en|vi] [--html <file>] [--thumbnail-labels <file.json>]
  unbox-channel channel --from <snapshot.json> [--from <snapshot.json> ...] [--json] [--top <n>] [--lang en|vi] [--html <file>] [--thumbnail-labels <file.json>]
  unbox-channel share [--from <report.json>] [--angle "<one line>"] [--show-name] [--out <card.png>]
  unbox-channel explain [signal]
  unbox-channel --version

Options:
  --json      Print JSON instead of Markdown.
  --top <n>   How many most viewed and newest videos to list (default 5).
  --lang en|vi  Which language is checked when the HTML report opens (default en). Both languages are in the one file.
  --html <file>  Also write a copy of the HTML report to this file.
              With several channels, one copy per channel: the channel id is added before the extension.
  --thumbnail-labels <file.json>  What each thumbnail shows, labelled by an agent: {"<video id>": ["face", ...]}.
              Labels: ${THUMBNAIL_LABELS.join(", ")}. Lines built from them are marked "judgment".

Up to ${CHANNELS.maxPerRun} channels. With ${CHANNELS.minShared} or more, one column per channel and a summary row: "seen in N of M channels". One channel prints as before.

share makes a 1200×630 card (PNG) and a text version about what you learned, from the last report
(or --from). The reference channel's name is hidden unless --show-name. The card shows no views,
ratios or labels about the reference channel. Nothing is uploaded.

explain prints how each number is computed and the thresholds it uses. Name a signal to print that one.

The HTML report is saved on this machine, in Unbox's cache folder, and its path is printed.

Reads public data only: the channel's feed and public uploads list (or the YouTube Data API
when YOUTUBE_API_KEY is set), and each video's public thumbnail, which is kept in the local cache for
7 days and never written anywhere else. No video or audio is downloaded. Nothing is sent anywhere else.
`;

async function main(argv: string[]): Promise<number> {
  const { values, positionals } = parseArgs({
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
      version: { type: "boolean", default: false },
      help: { type: "boolean", short: "h", default: false },
    },
  });
  if (values.version) {
    process.stdout.write(`${VERSION}\n`);
    return 0;
  }
  const [command, input] = positionals;
  const files = values.from ?? [];
  if (command === "share") {
    if (files.length > 1) {
      process.stderr.write("share takes one --from.\n");
      return 2;
    }
    return share(files[0], values.angle, values["show-name"], values.out);
  }
  if (command === "explain" && !values.help) return explain(input, positionals);
  const refs = positionals.slice(1);
  if (values.help || command !== "channel" || (files.length === 0 && refs.length === 0)) {
    process.stdout.write(HELP);
    return values.help ? 0 : 2;
  }
  if (values.lang !== undefined && values.lang !== "en" && values.lang !== "vi") {
    process.stderr.write(`--lang must be en or vi, got "${values.lang}".\n`);
    return 2;
  }
  const lang = values.lang === "vi" ? "vi" : "en";
  if (files.length > 0 && refs.length > 0) {
    process.stderr.write("Give channels as arguments, or as --from files, not both.\n");
    return 2;
  }
  if (files.length + refs.length > CHANNELS.maxPerRun) {
    process.stderr.write(`Up to ${CHANNELS.maxPerRun} channels per run.\n`);
    return 2;
  }
  let top: number | undefined;
  if (values.top !== undefined) {
    top = Number(values.top);
    if (!/^\d+$/.test(values.top) || !Number.isSafeInteger(top) || top < 1) {
      process.stderr.write(`--top needs a whole number of 1 or more, got "${values.top}".\n`);
      return 2;
    }
  }
  let thumbnailLabels: ThumbnailLabels | undefined;
  if (values["thumbnail-labels"] !== undefined) {
    const parsed = readLabels(values["thumbnail-labels"]);
    if (typeof parsed === "string") {
      process.stderr.write(`${parsed}\n`);
      return 2;
    }
    thumbnailLabels = parsed;
  }
  const snapshots: ChannelSnapshot[] = files.map((file) => loadSnapshot(file));
  for (const ref of refs) {
    snapshots.push(
      await fetchChannel(ref, {
        ...(process.env.YOUTUBE_API_KEY ? { apiKey: process.env.YOUTUBE_API_KEY } : {}),
        frames: false,
        comments: false,
        onProgress: (m) => process.stderr.write(`${m}\n`),
      }),
    );
  }
  const duplicate = repeatedChannel(snapshots);
  if (duplicate) {
    process.stderr.write(`The same channel was given more than once (${duplicate}). Give each channel once.\n`);
    return 2;
  }
  const teardowns = snapshots.map((snapshot) => teardownOf(snapshot, top, thumbnailLabels));
  const first = teardowns[0];
  if (teardowns.length === 1 && first) {
    const markdown = renderMarkdown(first);
    process.stdout.write(values.json ? JSON.stringify(first, null, 2) + "\n" : markdown);
    const report = buildReport(first);
    const saved = saveReport(report, renderHtml(report, { markdown, lang }), values.html ? { copyTo: values.html } : {});
    process.stderr.write(`Report: ${saved.html}\n${saved.copy ? `Copy: ${saved.copy}\n` : ""}`);
    return 0;
  }
  const side = compareChannels(teardowns);
  process.stdout.write(values.json ? JSON.stringify(side, null, 2) + "\n" : renderChannelsMarkdown(side));
  for (const teardown of teardowns) {
    const own = renderMarkdown(teardown);
    const report = buildReport(teardown);
    const saved = saveReport(report, renderHtml(report, { markdown: own, lang }), values.html ? { copyTo: htmlCopy(values.html, teardown.channel.id) } : {});
    process.stderr.write(`Report: ${saved.html}\n${saved.copy ? `Copy: ${saved.copy}\n` : ""}`);
  }
  return 0;
}

/** The first channel id that appears twice, after every input has been resolved. */
function repeatedChannel(snapshots: ChannelSnapshot[]): string | undefined {
  const seen = new Set<string>();
  for (const snapshot of snapshots) {
    if (seen.has(snapshot.channel.id)) return snapshot.channel.id;
    seen.add(snapshot.channel.id);
  }
  return undefined;
}

/** The reference time for the 28-day rule: when the snapshot was read, or now for a file without one. */
function teardownOf(snapshot: ChannelSnapshot, top: number | undefined, thumbnailLabels: ThumbnailLabels | undefined): ChannelTeardown {
  const fetched = snapshot.fetchedAt !== undefined ? Date.parse(snapshot.fetchedAt) : Number.NaN;
  const now = Number.isNaN(fetched) ? Date.now() : fetched;
  return teardownChannel(snapshot, { now, ...(top !== undefined ? { top } : {}), ...(thumbnailLabels ? { thumbnailLabels } : {}) });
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

/** A labels file: video id to a list of labels from the fixed list. Returns an error message when it is not one. */
function readLabels(file: string): ThumbnailLabels | string {
  const bad = `${file} is not a thumbnail labels file: give {"<video id>": ["face", ...]} with labels from ${THUMBNAIL_LABELS.join(", ")}.`;
  let raw: unknown;
  try {
    raw = JSON.parse(readFileSync(file, "utf8"));
  } catch {
    return bad;
  }
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return bad;
  const out: ThumbnailLabels = {};
  for (const [id, labels] of Object.entries(raw)) {
    if (!Array.isArray(labels) || !labels.every((l) => (THUMBNAIL_LABELS as readonly unknown[]).includes(l))) return bad;
    out[id] = labels;
  }
  return out;
}

function latestReport(): string | undefined {
  const dir = join(cacheDir(), "reports");
  if (!existsSync(dir)) return undefined;
  const files = readdirSync(dir).filter((f) => f.endsWith(".json")).map((f) => join(dir, f));
  return files.sort((a, b) => statSync(b).mtimeMs - statSync(a).mtimeMs)[0];
}

main(process.argv.slice(2)).then(
  (code) => process.exit(code),
  (err: unknown) => {
    process.stderr.write(`${err instanceof Error ? err.message : String(err)}\n`);
    process.exit(1);
  },
);
