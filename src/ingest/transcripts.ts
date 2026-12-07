// Copied from unslop-channel@53cd10c (src/ingest/transcripts.ts). Changes for Unbox are listed in NOTICE.
import type { ChannelSnapshot, Video } from "../types.ts";
import { cacheGet, cachePut } from "./cache.ts";
import { findAll, Refused, type PageFetcher } from "./pages.ts";
import { fetchWatchPage, type WatchPage } from "./watch.ts";

/**
 * Where a video's transcript comes from, tried in this order:
 *  1. a file the user provided (attached before this module runs, always wins)
 *  2. this machine's cache from an earlier run
 *  3. the public caption track, when YouTube serves it to a plain request (now rare)
 *  4. the "Show transcript" panel of the public video page, read in the Chrome installed on
 *     this machine, started hidden with a temporary profile that is deleted afterwards.
 *     The user's own Chrome profile, tabs and accounts are never opened.
 * Nothing here signs in, forges a verification token, uses a proxy or downloads video or audio.
 * When every route fails the video is marked, and the report says the script check was not measured.
 */

type Obj = Record<string, unknown>;
const obj = (x: unknown): Obj => (x && typeof x === "object" ? (x as Obj) : {});
/** One line of text, without sound tags such as [music] that captions add and a script does not have. */
const clean = (s: string) => s.replace(/\[[^\]\[]{1,24}\]/g, " ").replace(/\s+/g, " ").trim();

/** Caption text from YouTube's json3 caption format. */
export function parseJson3(body: string): string {
  try {
    const events = obj(JSON.parse(body)).events;
    return clean((Array.isArray(events) ? events : []).flatMap((e) => (Array.isArray(obj(e).segs) ? (obj(e).segs as unknown[]) : [])).map((s) => String(obj(s).utf8 ?? "")).join(""));
  } catch {
    return "";
  }
}

const STAMP = /^(\d+:\d\d(:\d\d)?|\d+ (second|minute|hour)s?(,? \d+ (second|minute|hour)s?)*)$/i;

/** Every string under a node, in order. */
function strings(node: unknown, out: string[] = []): string[] {
  if (typeof node === "string") out.push(node);
  else if (Array.isArray(node)) for (const x of node) strings(x, out);
  else if (node && typeof node === "object") for (const [k, v] of Object.entries(node)) if (!/tracking|params|endpoint|command|accessib|a11y|label/i.test(k)) strings(v, out);
  return out;
}

/**
 * Transcript text from the answer the page gets when a viewer opens "Show transcript".
 * Two shapes are known: the older transcriptSegmentRenderer, and the newer panel whose
 * segments are transcriptSegmentViewModel. The newer one is read loosely (the spoken line
 * is the longest text in a segment that is not a time stamp), so a renamed field does not break it.
 */
export function parseTranscriptPanel(json: unknown): string {
  const older = findAll(json, "transcriptSegmentRenderer").map((seg) => {
    const snippet = obj(obj(seg).snippet);
    return Array.isArray(snippet.runs) ? snippet.runs.map((r) => String(obj(r).text ?? "")).join("") : String(snippet.simpleText ?? "");
  });
  if (older.length) return clean(older.join(" "));
  const newer = findAll(json, "transcriptSegmentViewModel").map((seg) => {
    const direct = obj(seg).simpleText;
    if (typeof direct === "string") return direct;
    // Field renamed: the spoken line is the longest text that is neither a time stamp nor a setting name.
    const texts = strings(seg).map(clean).filter((t) => t && !STAMP.test(t) && !/^[A-Z0-9_]+$/.test(t));
    return texts.sort((a, b) => b.length - a.length)[0] ?? "";
  });
  return clean(newer.join(" "));
}

/** Too short to be a script: a music video's "[Music]", or a failed read. */
const usable = (text: string | undefined): text is string => !!text && text.split(/\s+/).length >= 20;

export async function readCaptionTrack(fetcher: PageFetcher, page: WatchPage): Promise<string | undefined> {
  const open = page.captionTracks.filter((t) => !t.needsToken && t.url);
  const track = open.find((t) => !t.auto) ?? open[0];
  if (!track?.url) return undefined;
  const res = await fetcher(`${track.url}&fmt=json3`);
  if (!res.ok) return undefined;
  const text = parseJson3(await res.text());
  return text || undefined;
}

const NO_BUTTON = "the page has no transcript button";

export interface BrowserReader {
  /** The transcript text, or undefined with a reason. */
  read(videoId: string): Promise<{ text?: string; reason?: string }>;
  close(): Promise<void>;
}

