import { VIDEO_TEARDOWN } from "../config.ts";
import { median } from "../stats.ts";
import { sentences, words } from "../text.ts";
import { selectQuotes, type QuoteCandidate, type SelectedQuote } from "./quotes.ts";

/**
 * One video: hook, structure and pace (R4).
 * Spec: design/specs/2026-12-09-video-teardown.md. Issue #12.
 * Transcript in, numbers and quotes out. No network, no clock, no model, no cache.
 * Quotes come only from selectQuotes. This function does not set a second cap.
 */

export const BEAT_NAMES = ["opening", "main question", "body", "turn", "ending"] as const;

export type BeatName = (typeof BEAT_NAMES)[number];

export interface VideoTeardownBeatInput {
  name: string;
  text: string;
  startWord: number;
  startSeconds: number | null;
}

export interface VideoTeardownPrior {
  videoId: string;
  numbers: Record<string, number>;
}

export interface VideoTeardownInput {
  videoId?: string;
  title?: string;
  channelId?: string;
  durationSeconds?: number;
  transcript: string;
  segments?: { startSeconds: number | null; text: string }[];
  beats?: VideoTeardownBeatInput[];
  openingTechnique?: string;
  priors?: VideoTeardownPrior[];
  /** Ignored. A description is not an input and is not copied to the output. */
  description?: string;
  /** Ignored. Frames are not read. */
  frames?: unknown;
}

export interface VideoTeardownHook {
  kind: "measured";
  words: number;
  questions: number;
  youYour: number;
  numbers: number;
  estimatedFromWordCount?: true;
  mainQuestionSeconds?: number;
}

export interface VideoTeardownBeat {
  name: BeatName;
  kind: "measured+judgment";
  share?: number;
  startSeconds?: number;
  estimatedFromWordCount?: true;
  lengthSeconds?: number;
  lengthWords?: number;
}

export interface VideoTeardownPace {
  name: string;
  words: number;
  wordsPerMinute?: number;
  questionsPerThousand?: number;
  youYourPerThousand?: number;
}

export interface VideoTeardown {
  videoId?: string;
  title?: string;
  channelId?: string;
  hook?: VideoTeardownHook;
  openingTechnique?: { kind: "judgment"; text: string };
  beats?: VideoTeardownBeat[];
  pace?: VideoTeardownPace[];
  medians?: Record<string, number>;
  quotes: SelectedQuote[];
  notMeasured: string[];
}

const HOOK_MISSING = "Not measured: hook. No timestamps and no duration, so the first 30 seconds cannot be placed.";
const MAIN_UNNAMED = "Not measured: the main question's second. No beat was named main question.";
const MAIN_UNTIME = "Not measured: the main question's second. The main question has no read time.";
const NO_BEAT = "Not measured: structure. No beat was named.";
const NO_PACE = "Not measured: pace per section. No section was named.";
const NO_CHANNEL = "Not measured: comparison with the channel. No channel id.";
const FEW_VIDEOS = "Not measured: comparison with the channel. Fewer than 5 other videos of this channel have analysis results.";
const NO_QUOTES = "Not measured: quotes. No video id.";
const LATE = "Not measured: late turn. No share is defined.";
const WINDOW = 5;

interface KeptBeat {
  name: BeatName;
  text: string;
  startWord: number;
  startSeconds: number | null;
}

function finiteNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

function positiveDuration(value: unknown): value is number {
  return finiteNumber(value) && value > 0;
}

function readSeconds(value: unknown): number | null {
  return finiteNumber(value) ? value : null;
}

function isBeatName(name: string): name is BeatName {
  return (BEAT_NAMES as readonly string[]).includes(name);
}

function present(value: string | undefined): string | undefined {
  return typeof value === "string" && value !== "" ? value : undefined;
}

function questionCount(text: string): number {
  let count = 0;
  for (const sentence of sentences(text)) if (sentence.endsWith("?")) count += 1;
  return count;
}

function youYourCount(tokens: readonly string[]): number {
  let count = 0;
  for (const token of tokens) {
    const lower = token.toLowerCase();
    if (lower === "you" || lower === "your") count += 1;
  }
  return count;
}

function numberCount(tokens: readonly string[]): number {
  let count = 0;
  for (const token of tokens) if (/^\p{N}/u.test(token)) count += 1;
  return count;
}

