import { copyFileSync, mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { cacheDir } from "../ingest/cache.ts";
import type { Report } from "./build.ts";

/**
 * The report stays on this machine: it is written to the cache folder, and the path is printed.
 * `--html <file>` writes a copy elsewhere only when the user asks (PRD R8).
 */
export function saveReport(r: Report, html: string, opts: { copyTo?: string } = {}): { html: string; json: string; copy?: string } {
  const dir = join(cacheDir(), "reports");
  mkdirSync(dir, { recursive: true });
  const base = `${r.channel.id.replace(/[^\w-]/g, "_")}-${r.readDate ?? "undated"}`;
  const out = { html: join(dir, `${base}.html`), json: join(dir, `${base}.json`) };
  writeFileSync(out.html, html);
  writeFileSync(out.json, JSON.stringify(r, null, 2) + "\n");
  if (opts.copyTo) {
    mkdirSync(dirname(opts.copyTo), { recursive: true });
    copyFileSync(out.html, opts.copyTo);
    return { ...out, copy: opts.copyTo };
  }
  return out;
}