/** Runs inside the page: open the description if needed and press the page's own "Show transcript" button. */
/* c8 ignore start */
function pressShowTranscript(waitMs: number): Promise<boolean> {
  return new Promise((resolve) => {
    const started = Date.now();
    const tick = () => {
      const inSection = document.querySelector<HTMLElement>("ytd-video-description-transcript-section-renderer button");
      const byLabel = [...document.querySelectorAll<HTMLElement>("button, [role=button]")].find((b) => /show transcript/i.test(`${b.getAttribute("aria-label") ?? ""} ${b.textContent ?? ""}`));
      const button = inSection ?? byLabel;
      if (button) {
        button.click();
        resolve(true);
        return;
      }
      document.querySelector<HTMLElement>("ytd-text-inline-expander #expand, #description-inline-expander #expand")?.click();
      if (Date.now() - started > waitMs) resolve(false);
      else setTimeout(tick, 400);
    };
    tick();
  });
}
function readPanel(): string {
  const older = [...document.querySelectorAll("ytd-transcript-segment-renderer .segment-text")].map((n) => n.textContent ?? "");
  if (older.length) return older.join(" ");
  // The newer panel: each segment shows a time, the same time in words, and the spoken line.
  const stamp = /^(\d+:\d\d(:\d\d)?|\d+ (second|minute|hour)s?(,? \d+ (second|minute|hour)s?)*)$/i;
  return [...document.querySelectorAll<HTMLElement>("transcript-segment-view-model")]
    .map((n) => (n.innerText ?? n.textContent ?? "").split("\n").map((l) => l.trim()).filter((l) => l && !stamp.test(l)).join(" "))
    .join(" ");
}
/* c8 ignore stop */

export interface BrowserOptions {
  /** Show the window instead of hiding it, to watch or to answer a check by hand. */
  show?: boolean;
  /** For tests: where the page of a video lives. */
  watchUrl?: (videoId: string) => string;
  /** For tests: how long to wait for the page's button and for its answer. */
  timeoutMs?: number;
}

/**
 * Start the Chrome installed on this machine with a fresh temporary profile.
 * Returns a reason instead when Chrome or the automation library is not there.
 */
