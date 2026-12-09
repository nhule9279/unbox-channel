import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { BREAKDOWN } from "./config.ts";
import { cacheDir } from "./ingest/cache.ts";
import { loadSnapshot } from "./ingest/files.ts";
import { parseChannelRef } from "./ingest/youtube.ts";
import { paced, Refused, type PageFetcher } from "./ingest/pages.ts";
import { defaultImageFetcher, type ImageFetcher } from "./ingest/thumbnails.ts";
import { readVisualStoryboards } from "./ingest/visual-frames.ts";
import {
  isUsableSegments,
  isUsableTranscriptText,
  openBrowser,
  readBreakdownTranscript,
  usableFileTranscript,
  type BreakdownBrowserSlot,
  type BreakdownTranscriptRead,
} from "./ingest/transcripts.ts";
import { fetchWatchPage, parseWatchPage } from "./ingest/watch.ts";
import { buildBreakdown, renderBreakdownParts, type BreakdownKeepFlag, type BreakdownLabels, type BreakdownLine, type BreakdownVideoInput } from "./signals/breakdown.ts";
import { compareMine, renderMine } from "./signals/mine.ts";
import { buildNextVideoIdeas, renderNextVideoIdeas } from "./signals/next-video-ideas.ts";
import { buildVisualLines, visualStyleFromRead, type VisualBreakdownLine, type VisualLabelInput, type VisualStyle } from "./signals/visual-style.ts";
import { teardownChannel } from "./teardown.ts";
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
  /** One snapshot JSON file. A live handle, id or URL is refused and nothing is fetched. */
  mine?: string;
  snapshot?: ChannelSnapshot;
  now?: number;
  fetcher?: PageFetcher;
  /** When set, used instead of the transcript reader. Not paced, and not called for a usable file transcript. */
  fetchTranscript?: (video: Video) => Promise<BreakdownTranscriptRead>;
  openBrowser?: typeof openBrowser;
  /** Labels and keep flags are caller input. The command does not invent them, and the CLI does not take a flag for them. */
  labels?: BreakdownLabels;
  keepFlags?: readonly BreakdownKeepFlag[];
  /** False skips the transcript cache and the frame cache. The breakdown JSON is still written. */
  cache?: boolean;
  /** Preview-frame labels the caller already decided, keyed by video id. The CLI does not take a flag for them. */
  visualLabels?: Readonly<Record<string, readonly VisualLabelInput[]>>;
  /**
   * Sheet bytes. Passed: read frames after the transcript walk, including when transcripts are local.
   * Null: do not read frames. Omitted: read frames only when a transcript was fetched from the network and that walk did not refuse.
   */
  imageFetcher?: ImageFetcher | null;
  write?: (text: string) => void;
  writeError?: (text: string) => void;
}

export type BreakdownRun = { status: 0 | 2; stdout: string; stderr: string };

const MORE_ERROR = (got: string) => `--more needs a whole number of 1 or more, for example --more 10. Got "${got}".\n`;
const LIVE_MINE = "breakdown does not fetch --mine. Give a snapshot JSON file. A live fetch is a later command.\n";
const OLD_NAME = "Not measured: channel name and handle. This command does not take --mine.";

function mineArgumentKind(value: string): "file" | "live" {
  if (value.endsWith(".json")) return "file";
  try {
    parseChannelRef(value);
    return "live";
  } catch {
    return "file";
  }
}

function realChannelId(id: string): string | undefined {
  return id !== "" && id !== "local" ? id : undefined;
}

