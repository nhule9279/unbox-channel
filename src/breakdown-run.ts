import { BREAKDOWN } from "./config.ts";
import { loadSnapshot } from "./ingest/files.ts";
import { paced, Refused, type PageFetcher } from "./ingest/pages.ts";
import { fetchWatchPage } from "./ingest/watch.ts";
import { adjustBreakdown, applyPageFacts, breakdownCandidates, rejectionForAdd, renderBreakdown, selectBreakdown } from "./signals/breakdown-selection.ts";
import type { ChannelSnapshot } from "./types.ts";

/**
 * The `breakdown` command: select videos and print the list. It does not read transcripts.
 * Without an API key, missing exact dates are read from named public video pages before that list,
 * with the paced reader, and the walk stops at the first refusal.
 */

export interface BreakdownRunInput {
  files: string[];
  refs: string[];
  drop: string[];
  add: string[];
  more?: string;
  confirm: boolean;
  snapshot?: ChannelSnapshot;
  now?: number;
  fetcher?: PageFetcher;
  write?: (text: string) => void;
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

export async function runBreakdownCommand(input: BreakdownRunInput): Promise<BreakdownRun> {
  const parts: string[] = [];
  const emit = (text: string) => {
    parts.push(text);
    input.write?.(text);
  };
  const fail = (error: string): BreakdownRun => ({ status: 2, stdout: parts.join(""), stderr: error });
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
  // --confirm is accepted. It pauses before a transcript read, and this command does not read transcripts.
  emit(renderBreakdown(adjusted.selection));
  return { status: 0, stdout: parts.join(""), stderr: "" };
}