/** A question counts only when every word of the sentence sits inside the cut. */
function questionsInside(transcript: string, included: ReadonlySet<number>): number {
  const all = words(transcript);
  let cursor = 0;
  let count = 0;
  for (const sentence of sentences(transcript)) {
    const sentenceWords = words(sentence);
    let start = -1;
    for (let index = cursor; index + sentenceWords.length <= all.length; index += 1) {
      let matches = true;
      for (let offset = 0; offset < sentenceWords.length; offset += 1) {
        if (all[index + offset] !== sentenceWords[offset]) {
          matches = false;
          break;
        }
      }
      if (matches) {
        start = index;
        break;
      }
    }
    if (start < 0) continue;
    cursor = start + sentenceWords.length;
    if (!sentence.endsWith("?")) continue;
    let inside = sentenceWords.length > 0;
    for (let offset = 0; offset < sentenceWords.length; offset += 1) {
      if (!included.has(start + offset)) {
        inside = false;
        break;
      }
    }
    if (inside) count += 1;
  }
  return count;
}

function techniqueTokens(text: string): string[] {
  const out: string[] = [];
  for (const raw of text.split(/\s+/)) {
    if (raw === "") continue;
    const token = raw.toLowerCase().replace(/^[^\p{L}\p{N}]+/u, "").replace(/[^\p{L}\p{N}]+$/u, "");
    if (token !== "") out.push(token);
  }
  return out;
}

function containsTranscriptWindow(technique: string, transcript: string): boolean {
  const stream = techniqueTokens(transcript);
  const windows = new Set<string>();
  for (let index = 0; index + WINDOW <= stream.length; index += 1) windows.add(stream.slice(index, index + WINDOW).join(" "));
  const tokens = techniqueTokens(technique);
  for (let index = 0; index + WINDOW <= tokens.length; index += 1) {
    if (windows.has(tokens.slice(index, index + WINDOW).join(" "))) return true;
  }
  return false;
}

function keepBeats(beats: readonly VideoTeardownBeatInput[] | undefined, transcript: string, wordCount: number): KeptBeat[] {
  const seen = new Set<string>();
  const kept: KeptBeat[] = [];
  for (const beat of beats ?? []) {
    if (!isBeatName(beat.name) || seen.has(beat.name)) continue;
    if (typeof beat.text !== "string" || beat.text === "" || !transcript.includes(beat.text)) continue;
    if (!Number.isInteger(beat.startWord) || beat.startWord < 0 || beat.startWord >= wordCount) continue;
    seen.add(beat.name);
    kept.push({ name: beat.name, text: beat.text, startWord: beat.startWord, startSeconds: readSeconds(beat.startSeconds) });
  }
  return kept;
}

function estimatedAt(startWord: number, wordCount: number, duration: number | undefined): number | undefined {
  if (wordCount < 1 || duration === undefined) return undefined;
  return (startWord / wordCount) * duration;
}

interface PlacedBeat {
  beat: VideoTeardownBeat;
  /** Read end, only when this start and the end are both read times. */
  endRead?: number;
  text: string;
}

function placeBeat(beat: KeptBeat, next: KeptBeat | undefined, wordCount: number, duration: number | undefined): PlacedBeat {
  const startRead = beat.startSeconds;
  const nextRead = next?.startSeconds ?? null;
  let share: number | undefined;
  let timestamp: number | undefined;
  let estimated = false;
  if (startRead !== null && duration !== undefined) {
    share = startRead / duration;
    timestamp = startRead;
  } else if (startRead !== null) {
    timestamp = startRead;
  } else if (wordCount >= 1) {
    share = beat.startWord / wordCount;
    estimated = true;
    if (duration !== undefined) timestamp = share * duration;
  }

  let endRead: number | undefined;
  if (startRead !== null && next !== undefined && nextRead !== null && nextRead > startRead) endRead = nextRead;
  else if (startRead !== null && next === undefined && duration !== undefined && duration > startRead) endRead = duration;

  let lengthSeconds: number | undefined;
  let lengthWords: number | undefined;
  const reportsLength = beat.name === "body" || beat.name === "ending";
  if (reportsLength && endRead !== undefined && startRead !== null) lengthSeconds = endRead - startRead;
  else if (reportsLength && startRead === null && duration !== undefined) {
    const thisEstimated = estimatedAt(beat.startWord, wordCount, duration);
    const nextEstimated = next !== undefined && next.startSeconds === null ? estimatedAt(next.startWord, wordCount, duration) : undefined;
    // A read start and an estimated next start are not mixed. Both ends are estimated, or the last beat ends at the duration.
    if (thisEstimated !== undefined && next !== undefined && next.startSeconds === null && nextEstimated !== undefined && nextEstimated > thisEstimated) {
      lengthSeconds = nextEstimated - thisEstimated;
    } else if (thisEstimated !== undefined && next === undefined && duration > thisEstimated) lengthSeconds = duration - thisEstimated;
  } else if (reportsLength && startRead === null && duration === undefined) lengthWords = words(beat.text).length;

  return {
    text: beat.text,
    endRead,
    beat: {
      name: beat.name,
      kind: "measured+judgment",
      ...(share !== undefined ? { share } : {}),
      ...(timestamp !== undefined ? { startSeconds: timestamp } : {}),
      ...(estimated ? { estimatedFromWordCount: true as const } : {}),
      ...(lengthSeconds !== undefined ? { lengthSeconds } : {}),
      ...(lengthWords !== undefined ? { lengthWords } : {}),
    },
  };
}