function mineVideos(snapshot: ChannelSnapshot): BreakdownVideoInput[] {
  const videos: BreakdownVideoInput[] = [];
  for (const video of snapshot.videos) {
    const filed = usableFileTranscript(video);
    if (filed?.kind === "segments") videos.push({ videoId: video.id, segments: filed.segments });
    else if (filed?.kind === "text") videos.push({ videoId: video.id, text: filed.text });
  }
  return videos;
}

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
  if (input.mine !== undefined && mineArgumentKind(input.mine) === "live") return fail(LIVE_MINE);
  const more = parseMore(input.more);
  if (!more.ok) return fail(more.error);
  const drops = parseDrops(input.drop);
  if (!drops.ok) return fail(drops.error);
  if (input.snapshot === undefined && input.files.length === 0) return fail("breakdown reads a snapshot with --from. Give --from <snapshot.json>.\n");
  if (input.snapshot === undefined && input.files.length > 1) return fail("breakdown takes one --from.\n");
  let snapshot = input.snapshot ?? loadSnapshot(input.files[0]!);
  let mineSnapshot: ChannelSnapshot | undefined;
  if (input.mine !== undefined) {
    try {
      mineSnapshot = loadSnapshot(input.mine);
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      return fail(message.endsWith("\n") ? message : `${message}\n`);
    }
    const refId = realChannelId(snapshot.channel.id);
    const mineId = realChannelId(mineSnapshot.channel.id);
    if (refId !== undefined && refId === mineId) return fail(`The same channel was given more than once (${refId}). Give each channel once.\n`);
  }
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
  const seenPages = new Map<string, { storyboardSpec?: string }>();
  const transcriptFetcher = paced(async (url, init) => {
    const res = await (input.fetcher ?? livePages())(url, init);
    if (!url.includes("/watch?")) return res;
    const html = await res.text();
    const id = /[?&]v=([^&]+)/.exec(url)?.[1];
    if (id) {
      const videoId = decodeURIComponent(id);
      const page = parseWatchPage(videoId, html);
      seenPages.set(videoId, page?.storyboardSpec ? { storyboardSpec: page.storyboardSpec } : {});
    }
    return { ok: res.ok, status: res.status, text: async () => html };
  });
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
  const styles = await visualForBreakdown({ input, snapshot, order, byId, refused, emitErr, seenPages });
  const visual = buildVisualLines({
    videos: order.map((id) => ({ videoId: id, title: byId.get(id)?.title ?? "", style: styles.get(id) })),
  });
  result.keep.push(...visual.keep.map(asBreakdownLine));
  result.change.push(...visual.change.map(asBreakdownLine));
  result.notMeasured.push(...visual.notMeasured);
  result.patternsShown = result.keep.length;
  const hookFlags = [...new Set((input.keepFlags ?? []).filter((flag) => flag.hook === true).map((flag) => flag.name))];
  const nextVideoIdeas = buildNextVideoIdeas(teardownChannel(snapshot), result, { hookFlags });
  result.nextVideoIdeas = nextVideoIdeas;
  if (mineSnapshot) result.notMeasured = result.notMeasured.filter((sentence) => sentence !== OLD_NAME);
  const mine = mineSnapshot ? compareMine(snapshot, mineSnapshot, result, { videos: mineVideos(mineSnapshot) }) : undefined;
  const body = mine ? { ...result, mine } : result;
  const json = `${JSON.stringify(body, null, 2)}\n`;
  const path = writeBreakdown(snapshot.channel.id, json);
  emitErr(`Breakdown: ${path}\n`);
  emitOut(input.json ? json : `${renderBreakdownParts(result)}${renderNextVideoIdeas(nextVideoIdeas, result)}${mine ? renderMine(mine) : ""}`);
  return { status: 0, stdout: out.join(""), stderr: err.join("") };
}

function asBreakdownLine(line: VisualBreakdownLine): BreakdownLine {
  return {
    id: line.id,
    part: line.part,
    text: line.text,
    seen: line.seen,
    of: line.of,
    ofWhat: "videos",
    kind: line.kind,
    evidence: line.evidence.map((item) => ({ videoId: item.videoId, title: item.title })),
    quotes: [],
    ...(line.recurrence !== undefined ? { recurrence: line.recurrence } : {}),
    ...(line.provisional ? { provisional: true as const } : {}),
    ...(line.policy ? { policy: line.policy } : {}),
  };
}

function knownDuration(value: unknown): number | undefined {
  return typeof value === "number" && Number.isFinite(value) && value > 0 ? value : undefined;
}

function breakdownImages(input: BreakdownRunInput, refused: boolean): ImageFetcher | null {
  if (refused || input.imageFetcher === null) return null;
  return input.imageFetcher ?? defaultImageFetcher;
}

async function visualForBreakdown(args: {
  input: BreakdownRunInput;
  snapshot: ChannelSnapshot;
  order: readonly string[];
  byId: ReadonlyMap<string, Video>;
  refused: boolean;
  emitErr: (text: string) => void;
  seenPages: ReadonlyMap<string, { storyboardSpec?: string }>;
}): Promise<Map<string, VisualStyle>> {
  const { input, snapshot, order, byId, refused, emitErr, seenPages } = args;
  const styles = new Map<string, VisualStyle>();
  const channelId = snapshot.channel.id;
  const baseFor = (id: string) => {
    const video = byId.get(id);
    const duration = knownDuration(video?.durationSeconds);
    const labels = input.visualLabels?.[id];
    return {
      videoId: id,
      title: video?.title ?? "",
      channelId,
      ...(duration !== undefined ? { durationSeconds: duration } : {}),
      ...(labels !== undefined ? { labels: [...labels] } : {}),
    };
  };
  if (refused) {
    for (const id of order) styles.set(id, visualStyleFromRead({ blocked: "refused" }, baseFor(id)));
    return styles;
  }
  const images = breakdownImages(input, refused);
  if (!images) {
    for (const id of order) styles.set(id, visualStyleFromRead(undefined, baseFor(id)));
    return styles;
  }
  const read = await readVisualStoryboards({
    videos: order.map((id) => {
      const seen = seenPages.get(id);
      if (!seen) return { id };
      return { id, pageRead: true, ...(seen.storyboardSpec ? { storyboardSpec: seen.storyboardSpec } : {}) };
    }),
    pages: paced(input.fetcher ?? livePages()),
    images,
    now: input.now ?? Date.now(),
    cache: input.cache !== false,
    onProgress: (done, total) => emitErr(`Read preview frames ${done} of ${total}\n`),
  });
  if (read.refused) emitErr(`YouTube stopped answering (${read.message ?? "the preview-frame read stopped"}). Nothing was retried.\n`);
  const byRead = new Map(read.results.map((row) => [row.id, row]));
  for (const id of order) styles.set(id, visualStyleFromRead(byRead.get(id), baseFor(id)));
  return styles;
}