export async function openBrowser(opts: BrowserOptions = {}): Promise<BrowserReader | { reason: string }> {
  let chromium: typeof import("playwright-core").chromium;
  try {
    ({ chromium } = await import("playwright-core"));
  } catch {
    return { reason: "the browser automation library could not be loaded" };
  }
  let browser: import("playwright-core").Browser;
  try {
    // launch() gives the browser a new temporary profile and removes it on close. channel "chrome" is the user's installed Chrome, never a download.
    browser = await chromium.launch({ channel: "chrome", headless: !opts.show });
  } catch {
    return { reason: "Google Chrome was not found on this machine" };
  }
  const context = await browser.newContext({ locale: "en-US", viewport: { width: 1280, height: 900 } });
  const watchUrl = opts.watchUrl ?? ((id: string) => `https://www.youtube.com/watch?v=${encodeURIComponent(id)}&hl=en`);
  return {
    async read(videoId) {
      const page = await context.newPage();
      try {
        // The page asks for the transcript itself once the button is pressed: get_panel on the current page, get_transcript on the older one.
        const wait = opts.timeoutMs ?? (opts.show ? 120_000 : 20_000);
        const answers: Promise<string>[] = [];
        page.on("response", (r) => {
          if (/\/youtubei\/v1\/(get_transcript|get_panel)/.test(r.url()) && r.ok()) answers.push(r.json().then(parseTranscriptPanel, () => ""));
        });
        await page.goto(watchUrl(videoId), { waitUntil: "domcontentloaded", timeout: 30_000 });
        if (/consent\.|\/sorry\//.test(page.url()) && !opts.show) return { reason: "YouTube showed a consent or verification page; run again with --show-browser to answer it" };
        const pressed = await page.evaluate(pressShowTranscript, opts.timeoutMs ?? 12_000);
        if (!pressed) return { reason: NO_BUTTON };
        // The panel on screen is the proof that the transcript arrived; the answer behind it is the fuller copy when it can be read.
        await page.waitForSelector("ytd-transcript-segment-renderer, transcript-segment-view-model", { timeout: wait, state: "attached" }).catch(() => undefined);
        const fromAnswers = (await Promise.all(answers)).sort((a, b) => b.length - a.length)[0] ?? "";
        const onScreen = clean(await page.evaluate(readPanel));
        const text = fromAnswers.length >= onScreen.length ? fromAnswers : onScreen;
        return text ? { text } : { reason: "the transcript panel stayed empty" };
      } catch (err) {
        return { reason: err instanceof Error ? err.message.split("\n")[0]! : String(err) };
      } finally {
        await page.close().catch(() => undefined);
      }
    },
    close: () => browser.close().catch(() => undefined),
  };
}

/** n videos spread evenly over the list (newest first), so that old and new uploads are both compared. */
export function pickSpread<T>(items: T[], n: number): T[] {
  if (items.length <= n) return [...items];
  return Array.from({ length: n }, (_, i) => items[Math.round((i * (items.length - 1)) / (n - 1))]!);
}

export interface TranscriptOptions {
  sample: number;
  cache: boolean;
  /** Read the public caption track where YouTube still serves it. */
  direct: boolean;
  /** Fall back to the installed Chrome. */
  browser: boolean;
  show?: boolean;
  /** For tests. */
  openBrowser?: typeof openBrowser;
  onProgress?: (message: string) => void;
}

/**
 * Fill in transcripts for a sample of videos spread over the channel's history.
 * Videos that already carry a transcript (the user's files) are kept and count toward the sample.
 */
export async function attachFetchedTranscripts(snapshot: ChannelSnapshot, pages: PageFetcher, opts: TranscriptOptions): Promise<ChannelSnapshot> {
  const videos = snapshot.videos.map((v) => ({ ...v }));
  const have = videos.filter((v) => v.transcript?.trim());
  for (const v of have) v.transcriptSource ??= "file";
  const wanted = pickSpread(videos.filter((v) => !v.transcript?.trim()), Math.max(0, opts.sample - have.length));
  const counts = { file: have.length, cache: 0, captions: 0, browser: 0, none: 0, failed: 0 };
  const reasons = new Map<string, number>();
  const fail = (v: Video, reason: string) => {
    v.transcriptStatus = "could-not-fetch";
    counts.failed++;
    reasons.set(reason, (reasons.get(reason) ?? 0) + 1);
  };
  const forBrowser: Video[] = [];
  let refused = false;
  // When the videos already read all keep their captions for browsers only, asking the rest one by one is wasted time.
  const known = videos.filter((v) => v.captions && v.captions !== "none");
  const direct = opts.direct && (known.length < 3 || known.some((v) => v.captions === "open"));
  for (const v of wanted) {
    const cached = opts.cache ? cacheGet("transcripts", v.id) : undefined;
    if (usable(cached)) {
      v.transcript = cached;
      v.transcriptSource = "cache";
      counts.cache++;
      continue;
    }
    if (direct && !refused && v.captions !== "locked" && v.captions !== "none") {
      try {
        const page = await fetchWatchPage(pages, v.id);
        v.captions = !page || !page.captionTracks.length ? "none" : page.captionTracks.every((t) => t.needsToken) ? "locked" : "open";
        const text = page && v.captions === "open" ? await readCaptionTrack(pages, page) : undefined;
        if (usable(text)) {
          v.transcript = text;
          v.transcriptSource = "captions";
          counts.captions++;
          if (opts.cache) cachePut("transcripts", v.id, text);
          continue;
        }
      } catch (err) {
        if (!(err instanceof Refused)) throw err;
        refused = true;
      }
    }
    if (v.captions === "none") {
      v.transcriptStatus = "no-captions";
      counts.none++;
    } else forBrowser.push(v);
  }
  if (forBrowser.length && !opts.browser) for (const v of forBrowser) fail(v, "YouTube serves these captions only to a browser, and the browser route is turned off");
  else if (forBrowser.length) {
    opts.onProgress?.("Opening Chrome (hidden, temporary profile) to read transcripts");
    const reader = await (opts.openBrowser ?? openBrowser)({ show: opts.show });
    if ("reason" in reader) for (const v of forBrowser) fail(v, reader.reason);
    else {
      try {
        let done = 0;
        let misses = 0;
        let next = 0;
        const worker = async () => {
          while (next < forBrowser.length) {
            const v = forBrowser[next++]!;
            // Three misses in a row with no success: stop asking, do not hammer.
            if (misses >= 3 && counts.browser === 0) {
              fail(v, "reading stopped after three failures in a row");
              continue;
            }
            const got = await reader.read(v.id);
            if (usable(got.text)) {
              v.transcript = got.text;
              v.transcriptSource = "browser";
              counts.browser++;
              misses = 0;
              if (opts.cache) cachePut("transcripts", v.id, got.text);
            } else if (got.reason === NO_BUTTON && v.captions !== "locked") {
              // A page that offers no transcript is a video without captions, not a failed read.
              v.transcriptStatus = "no-captions";
              counts.none++;
            } else {
              misses++;
              fail(v, got.reason ?? (got.text ? "the transcript is too short to be a script" : "no transcript came back"));
            }
            opts.onProgress?.(`Read transcript ${++done} of ${forBrowser.length}`);
          }
        };
        await Promise.all(Array.from({ length: Math.min(opts.show ? 1 : 3, forBrowser.length) }, worker));
      } finally {
        await reader.close();
      }
    }
  }
  const parts = [
    counts.file && `${counts.file} from your files`,
    counts.cache && `${counts.cache} from this machine's cache`,
    counts.captions && `${counts.captions} from public caption tracks`,
    counts.browser && `${counts.browser} read from the video page in a hidden Chrome window`,
    counts.none && `${counts.none} have no captions`,
    counts.failed && `${counts.failed} could not be read (${[...reasons].map(([r, n]) => `${n}: ${r}`).join("; ")})`,
  ].filter(Boolean);
  const notes = [...(snapshot.notes ?? [])];
  if (parts.length) notes.push(`Transcripts for ${have.length + wanted.length} videos spread over the channel's history: ${parts.join(", ")}.${counts.failed ? " Bring those as files with --transcripts, or run again with --show-browser." : ""}`);
  return { ...snapshot, notes, videos };
}
