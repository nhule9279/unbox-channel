#!/usr/bin/env node
import { parseArgs } from "node:util";
import { fetchChannel } from "./ingest/youtube.ts";
import { loadSnapshot } from "./ingest/files.ts";
import { renderMarkdown, teardownChannel } from "./teardown.ts";
import { VERSION } from "./version.ts";

const HELP = `Unbox: Channel Teardown ${VERSION}

Usage:
  unbox-channel channel <@handle | channel URL | channel ID> [--json]
  unbox-channel channel --from <snapshot.json> [--json]
  unbox-channel --version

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
  const snapshot = values.from
    ? loadSnapshot(values.from)
    : await fetchChannel(input!, {
        ...(process.env.YOUTUBE_API_KEY ? { apiKey: process.env.YOUTUBE_API_KEY } : {}),
        frames: false,
        comments: false,
        imageFetcher: null,
        onProgress: (m) => process.stderr.write(`${m}\n`),
      });
  const top = values.top ? Number(values.top) : undefined;
  const teardown = teardownChannel(snapshot, top && top > 0 ? { top } : {});
  process.stdout.write(values.json ? JSON.stringify(teardown, null, 2) + "\n" : renderMarkdown(teardown));
  return 0;
}

main(process.argv.slice(2)).then(
  (code) => process.exit(code),
  (err: unknown) => {
    process.stderr.write(`${err instanceof Error ? err.message : String(err)}\n`);
    process.exit(1);
  },
);
