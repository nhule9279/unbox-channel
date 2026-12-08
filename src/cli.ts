#!/usr/bin/env node
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { parseArgs } from "node:util";
import { explainResult } from "./explain.ts";
import { cacheDir } from "./ingest/cache.ts";
import { fetchChannel } from "./ingest/youtube.ts";
import { loadSnapshot } from "./ingest/files.ts";
import { buildReport, type Report } from "./report/build.ts";
import { buildCard, cardText, renderCardPng, renderCardSvg } from "./report/card.ts";
import { renderHtml } from "./report/html.ts";
import { saveReport } from "./report/save.ts";
import { THUMBNAIL_LABELS, type ThumbnailLabels } from "./signals/thumbnails.ts";
import { renderMarkdown, teardownChannel } from "./teardown.ts";
import { VERSION } from "./version.ts";

const HELP = `Unbox: Channel Teardown ${VERSION}

Usage:
  unbox-channel channel <@handle | channel URL | channel ID> [--json] [--top <n>] [--html <file>] [--thumbnail-labels <file.json>]
  unbox-channel channel --from <snapshot.json> [--json] [--top <n>] [--html <file>] [--thumbnail-labels <file.json>]
  unbox-channel share [--from <report.json>] [--angle "<one line>"] [--show-name] [--out <card.png>]
  unbox-channel explain [signal]
  unbox-channel --version

Options:
  --json      Print JSON instead of Markdown.
  --top <n>   How many most viewed and newest videos to list (default 5).
  --html <file>  Also write a copy of the HTML report to this file.
  --thumbnail-labels <file.json>  What each thumbnail shows, labelled by an agent: {"<video id>": ["face", ...]}.
              Labels: ${THUMBNAIL_LABELS.join(", ")}. Lines built from them are marked "judgment".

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
      from: { type: "string" },
      json: { type: "boolean", default: false },
      top: { type: "string" },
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
  if (command === "share") return share(values.from, values.angle, values["show-name"], values.out);
  if (command === "explain" && !values.help) return explain(input, positionals);
  if (values.help || command !== "channel" || (!input && !values.from)) {
    process.stdout.write(HELP);
    return values.help ? 0 : 2;
  }
  let top: number | undefined;
  if (values.top !== undefined) {
    top = Number(values.top);
    if (!/^\d+$/.test(values.top) || !Number.isSafeInteger(top) || top < 1) {
      process.stderr.write(`--top needs a whole number of 1 or more, got "${values.top}".\n`);
      return 2;
    }
  }
  const snapshot = values.from
    ? loadSnapshot(values.from)
    : await fetchChannel(input!, {
        ...(process.env.YOUTUBE_API_KEY ? { apiKey: process.env.YOUTUBE_API_KEY } : {}),
        frames: false,
        comments: false,
        onProgress: (m) => process.stderr.write(`${m}\n`),
      });
  // The reference time for the 28-day rule: when the snapshot was read, or now for a file without one.
  const fetched = snapshot.fetchedAt !== undefined ? Date.parse(snapshot.fetchedAt) : Number.NaN;
  const now = Number.isNaN(fetched) ? Date.now() : fetched;
  let thumbnailLabels: ThumbnailLabels | undefined;
  if (values["thumbnail-labels"] !== undefined) {
    const parsed = readLabels(values["thumbnail-labels"]);
    if (typeof parsed === "string") {
      process.stderr.write(`${parsed}\n`);
      return 2;
    }
    thumbnailLabels = parsed;
  }
  const teardown = teardownChannel(snapshot, { now, ...(top !== undefined ? { top } : {}), ...(thumbnailLabels ? { thumbnailLabels } : {}) });
  const markdown = renderMarkdown(teardown);
  process.stdout.write(values.json ? JSON.stringify(teardown, null, 2) + "\n" : markdown);
  const report = buildReport(teardown);
  const saved = saveReport(report, renderHtml(report, { markdown }), values.html ? { copyTo: values.html } : {});
  process.stderr.write(`Report: ${saved.html}\n${saved.copy ? `Copy: ${saved.copy}\n` : ""}`);
  return 0;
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
