import { openBrowser } from "./ingest/transcripts.ts";

export const CHROME_MISSING =
  "Google Chrome was not found on this machine. The transcript panel will not be read. A public caption track and this machine's cache still are.\n";

export const YOUTUBE_SETUP = "YouTube: not checked here. A run with a channel checks it on the first read.\n";

/** The first numeric component of a Node version. `22.18.0` is 22. */
export function nodeMajor(version: string): number {
  const major = Number(version.split(".")[0]);
  return Number.isFinite(major) ? major : 0;
}

/** Passed checks are a line for `setup`. A block is the sentence and is not a pass. */
export function nodeLine(version: string): { ok: boolean; line: string } {
  if (nodeMajor(version) < 22) return { ok: false, line: `Node ${version} is below 22. Unbox needs Node 22 or later.\n` };
  return { ok: true, line: `Node ${version}.\n` };
}

/** Says whether a key is set. The value is never copied into the sentence. */
export function keyLine(apiKey: string | undefined): string {
  const set = apiKey !== undefined && apiKey.trim() !== "";
  return set ? "YOUTUBE_API_KEY is set. It is not sent to a check request.\n" : "YOUTUBE_API_KEY is not set. The key is optional.\n";
}

/** A trimmed key, or nothing. An empty string and a missing variable are the same. */
export function resolvedApiKey(given: string | undefined): string | undefined {
  const value = (given !== undefined ? given : process.env.YOUTUBE_API_KEY)?.trim();
  return value ? value : undefined;
}

/**
 * Launch the installed Chrome once and close it. A missing browser or a missing
 * automation library is the same result: the run continues without the panel.
 */
export async function probeInstalledChrome(): Promise<"found" | "missing"> {
  const opened = await openBrowser();
  if ("reason" in opened) return "missing";
  await opened.close();
  return "found";
}