function paceOf(placed: PlacedBeat): { row: VideoTeardownPace; note?: string } {
  const count = words(placed.text).length;
  if (count < 1) {
    return { row: { name: placed.beat.name, words: count }, note: `Not measured: pace for ${placed.beat.name}. The section has no words.` };
  }
  const row: VideoTeardownPace = {
    name: placed.beat.name,
    words: count,
    questionsPerThousand: (questionCount(placed.text) / count) * 1000,
    youYourPerThousand: (youYourCount(words(placed.text)) / count) * 1000,
  };
  const start = placed.beat.estimatedFromWordCount === true ? undefined : placed.beat.startSeconds;
  if (start !== undefined && placed.endRead !== undefined && placed.endRead > start) {
    row.wordsPerMinute = count / ((placed.endRead - start) / 60);
    return { row };
  }
  return { row, note: `Not measured: words per minute for ${placed.beat.name}. The section has no measured length in seconds.` };
}

/** The numeric fields a later run can compare. The kind of quantity is part of the key. */
export function videoTeardownNumbers(result: Pick<VideoTeardown, "hook" | "beats" | "pace">): Record<string, number> {
  const numbers: Record<string, number> = {};
  if (result.hook) {
    numbers.hookWords = result.hook.words;
    numbers.hookQuestions = result.hook.questions;
    numbers.hookYouYour = result.hook.youYour;
    numbers.hookNumbers = result.hook.numbers;
    if (result.hook.mainQuestionSeconds !== undefined) numbers.mainQuestionSeconds = result.hook.mainQuestionSeconds;
  }
  for (const beat of result.beats ?? []) {
    if (beat.share !== undefined) numbers[`${beat.estimatedFromWordCount ? "estimatedShare" : "share"}:${beat.name}`] = beat.share;
    if ((beat.name === "body" || beat.name === "ending") && beat.lengthSeconds !== undefined) {
      numbers[`${beat.estimatedFromWordCount ? "estimatedLengthSeconds" : "lengthSeconds"}:${beat.name}`] = beat.lengthSeconds;
    }
  }
  for (const row of result.pace ?? []) {
    if (row.wordsPerMinute !== undefined) numbers[`wordsPerMinute:${row.name}`] = row.wordsPerMinute;
    if (row.questionsPerThousand !== undefined) numbers[`questionsPerThousand:${row.name}`] = row.questionsPerThousand;
    if (row.youYourPerThousand !== undefined) numbers[`youYourPerThousand:${row.name}`] = row.youYourPerThousand;
  }
  return numbers;
}

function mediansOf(numbers: Record<string, number>, priors: readonly VideoTeardownPrior[] | undefined, videoId: string | undefined): Record<string, number> | undefined {
  const others = (priors ?? []).filter((prior) => prior.videoId !== videoId && prior.numbers && typeof prior.numbers === "object");
  if (others.length < VIDEO_TEARDOWN.minCompared) return undefined;
  const medians: Record<string, number> = {};
  for (const key of Object.keys(numbers)) {
    const values: number[] = [];
    for (const prior of others) {
      const value = prior.numbers[key];
      if (finiteNumber(value)) values.push(value);
    }
    if (values.length < VIDEO_TEARDOWN.minCompared) continue;
    const mid = median(values);
    if (mid !== undefined) medians[key] = mid;
  }
  return Object.keys(medians).length > 0 ? medians : undefined;
}

