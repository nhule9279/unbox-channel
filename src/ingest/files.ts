// Copied from unslop-channel@53cd10c (src/ingest/files.ts). Changes for Unbox are listed in NOTICE.
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { basename, extname, join } from "node:path";
import type { ChannelSnapshot } from "../types.ts";

/** Strip cue numbers, timestamps and tags from .srt / .vtt captions. */
export function captionsToText(raw: string): string {
  return raw
    .split(/\r?\n/)
    .filter((l) => !/^\s*\d+\s*$/.test(l) && !/-->/.test(l) && !/^(WEBVTT|NOTE|Kind:|Language:)/.test(l))
    .map((l) => l.replace(/<[^>]+>/g, "").trim())
    .filter(Boolean)
    .join(" ");
}

export function readTextFile(path: string): string {
  const raw = readFileSync(path, "utf8");
  return [".srt", ".vtt"].includes(extname(path).toLowerCase()) ? captionsToText(raw) : raw;
}

const TEXT_EXT = new Set([".txt", ".md", ".srt", ".vtt"]);

/** Map of file name (without extension) to text, for every text file in a folder. */
export function readTextDir(dir: string): Map<string, string> {
  if (!existsSync(dir) || !statSync(dir).isDirectory()) throw new Error(`Not a folder: ${dir}`);
  const out = new Map<string, string>();
  for (const name of readdirSync(dir).sort()) {
    if (!TEXT_EXT.has(extname(name).toLowerCase())) continue;
    out.set(basename(name, extname(name)), readTextFile(join(dir, name)));
  }
  return out;
}

export function loadSnapshot(path: string): ChannelSnapshot {
  const data = JSON.parse(readFileSync(path, "utf8")) as Partial<ChannelSnapshot>;
  if (!data.channel?.title || !Array.isArray(data.videos)) throw new Error(`${path} is not a channel snapshot: it needs "channel.title" and a "videos" array.`);
  for (const v of data.videos) if (!v.id || typeof v.title !== "string") throw new Error(`${path}: every video needs an "id" and a "title".`);
  return { channel: { ...data.channel, id: data.channel.id ?? "local", title: data.channel.title }, source: data.source ?? "file", fetchedAt: data.fetchedAt, ...(Array.isArray(data.notes) ? { notes: data.notes.map(String) } : {}), videos: data.videos };
}

/** Attach transcripts from a folder of files named <videoId>.txt (or .md, .srt, .vtt). */
export function attachTranscripts(snapshot: ChannelSnapshot, dir: string): ChannelSnapshot {
  const texts = readTextDir(dir);
  return { ...snapshot, videos: snapshot.videos.map((v) => (texts.has(v.id) ? { ...v, transcript: texts.get(v.id)! } : v)) };
}
