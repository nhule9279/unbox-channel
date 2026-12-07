// Copied from unslop-channel@53cd10c (src/ingest/pages.ts). Changes for Unbox are listed in NOTICE.
/**
 * Shared plumbing for reading public YouTube pages without a key: the same pages and the
 * same requests a signed-out browser makes. Nothing here signs in, solves a challenge or
 * retries a refused request. When YouTube says no, the caller gets a Refused error and stops.
 */

export interface PageResponse {
  ok: boolean;
  status: number;
  text(): Promise<string>;
}
export type PageFetcher = (url: string, init?: { method?: string; headers?: Record<string, string>; body?: string }) => Promise<PageResponse>;

/** YouTube refused or changed something. Callers stop fetching that kind of data and say so in the report. */
export class Refused extends Error {}

/** One request at a time, at least gapMs apart. Never retries. */
export function paced(fetcher: PageFetcher, gapMs = 500): PageFetcher {
  let queue: Promise<unknown> = Promise.resolve();
  let last = 0;
  return (url, init) => {
    const run = queue.then(async () => {
      const wait = last + gapMs - Date.now();
      if (wait > 0) await new Promise((r) => setTimeout(r, wait));
      last = Date.now();
      return fetcher(url, init);
    });
    queue = run.catch(() => undefined);
    return run;
  };
}

/** The JSON object that follows a marker such as "var ytInitialData = " in a page. */
export function jsonAfter(html: string, marker: string): unknown {
  const at = html.indexOf(marker);
  if (at < 0) return undefined;
  const start = html.indexOf("{", at);
  if (start < 0) return undefined;
  let depth = 0;
  let inString = false;
  let escaped = false;
  for (let k = start; k < html.length; k++) {
    const c = html[k];
    if (inString) {
      if (escaped) escaped = false;
      else if (c === "\\") escaped = true;
      else if (c === '"') inString = false;
    } else if (c === '"') inString = true;
    else if (c === "{") depth++;
    else if (c === "}" && --depth === 0) {
      try {
        return JSON.parse(html.slice(start, k + 1));
      } catch {
        return undefined;
      }
    }
  }
  return undefined;
}

/** Every value stored under `key`, anywhere in a JSON tree. Page layouts move; key names move less. */
export function findAll(node: unknown, key: string, out: unknown[] = []): unknown[] {
  if (node && typeof node === "object") {
    if (!Array.isArray(node) && key in node) out.push((node as Record<string, unknown>)[key]);
    for (const v of Object.values(node)) findAll(v, key, out);
  }
  return out;
}

export interface PageConfig {
  apiKey: string;
  clientVersion: string;
}

/** The public web client settings every YouTube page carries, needed to ask for "the next page". */
export function pageConfig(html: string): PageConfig | undefined {
  const apiKey = html.match(/"INNERTUBE_API_KEY":"([\w-]+)"/)?.[1];
  const clientVersion = html.match(/"INNERTUBE_CLIENT_VERSION":"([\w.]+)"/)?.[1];
  return apiKey && clientVersion ? { apiKey, clientVersion } : undefined;
}

/** Ask for a continuation the way the page itself does when a viewer scrolls. */
export async function continuation(fetcher: PageFetcher, cfg: PageConfig, path: "browse" | "next", token: string): Promise<unknown> {
  const res = await fetcher(`https://www.youtube.com/youtubei/v1/${path}?key=${cfg.apiKey}&prettyPrint=false`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ context: { client: { clientName: "WEB", clientVersion: cfg.clientVersion, hl: "en" } }, continuation: token }),
  });
  if (!res.ok) throw new Refused(`YouTube answered HTTP ${res.status}.`);
  try {
    return JSON.parse(await res.text());
  } catch {
    throw new Refused("YouTube's answer could not be read.");
  }
}

export async function getPage(fetcher: PageFetcher, url: string): Promise<string> {
  const res = await fetcher(url);
  if (!res.ok) throw new Refused(`YouTube answered HTTP ${res.status}.`);
  const html = await res.text();
  if (/consent\.youtube\.com|\/sorry\/index/.test(html.slice(0, 5000)) && !html.includes("ytInitialData")) throw new Refused("YouTube showed a consent or verification page instead of the video page.");
  return html;
}

const str = (x: unknown): string | undefined => (typeof x === "string" ? x : undefined);
export const tokensIn = (node: unknown): string[] => findAll(node, "continuationCommand").map((c) => str((c as { token?: unknown }).token)).filter((t): t is string => !!t);
