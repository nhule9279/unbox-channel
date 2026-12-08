import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { BREAKDOWN } from "./config.ts";
import { cacheDir } from "./ingest/cache.ts";
import { loadSnapshot } from "./ingest/files.ts";
import { paced, Refused, type PageFetcher } from "./ingest/pages.ts";
import {
  isUsableSegments,
  isUsableTranscriptText,
  openBrowser,
  readBreakdownTranscript,
  usableFileTranscript,
  type BreakdownBrowserSlot,
  type BreakdownTranscriptRead,
} from "./ingest/transcripts.ts";
import { fetchWatchPage } from "./ingest/watch.ts";
import { buildBreakdown, renderBreakdownParts, type BreakdownKeepFlag, type BreakdownLabels, type BreakdownVideoInput } from "./signals/breakdown.ts";
import { adjustBreakdown, applyPageFacts, breakdownCandidates, rejectionForAdd, renderBreakdown, selectBreakdown } from "./signals/breakdown-selection.ts";
import type { ChannelSnapshot, Video } from "./types.ts";

/**
 * The `breakdown` command: select videos, print the list, then read those transcripts.
 * `--confirm` prints the list and exits before the read. Without an API key, missing exact dates
 * are read from named public video pages before the list, and a refusal stops that walk.
 * The transcript walk uses the same reader, one selected video at a time, and stops at the first refusal.
 */

export interface BreakdownRunInput {
  files: string[];
  refs: string[];
  drop: string[];
  add: string[];
  more?: string;
  confirm: boolean;
  /** Print the breakdown JSON on stdout. The selection list goes to stderr. */
  json?: boolean;
  snapshot?: ChannelSnapshot;
  now?: number;
  fetcher?: PageFetcher;
  /** When set, used instead of the transcript reader. Not paced, and not called for a usable file transcript. */
  fetchTranscript?: (video: Video) => Promise<BreakdownTranscriptRead>;
  openBrowser?: typeof openBrowser;
  /** Labels and keep flags are caller input. The command does not invent them, and the CLI does not take a flag for them. */
  labels?: BreakdownLabels;
  keepFlags?: readonly BreakdownKeepFlag[];
  /** False skips the transcript cache. The breakdown JSON is still written. */
  cache?: boolean;
  write?: (text: string) => void;
  writeError?: (text: string) => void;
}

export type BreakdownRun = { status: 0 | 2; stdout: string; stderr: string };

const MORE_ERROR = (got: string) => `--more needs a whole number of 1 or more, for example --more 10. Got "${got}".\n`;

function parseMore(more: string | undefined): { ok: true; more?: number } | { ok: false; error: string } {
  if (more === undefined) return { ok: true };
  if (!/^\d+$/.test(more)) return { ok: false, error: MORE_ERROR(more) };
  const value = Number(more);
  if (!Number.isSafeInteger(value) || value < 1) return { ok: false, error: MORE_ERROR(more) };
  return { ok: true, more: value };
}

function parseDrops(drop: readonly string[]): { ok: true; drop: number[] } | { ok: false; error: string } {
  const positions: number[] = [];
  for (const raw of drop) {
    if (!/^\d+$/.test(raw)) return { ok: false, error: `--drop needs a whole number of 1 or more, got "${raw}".\n` };
    const position = Number(raw);
    if (!Number.isSafeInteger(position) || position < 1) return { ok: false, error: `--drop needs a whole number of 1 or more, got "${raw}".\n` };
    positions.push(position);
  }
  return { ok: true, drop: positions };
}

function announcement(snapshot: ChannelSnapshot, ids: readonly string[]): string {
  const lines = ids.map((id) => {
    const title = snapshot.videos.find((video) => video.id === id)?.title ?? "";
    return `- https://www.youtube.com/watch?v=${id} "${title}"`;
  });
  return [
    `Reading exact dates from these public video pages, most viewed first, until ${BREAKDOWN.mostViewed} long-form videos in the last 12 months have an exact date:`,
    ...lines,
    "",
  ].join("\n");
}

function livePages(): PageFetcher {
  return (url, init) =>
    fetch(url, {
      ...init,
      headers: { "user-agent": "unbox-channel", "accept-language": "en-US,en;q=0.9", ...(init?.headers ?? {}) },
      signal: AbortSignal.timeout(30_000),
    });
}

async function readDates(snapshot: ChannelSnapshot, fetcher: PageFetcher, now: number | undefined, emit: (text: string) => void): Promise<ChannelSnapshot> {
  const named = breakdownCandidates(snapshot, now);
  if (named.length === 0) return snapshot;
  emit(announcement(snapshot, named));
  const reader = paced(fetcher);
  let current = snapshot;
  for (const id of named) {
    if (!breakdownCandidates(current, now).includes(id)) break;
    try {
      const page = await fetchWatchPage(reader, id);
      current = applyPageFacts(current, id, { publishedAt: page?.publishedAt, durationSeconds: page?.durationSeconds });
    } catch (err) {
      if (!(err instanceof Refused)) throw err;
      emit(`YouTube stopped answering (${err.message}). Nothing was retried.\n\n`);
      break;
    }
  }
  return current;
}

function breakdownFile(channelId: string): string {
  const safe = channelId.replace(/[^\w-]/g, "_");
  return join(cacheDir(), "breakdowns", `${safe}.json`);
}

