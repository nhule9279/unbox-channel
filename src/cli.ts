#!/usr/bin/env node
import { parseArgs } from "node:util";
import { fetchChannel } from "./ingest/youtube.ts";
import { loadSnapshot } from "./ingest/files.ts";
import { buildReport } from "./report/build.ts";
import { renderHtml } from "./report/html.ts";
import { saveReport } from "./report/save.ts";
import { renderMarkdown, teardownChannel } from "./teardown.ts";
import { VERSION } from "./version.ts";

const HELP = `Unbox: Channel Teardown ${VERSION}

Usage:
  unbox-channel channel <@handle | channel URL | channel ID> [--json] [--top <n>] [--html <file>]
  unbox-channel channel --from <snapshot.json> [--json] [--top <n>] [--html <file>]
  unbox-channel --version

Options:
  --json      Print JSON instead of Markdown.
  --top <n>   How many most viewed and newest videos to list (default 5).
  --html <file>  Also write a copy of the HTML report to this file.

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
      version: { type: "boolean", default: false },
      help: { type: "boolean", short: "h", default: false },
    },
  });
  if (values.version) {
    process.stdout.write(`${VERSION}\n`);
    return 0;
  }
  const [command, input] = positionals;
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

main(process.argv.slice(2)).then(
  (code) => process.exit(code),
  (err: unknown) => {
    process.stderr.write(`${err instanceof Error ? err.message : String(err)}\n`);
    process.exit(1);
  },
);
