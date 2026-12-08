import { OUTPERFORMER } from "../config.ts";
import { VERSION } from "../version.ts";
import type { Figure, Report, ReportLine } from "./build.ts";
import { timelineSvg } from "./timeline-svg.ts";

/**
 * One self-contained HTML file: inline CSS and SVG, no script, no external request
 * (spec: design/specs/2026-12-07-html-report.md, section 5). Lays out the Report; computes nothing.
 */

/** The one escaping function for every string that comes from a snapshot. */
export function esc(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

export const FOOTER = "Counts from public data. Views ÷ usual level is an Unbox estimate · not YouTube data. Labels marked provisional wait for calibration. Patterns are correlations, not causes. No view or revenue prediction.";
const ESTIMATE = "Unbox estimate · not YouTube data";

const link = (href: string, text: string) => `<a href="${esc(href)}" rel="noopener noreferrer">${text}</a>`;

function dots([n, m]: [number, number], cls: string): string {
  const shown = Math.min(m, 20);
  const filled = Math.round((n / m) * shown);
  return `<span class="dots ${cls}" aria-hidden="true">${"●".repeat(filled)}<span class="off">${"●".repeat(shown - filled)}</span></span>`;
}

function line(l: ReportLine, cls: string): string {
  const count = l.count ? `${dots(l.count, cls)} <b>${l.count[0]} of ${l.count[1]}</b>${l.note ? ` <span class="note">${esc(l.note)}</span>` : ""}` : "";
  const evidence = l.evidence
    .map((e) => `<li>${link(e.url, esc(e.title))}${e.ratio !== undefined ? ` · ${e.ratio.toFixed(1)}×${e.outperformer ? ` · ${OUTPERFORMER.provisional ? "outperformer (provisional)" : "outperformer"}` : ""}` : ""}</li>`)
    .join("") + (l.more ? `<li>and ${l.more} more</li>` : "");
  return `<details class="line"><summary><span class="text">${esc(l.text)}</span>${l.kind === "judgment" ? ' <span class="tag">judgment</span>' : ""}<br>${count}</summary><ul class="evidence">${evidence}</ul></details>`;
}

function figure(f: Report["figures"][number]): string {
  if ("notMeasured" in f) return `<div class="fig"><div class="big muted">Not measured</div><div class="small">${esc(f.notMeasured)}</div></div>`;
  const x = f as Figure;
  return `<div class="fig${x.id === "highest-ratio" ? " hot" : ""}"><div class="big">${esc(x.big)}</div><div class="small">${esc(x.small)}${x.estimate ? `<br><span class="est">${ESTIMATE}</span>` : ""}</div></div>`;
}

function column(title: string, sub: string, cls: string, body: string): string {
  return `<section class="col ${cls}"><header><h2>${title}</h2><span>${sub}</span></header>${body}</section>`;
}

const CSS = `
:root{--bg:#0d1f4a;--panel:#13286a;--ink:#fff;--muted:#a9b6dc;--hot:#e8175d;--keep:#1f8a4c;--card:#fff;--cardink:#13204a;--line:#4b5fa8}
@media (prefers-color-scheme: light){:root{--bg:#f4f6fb;--panel:#e6ebf7;--ink:#13204a;--muted:#4a5577;--line:#9aa6cc}}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.5 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}
main{max-width:1200px;margin:0 auto;padding:48px 32px}
.meta{color:var(--muted);font-size:15px}.badge{background:var(--hot);color:#fff;border-radius:999px;padding:3px 12px;font-weight:700;font-size:13px;margin-right:10px}
h1{font-size:44px;line-height:1.15;margin:16px 0}.lead{color:var(--muted);max-width:760px;font-size:18px}.est{color:var(--muted);font-size:13px}
.figs{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:24px;margin:32px 0}.fig{border-top:3px solid var(--line);padding-top:12px}.fig.hot{border-color:var(--hot)}.fig.hot .big{color:var(--hot)}
.big{font-size:34px;font-weight:700}.big.muted{color:var(--muted);font-size:22px}.small{color:var(--muted);font-size:14px}
.chart{background:var(--panel);border-radius:12px;padding:16px 20px;margin:24px 0}.chart svg{width:100%;height:auto}
.cols{display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:20px;margin:24px 0}
.col{background:var(--card);color:var(--cardink);border-radius:10px;padding:18px 22px;border-top:6px solid var(--line)}.col.keep{border-color:var(--keep)}.col.change{border-color:var(--hot)}
.col header{display:flex;justify-content:space-between;align-items:baseline}.col h2{margin:0 0 8px;font-size:24px}.col header span{color:#6b7594;font-size:14px}
.dots{letter-spacing:2px}.dots.keep{color:var(--keep)}.dots.change{color:var(--hot)}.dots .off{color:#d6dbea}.note{color:#6b7594;font-size:13px}.tag{font-size:12px;border:1px solid #6b7594;border-radius:4px;padding:0 4px;color:#6b7594}
details.line{margin:10px 0}details.line summary{cursor:pointer;list-style:none}details.line summary::-webkit-details-marker{display:none}.evidence{font-size:14px;margin:6px 0 0 0;padding-left:18px}
.col a{color:#2a4bd6}a{color:#8fb0ff}code{background:#eef1f8;color:#13204a;border-radius:4px;padding:4px 8px;display:block;margin:6px 0 12px;font-size:14px}
.empty{color:#6b7594}.section{margin:40px 0}.section h2{font-size:26px}.section pre{white-space:pre-wrap;font:14px/1.5 ui-monospace,Menlo,monospace;color:var(--muted)}
table{border-collapse:collapse;font-size:14px}td,th{border-bottom:1px solid var(--line);padding:4px 10px;text-align:left}
footer{color:var(--muted);font-size:13px;margin-top:40px}
@media print{body{background:#fff;color:#000}details{display:block}details>*{display:block}.chart{background:#fff}}
`;

export function renderHtml(r: Report, opts: { markdown?: string } = {}): string {
  const h = r.headline;
  const meta = `Unbox channel breakdown · ${esc(r.channel.title)} · ${r.videos} long-form videos${r.readDate ? ` · read ${esc(r.readDate)}` : ""}`;
  const keepBody = r.keep.length ? r.keep.map((l) => line(l, "keep")).join("") : '<p class="empty">No clear pattern among top videos yet.</p>';
  const changeBody = r.change.length ? r.change.map((l) => line(l, "change")).join("") : '<p class="empty">Nothing found that would make your channel look like this one, in what this version measures.</p>';
  const nextBody = r.next.length ? r.next.map((n) => `<p>${esc(n.text)}</p>${n.command ? `<code>${esc(n.command)}</code>` : ""}`).join("") : '<p class="empty">No step to take in this version.</p>';
  const notMeasured = r.notMeasured.map((n) => `<li><b>${esc(n.part)}</b>: ${esc(n.reason)}. ${esc(n.unlock)}</li>`).join("");
  const infl = r.teardown.inflection;
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="generator" content="Unbox ${esc(VERSION)}">
<title>Unbox · ${esc(r.channel.title)}</title>
<style>${CSS}</style>
</head>
<body>
<main>
<p class="meta">${meta}</p>
<h1>${esc(h.text)}</h1>
${h.estimate ? `<p class="est">${ESTIMATE}</p>` : ""}
${r.lead.length ? `<p class="lead">${r.lead.map(esc).join(" ")}</p>` : ""}
${infl.found ? "" : `<p class="small">No clear inflection.</p>`}
<div class="figs">${r.figures.map(figure).join("")}</div>
<div class="chart">${timelineSvg(r.timeline)}
<details><summary class="small">Data</summary><table><thead><tr><th>#</th><th>Title</th><th>Views</th><th>Usual level</th><th>Ratio</th><th>Date</th></tr></thead><tbody>${r.timeline.points
    .map((p) => `<tr><td>${p.order}</td><td>${esc(p.title)}</td><td>${p.views.toLocaleString("en-US")}</td><td>${p.usualLevel !== undefined ? Math.round(p.usualLevel).toLocaleString("en-US") : "no ratio"}</td><td>${p.ratio !== undefined ? `${p.ratio.toFixed(1)}×${p.outperformer ? ` ${OUTPERFORMER.provisional ? "outperformer (provisional)" : "outperformer"}` : ""}` : ""}</td><td>${p.date ?? "n/a"}</td></tr>`)
    .join("")}</tbody></table></details>
<p class="est">${ESTIMATE}</p></div>
<div class="cols">
${column("Keep", "the system", "keep", keepBody)}
${column("Change", "to stand apart", "change", changeBody)}
${column("Do this next", "your moves", "next", nextBody)}
</div>
${r.oneChannel ? `<p class="small">These are this channel's patterns, which may be its own style. Add 2–4 channels of the same niche to see what they share.</p>` : ""}
${opts.markdown ? `<section class="section"><h2>Evidence</h2><pre>${esc(opts.markdown)}</pre></section>` : ""}
<section class="section"><h2>Not measured</h2><ul>${notMeasured}</ul></section>
<footer><p>${FOOTER}</p><p>Not in this version yet: ${r.notInThisVersion.map(esc).join(", ")}.</p><p>Made with ${link("https://github.com/nhule9279/unbox-channel", "Unbox")} ${esc(VERSION)}.</p></footer>
</main>
</body>
</html>
`;
}
