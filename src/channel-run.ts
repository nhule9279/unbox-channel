import { readFileSync } from "node:fs";
import { compareChannels, renderChannelsMarkdown } from "./channels.ts";
import { CHANNELS } from "./config.ts";
import { loadSnapshot } from "./ingest/files.ts";
import { fetchChannel } from "./ingest/youtube.ts";
import { THUMBNAIL_LABELS, type ThumbnailLabels } from "./signals/thumbnails.ts";
import { renderMarkdown, teardownChannel, type ChannelTeardown } from "./teardown.ts";
import type { ChannelSnapshot } from "./types.ts";

/** One channel's teardown and the Markdown the HTML report is built from. */
export type SavedChannel = { teardown: ChannelTeardown; markdown: string };

export type ChannelRunInput = {
  files: string[];
  refs: string[];
  top: string | undefined;
  lang: string | undefined;
  thumbnailLabelsPath: string | undefined;
  /** Already-parsed labels, as the MCP tool receives them. Skips the labels file. */
  thumbnailLabelsRaw?: unknown;
  json: boolean;
};

export type ChannelRun = { status: 2; stderr: string } | { status: 0; stdout: string; lang: "en" | "vi"; items: SavedChannel[] };

const labelsError = (subject: string) =>
  `${subject} is not a thumbnail labels file: give {"<video id>": ["face", ...]} with labels from ${THUMBNAIL_LABELS.join(", ")}.`;

/** A labels map: video id to a list of labels from the fixed list. Returns an error message when it is not one. */
export function thumbnailLabelsOrError(raw: unknown, subject: string): ThumbnailLabels | string {
  const bad = labelsError(subject);
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return bad;
  const out: ThumbnailLabels = {};
  for (const [id, labels] of Object.entries(raw)) {
    if (!Array.isArray(labels) || !labels.every((label) => (THUMBNAIL_LABELS as readonly unknown[]).includes(label))) return bad;
    out[id] = labels as ThumbnailLabels[string];
  }
  return out;
}

/** A labels file: video id to a list of labels from the fixed list. Returns an error message when it is not one. */
function readLabels(file: string): ThumbnailLabels | string {
  let raw: unknown;
  try {
    raw = JSON.parse(readFileSync(file, "utf8"));
  } catch {
    return labelsError(file);
  }
  return thumbnailLabelsOrError(raw, file);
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

/**
 * The `channel` command up to its text. The caller writes the HTML report; this function does not.
 * A thrown error is a failed read (exit 1 on the CLI), not a usage error.
 */
export async function runChannelCommand(input: ChannelRunInput): Promise<ChannelRun> {
  if (input.lang !== undefined && input.lang !== "en" && input.lang !== "vi") {
    return { status: 2, stderr: `--lang must be en or vi, got "${input.lang}".\n` };
  }
  const lang = input.lang === "vi" ? "vi" : "en";
  if (input.files.length > 0 && input.refs.length > 0) {
    return { status: 2, stderr: "Give channels as arguments, or as --from files, not both.\n" };
  }
  if (input.files.length === 0 && input.refs.length === 0) {
    return { status: 2, stderr: "Give channels as arguments, or as --from files.\n" };
  }
  if (input.files.length + input.refs.length > CHANNELS.maxPerRun) {
    return { status: 2, stderr: `Up to ${CHANNELS.maxPerRun} channels per run.\n` };
  }
  let top: number | undefined;
  if (input.top !== undefined) {
    top = Number(input.top);
    if (!/^\d+$/.test(input.top) || !Number.isSafeInteger(top) || top < 1) {
      return { status: 2, stderr: `--top needs a whole number of 1 or more, got "${input.top}".\n` };
    }
  }
  let thumbnailLabels: ThumbnailLabels | undefined;
  if (input.thumbnailLabelsRaw !== undefined) {
    const parsed = thumbnailLabelsOrError(input.thumbnailLabelsRaw, "thumbnailLabels");
    if (typeof parsed === "string") return { status: 2, stderr: `${parsed}\n` };
    thumbnailLabels = parsed;
  } else if (input.thumbnailLabelsPath !== undefined) {
    const parsed = readLabels(input.thumbnailLabelsPath);
    if (typeof parsed === "string") return { status: 2, stderr: `${parsed}\n` };
    thumbnailLabels = parsed;
  }
  const snapshots: ChannelSnapshot[] = input.files.map((file) => loadSnapshot(file));
  for (const ref of input.refs) {
    snapshots.push(
      await fetchChannel(ref, {
        ...(process.env.YOUTUBE_API_KEY ? { apiKey: process.env.YOUTUBE_API_KEY } : {}),
        frames: false,
        comments: false,
        onProgress: (message) => process.stderr.write(`${message}\n`),
      }),
    );
  }
  const duplicate = repeatedChannel(snapshots);
  if (duplicate) {
    return { status: 2, stderr: `The same channel was given more than once (${duplicate}). Give each channel once.\n` };
  }
  const teardowns = snapshots.map((snapshot) => teardownOf(snapshot, top, thumbnailLabels));
  const items = teardowns.map((teardown) => ({ teardown, markdown: renderMarkdown(teardown) }));
  const first = items[0];
  if (items.length === 1 && first) {
    const stdout = input.json ? JSON.stringify(first.teardown, null, 2) + "\n" : first.markdown;
    return { status: 0, stdout, lang, items };
  }
  const side = compareChannels(teardowns);
  const stdout = input.json ? JSON.stringify(side, null, 2) + "\n" : renderChannelsMarkdown(side);
  return { status: 0, stdout, lang, items };
}
