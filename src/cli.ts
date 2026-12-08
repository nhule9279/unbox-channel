#!/usr/bin/env node
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { dirname, extname, join } from "node:path";
import { parseArgs } from "node:util";
import { runChannelCommand } from "./channel-run.ts";
import { CHANNELS } from "./config.ts";
import { explainResult } from "./explain.ts";
import { cacheDir } from "./ingest/cache.ts";
import { startMcpServer } from "./mcp.ts";
import { buildReport, type Report } from "./report/build.ts";
import { buildCard, cardText, renderCardPng, renderCardSvg } from "./report/card.ts";
import { renderHtml } from "./report/html.ts";
import { saveReport } from "./report/save.ts";
import { THUMBNAIL_LABELS } from "./signals/thumbnails.ts";
import { VERSION } from "./version.ts";

const HELP = `Unbox: Channel Teardown ${VERSION}

Usage:
  unbox-channel channel <channel...> [--json] [--top <n>] [--lang en|vi] [--html <file>] [--thumbnail-labels <file.json>]
  unbox-channel channel --from <snapshot.json> [--from <snapshot.json> ...] [--json] [--top <n>] [--lang en|vi] [--html <file>] [--thumbnail-labels <file.json>]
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

Up to ${CHANNELS.maxPerRun} channels. With ${CHANNELS.minShared} or more, one column per channel and a summary row: "seen in N of M channels". One channel prints as before.

share makes a 1200×630 card (PNG) and a text version about what you learned, from the last report
(or --from). The reference channel's name is hidden unless --show-name. The card shows no views,
ratios or labels about the reference channel. Nothing is uploaded.

explain prints how each number is computed and the thresholds it uses. Name a signal to print that one.

mcp runs a read-only MCP server on stdin and stdout. teardown_channel returns the same JSON as channel --json (one channel, or several, from arguments or --from snapshots) and does not write the HTML report. explain_signal returns the same text as explain.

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
  if (command === "mcp" && !values.help) {
    await startMcpServer();
    return -1;
  }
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
  const prepared = await runChannelCommand({
    files,
    refs,
    top: values.top,
    lang: values.lang,
    thumbnailLabelsPath: values["thumbnail-labels"],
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