/** Hook, structure, pace and the channel median for one transcript. The same input returns the same JSON. */
export function buildVideoTeardown(input: VideoTeardownInput): VideoTeardown {
  const transcript = typeof input.transcript === "string" ? input.transcript : "";
  const duration = positiveDuration(input.durationSeconds) ? input.durationSeconds : undefined;
  const wordCount = words(transcript).length;
  const videoId = present(input.videoId);
  const title = present(input.title);
  const channelId = present(input.channelId);

  let hook: VideoTeardownHook | undefined;
  let hookNote: string | undefined;
  let hookText: string | undefined;
  let hookFromSegments = false;
  let hookStart: number | undefined;
  const inHook = (input.segments ?? []).filter((segment) => finiteNumber(segment.startSeconds) && segment.startSeconds < VIDEO_TEARDOWN.hookSeconds);
  if (inHook.length > 0) {
    hookFromSegments = true;
    hookText = inHook.map((segment) => segment.text).join(" ");
    hookStart = inHook[0]!.startSeconds as number;
    const tokens = words(hookText);
    hook = { kind: "measured", words: tokens.length, questions: questionCount(hookText), youYour: youYourCount(tokens), numbers: numberCount(tokens) };
  } else if (duration === undefined) hookNote = HOOK_MISSING;
  else if (wordCount === 0) hook = { kind: "measured", words: 0, questions: 0, youYour: 0, numbers: 0, estimatedFromWordCount: true };
  else {
    const included = new Set<number>();
    const limit = VIDEO_TEARDOWN.hookSeconds / duration;
    for (let index = 0; index < wordCount; index += 1) if (index / wordCount < limit) included.add(index);
    const tokens = words(transcript).filter((_, index) => included.has(index));
    hook = {
      kind: "measured",
      words: included.size,
      questions: questionsInside(transcript, included),
      youYour: youYourCount(tokens),
      numbers: numberCount(tokens),
      estimatedFromWordCount: true,
    };
  }

  const kept = keepBeats(input.beats, transcript, wordCount);
  const main = kept.find((beat) => beat.name === "main question");
  let mainNote: string | undefined;
  if (!main) mainNote = MAIN_UNNAMED;
  else if (main.startSeconds === null) mainNote = MAIN_UNTIME;
  else if (hook) hook.mainQuestionSeconds = main.startSeconds;

  const placed = kept.map((beat, index) => placeBeat(beat, kept[index + 1], wordCount, duration));
  const paceNotes: string[] = [];
  const pace = placed.map((item) => {
    const paced = paceOf(item);
    if (paced.note) paceNotes.push(paced.note);
    return paced.row;
  });

  const numbers = videoTeardownNumbers({ hook, beats: placed.map((item) => item.beat), pace });
  let compareNote: string | undefined;
  let medians: Record<string, number> | undefined;
  if (!channelId) compareNote = NO_CHANNEL;
  else {
    const others = (input.priors ?? []).filter((prior) => prior.videoId !== videoId);
    if (others.length < VIDEO_TEARDOWN.minCompared) compareNote = FEW_VIDEOS;
    else medians = mediansOf(numbers, input.priors, videoId);
  }

  let quotes: SelectedQuote[] = [];
  let quoteNote: string | undefined;
  if (!videoId) quoteNote = NO_QUOTES;
  else {
    const candidates: QuoteCandidate[] = [];
    if (hookFromSegments && hookText !== undefined && words(hookText).length >= 1 && hookStart !== undefined) {
      candidates.push({ role: "hook", text: hookText, startSeconds: hookStart });
    }
    for (const beat of kept) candidates.push({ role: "section-opener", section: beat.name, text: beat.text, startSeconds: beat.startSeconds });
    quotes = selectQuotes({ videoId, transcript, sections: kept.map((beat) => ({ name: beat.name, text: beat.text })), candidates });
  }

  const technique = present(input.openingTechnique);
  const openingTechnique = technique !== undefined && !containsTranscriptWindow(technique, transcript) ? { kind: "judgment" as const, text: technique } : undefined;

  const notMeasured = [hookNote, mainNote, kept.length === 0 ? NO_BEAT : LATE, kept.length === 0 ? NO_PACE : undefined, ...paceNotes, compareNote, quoteNote].filter((line): line is string => line !== undefined);

  return {
    ...(videoId !== undefined ? { videoId } : {}),
    ...(title !== undefined ? { title } : {}),
    ...(channelId !== undefined ? { channelId } : {}),
    ...(hook !== undefined ? { hook } : {}),
    ...(openingTechnique !== undefined ? { openingTechnique } : {}),
    ...(placed.length > 0 ? { beats: placed.map((item) => item.beat) } : {}),
    ...(pace.length > 0 ? { pace } : {}),
    ...(medians !== undefined ? { medians } : {}),
    quotes,
    notMeasured,
  };
}