function writeBreakdown(channelId: string, body: string): string {
  const path = breakdownFile(channelId);
  mkdirSync(join(cacheDir(), "breakdowns"), { recursive: true });
  writeFileSync(path, body);
  return path;
}

function fetchedInput(videoId: string, got: BreakdownTranscriptRead): BreakdownVideoInput {
  switch (got.kind) {
    case "segments":
      return isUsableSegments(got.segments) ? { videoId, segments: got.segments } : { videoId, status: "no narration" };
    case "text":
      return isUsableTranscriptText(got.text) ? { videoId, text: got.text } : { videoId, status: "no narration" };
    case "status":
      return { videoId, status: got.status };
    case "refused":
      return { videoId, status: "could not fetch" };
    default: {
      const never: never = got;
      return never;
    }
  }
}

const PAUSE = "Paused before reading transcripts. Run the same command without --confirm to read them.\n";

export async function runBreakdownCommand(input: BreakdownRunInput): Promise<BreakdownRun> {
  const out: string[] = [];
  const err: string[] = [];
  const emitOut = (text: string) => {
    out.push(text);
    input.write?.(text);
  };
  const emitErr = (text: string) => {
    err.push(text);
    input.writeError?.(text);
  };
  const emit = (text: string) => {
    if (input.json) emitErr(text);
    else emitOut(text);
  };
  const fail = (error: string): BreakdownRun => {
    emitErr(error);
    return { status: 2, stdout: out.join(""), stderr: err.join("") };
  };
  if (input.refs.length > 0) {
    return fail("A channel argument is not accepted by breakdown. This command reads a snapshot with --from. A live fetch is a later command.\n");
  }
  const more = parseMore(input.more);
  if (!more.ok) return fail(more.error);
  const drops = parseDrops(input.drop);
  if (!drops.ok) return fail(drops.error);
  if (input.snapshot === undefined && input.files.length === 0) return fail("breakdown reads a snapshot with --from. Give --from <snapshot.json>.\n");
  if (input.snapshot === undefined && input.files.length > 1) return fail("breakdown takes one --from.\n");
  let snapshot = input.snapshot ?? loadSnapshot(input.files[0]!);
  for (const raw of input.add) {
    const rejection = rejectionForAdd(snapshot, raw);
    if (rejection !== undefined) return fail(rejection);
  }
  snapshot = await readDates(snapshot, input.fetcher ?? livePages(), input.now, emit);
  const selected = selectBreakdown(snapshot, input.now);
  const adjusted = adjustBreakdown(selected, snapshot, { drop: drops.drop, add: input.add, ...(more.more !== undefined ? { more: more.more } : {}) }, input.now);
  if (!adjusted.ok) return fail(adjusted.error);
  emit(renderBreakdown(adjusted.selection));
  if (input.confirm) {
    emitErr(PAUSE);
    return { status: 0, stdout: out.join(""), stderr: err.join("") };
  }

  const browser: BreakdownBrowserSlot = {};
  const videos: BreakdownVideoInput[] = [];
  let refused = false;
  const byId = new Map(snapshot.videos.map((video) => [video.id, video]));
  const order = adjusted.selection.order;
  const transcriptFetcher = paced(input.fetcher ?? livePages());
  try {
    for (let index = 0; index < order.length; index++) {
      const id = order[index]!;
      const video = byId.get(id);
      const filed = video ? usableFileTranscript(video) : undefined;
      let entry: BreakdownVideoInput;
      if (filed?.kind === "segments") entry = { videoId: id, segments: filed.segments };
      else if (filed?.kind === "text") entry = { videoId: id, text: filed.text };
      else if (!video || refused) entry = { videoId: id, status: "could not fetch" };
      else if (input.fetchTranscript) {
        const got = await input.fetchTranscript(video);
        if (got.kind === "refused") {
          refused = true;
          emitErr(`YouTube stopped answering (${got.message}). Nothing was retried.\n\n`);
          entry = { videoId: id, status: "could not fetch" };
        } else entry = fetchedInput(id, got);
      } else {
        const got = await readBreakdownTranscript(video, {
          fetcher: transcriptFetcher,
          now: input.now ?? Date.now(),
          cache: input.cache !== false,
          browser,
          openBrowser: input.openBrowser ?? openBrowser,
        });
        if (got.kind === "refused") {
          refused = true;
          emitErr(`YouTube stopped answering (${got.message}). Nothing was retried.\n\n`);
          entry = { videoId: id, status: "could not fetch" };
        } else entry = fetchedInput(id, got);
      }
      videos.push(entry);
      emitErr(`Read transcript ${index + 1} of ${order.length}\n`);
    }
  } finally {
    await browser.reader?.close();
  }

  const result = buildBreakdown(snapshot, adjusted.selection, {
    videos,
    ...(input.labels ? { labels: input.labels } : {}),
    ...(input.keepFlags ? { keepFlags: input.keepFlags } : {}),
  });
  const json = `${JSON.stringify(result, null, 2)}\n`;
  const path = writeBreakdown(snapshot.channel.id, json);
  emitErr(`Breakdown: ${path}\n`);
  emitOut(input.json ? json : renderBreakdownParts(result));
  return { status: 0, stdout: out.join(""), stderr: err.join("") };
}
