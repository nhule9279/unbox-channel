#!/usr/bin/env node
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { parseArgs } from "node:util";
import { cacheDir } from "./ingest/cache.ts";
import { fetchChannel } from "./ingest/youtube.ts";
import { loadSnapshot } from "./ingest/files.ts";
import { buildReport, type Report } from "./report/build.ts";
import { buildCard, cardText, renderCardPng, renderCardSvg } from "./report/card.ts";
import { renderHtml } from "./report/html.ts";
import { saveReport } from "./report/save.ts";
import { renderMarkdown, teardownChannel } from "./teardown.ts";
import { VERSION } from "./version.ts";

const HELP = `Unbox: Channel Teardown ${VERSION}

Usage:
  unbox-channel channel <@handle | channel URL | channel ID> [--json] [--top <n>] [--html <file>]
  unbox-channel channel --from <snapshot.json> [--json] [--top <n>] [--html <file>]
  unbox-channel share [--from <report.json>] [--angle "<one line>"] [--show-name] [--out <card.png>]
  unbox-channel --version

Options:
  --json      Print JSON instead of Markdown.
  --top <n>   How many most viewed and newest videos to list (default 5).
  --html <file>  Also write a copy of the HTML report to this file.

share makes a 1200×630 card (PNG) and a text version about what you learned, from the last report
(or --from). The reference channel's name is hidden unless --show-name. The card shows no views,
ratios or labels about the reference channel. Nothing is uploaded.

The HTML report is saved on this machine, in Unbox's cache folder, and its path is printed.

Reads public data only: the channel's feed and public uploads list (or the YouTube Data API
when YOUTUBE_API_KEY is set). No video or audio is downloaded. Nothing is sent anywhere else.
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
        imageFetcher: null,
        onProgress: (m) => process.stderr.write(`${m}\n`),
      });
  // The reference time for the 28-day rule: when the snapshot was read, or now for a file without one.
  const fetched = snapshot.fetchedAt !== undefined ? Date.parse(snapshot.fetchedAt) : Number.NaN;
  const now = Number.isNaN(fetched) ? Date.now() : fetched;
  const teardown = teardownChannel(snapshot, { now, ...(top !== undefined ? { top } : {}) });
  const markdown = renderMarkdown(teardown);
  process.stdout.write(values.json ? JSON.stringify(teardown, null, 2) + "\n" : markdown);
  const report = buildReport(teardown);
  const saved = saveReport(report, renderHtml(report, { markdown }), values.html ? { copyTo: values.html } : {});
  process.stderr.write(`Report: ${saved.html}\n${saved.copy ? `Copy: ${saved.copy}\n` : ""}`);
  return 0;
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
  (code) => process.exit(code),
  (err: unknown) => {
    process.stderr.write(`${err instanceof Error ? err.message : String(err)}\n`);
    process.exit(1);
  },
);
