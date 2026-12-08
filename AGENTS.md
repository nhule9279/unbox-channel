# Working on Unbox: guide for coding agents

This file is for every coding agent that works on this repository (Claude Code, Grok Build, Codex and others) and for human contributors. It adds a workflow on top of [CONTRIBUTING.md](CONTRIBUTING.md), whose ground rules are binding: numbers computed by code, public data read politely, no copying of other people's work, fictional fixtures only, no promises, English.

## Pipeline mode

**Current mode: `grok`** (since 2026-12-08). The maintainer switches the mode; an agent never does.

| | `grok` mode (now) | `claude` mode |
|---|---|---|
| Writes issues, specs and plans | Grok | Claude |
| Writes code | Grok, for every issue, core included | Claude for the core, Grok for work that stands apart |
| Review | Grok checks its own pull request against the Cross-review checklist and records the result in the description; the Claude review workflow reviews every pull request automatically | Claude review workflow, and the other agent by name |
| Approves a spec | The maintainer, by commenting "duyệt spec" on the pull request that adds it | The maintainer, in the project chat |
| Merges | The maintainer, with the Merge button on GitHub. Nobody else merges | Claude, after the maintainer's "duyệt" in the project chat |
| Releases | Grok opens the release pull request; the maintainer merges it; `publish.yml` publishes | Claude, with the maintainer's consent |
| Calibration and live runs | Grok writes the command; the maintainer runs it on their machine and pastes the numbers | Same, prepared by Claude |

In `grok` mode Claude sessions do not write code, open pull requests or merge unless the maintainer asks for that piece of work by name. Where a rule below says "Claude" for writing specs, owning the core or merging, read it for the mode in this table. Grok runs under the maintainer's GitHub account, so GitHub cannot tell the two apart: Grok never merges, never approves, and never adds a label that the maintainer alone is meant to add.

Working rules in `grok` mode:

- At most two issues are in progress at once, and they never touch the same files. Each issue lists the files it will change. `src/explain.ts`, `src/config.ts` and the report code are the usual places where two branches collide; do one such issue at a time, and merge `main` into your branch as soon as it moves.
- Every request to an agent is a new comment or review, never an edit of an earlier comment: a listener does not see edits.
- After three rounds of "needs changes" from the Claude review workflow on one pull request, stop pushing and write a comment for the maintainer that says what is still disputed.

The state of the work at the handover, and how to switch back, are in [design/handover-grok.md](design/handover-grok.md).

## Commands

```bash
npm install
npm run typecheck
npm test            # Node 22.18+ (tests run the TypeScript directly)
npm run build
node dist/cli.js channel --from examples/channels/outliers-channel.json
```

Thresholds live in `src/config.ts`. A change to how a signal is computed updates its entry in `src/explain.ts` in the same pull request.

## Where things live

| What | Where |
|---|---|
| Requirements and roadmap (source of truth) | The maintainer's Notion PRD and Roadmap, mirrored in [docs/PRD.md](docs/PRD.md) and [ROADMAP.md](ROADMAP.md). Do not invent requirements; if an issue needs one that is not written, ask. |
| Work items | GitHub Issues. One issue, one branch, one pull request. |
| Design specs and implementation plans | `design/specs/` and `design/plans/`. Never under `docs/`: `docs/` is published to npm. |
| Reading public YouTube pages | `src/ingest/`, copied from unslop-channel (see NOTICE). Fixes that also apply to Unslop are reported there, not copied back by hand. |
| Teardown computation | `src/teardown.ts` for now; signals move to `src/signals/` as they are added. |
| Real channel data used for calibration | Outside this repository, on the maintainer's machine. Only fictional fixtures go in `test/` and `examples/`. |

## Who takes which issue

- Issues are labelled `agent:claude` or `agent:grok`. Take only issues labelled for you. An unlabelled issue belongs to the maintainer until they label it.
- Specs are written by Claude in `claude` mode and by Grok in `grok` mode, and approved by the maintainer before any code is handed out. In `claude` mode Grok does not write specs; an issue that needs one stays with Claude until the spec is approved.
- Grok is woken by an issue being assigned, not by a label. The `assign-grok` workflow assigns an issue to the maintainer's account (the only account on the repository) as soon as it gets the `agent:grok` label, and Grok starts work. So add `agent:grok` only when the issue is ready to start now, and to one or two issues at a time, never to many at once: its spec, if it needs one, is approved and anything it depends on is merged. Whoever is woken by an assignment still checks the label and takes only issues labelled for them.
- Never assign Claude's issues or pull requests to the maintainer's account (`nhule9279`), and never request that account's review on them: an assignment there wakes Grok by mistake.
- Other labels: `needs-spec` (write and get a spec approved first), `calibration` (needs a run on the calibration sample), `now` and `next` (roadmap column).
- Default split in `claude` mode: Claude owns the computation core (`src/ingest/`, `src/teardown.ts`, `src/signals/`, `src/config.ts`, `src/explain.ts`), the CLI and MCP server, calibration and releases. Grok takes work that stands apart: documentation, translated READMEs under `docs/readme/`, examples and fictional fixtures. In `grok` mode Grok owns all of it.
- If your issue needs a change in a file the other agent owns, say so in the issue before you change it.
- Branch name: `<agent>/<issue-number>-<short-slug>`, for example `grok/12-readme-vi`.

## Workflow

1. **Spec** (skip for small changes). For a new signal, a new requirement or a change to how a number is computed, write a short spec in `design/specs/YYYY-MM-DD-<topic>.md`: what is measured, from which public data, the PRD requirement it serves, how the result is worded (correlation, never cause), its evidence level and the misleading results it must not produce. Link the issue. Wait for the maintainer to approve it before writing code.
2. **Plan** (skip for small changes). Break the approved spec into small steps in `design/plans/YYYY-MM-DD-<topic>.md`, each with the test that proves it.
3. **Test first.** Write the failing test before the code, on a fictional fixture that shows the case. Watch it fail, then make it pass.
4. **Verify.** `npm run typecheck`, `npm test` and `npm run build` pass, and the example CLI command runs. Do not report work as done before this.
5. **Live run** (when ingestion changes). Run the built CLI on a few real public channels and report what changed. Live runs happen on the maintainer's machine, not in a cloud session, and their output is not committed.
6. **Calibration gate.** A change to a threshold or to how a signal is computed is re-run on the calibration sample before review. The pull request states the before and after numbers. Before calibration, a label such as "outperformer" is shown only marked "provisional", next to the number it rests on; the mark is removed only when calibration supports the threshold.
7. **Pull request.** Fill in the template, write `Closes #<issue>`, and ask the other agent for cross-review by naming it under Reviewer in the description (not a GitHub review request, which would go to the maintainer's account). The Claude review workflow also reviews every pull request against this file and posts its findings as comments; mention `@claude` in a comment to ask it something. CI must be green. **Approval in `grok` mode:** the maintainer reviews the pull request on GitHub and merges it with the Merge button; that click is the approval. **Approval in `claude` mode, one approval point:** every pull request, from any agent, is brought to the maintainer for approval in one place only, the project chat, where Claude presents it. The maintainer approves by replying "duyệt" ("approved") in the project chat; nothing else counts as approval for a merge. Only then does Claude merge it. Other agents never ask the maintainer to merge anywhere else and never merge themselves.
8. **Release.** A version bump is its own pull request and is merged only with the maintainer's explicit consent. When it lands on `main`, `publish.yml` publishes it (see CONTRIBUTING > Releasing).
9. **Docs.** After a merge that changes behaviour, update README, ROADMAP.md and docs/PRD.md to match, and tell the maintainer so the Notion pages can be synced.

A **small change** is a fix with a clear cause, wording, docs or a test. It skips steps 1 and 2; describe the intended change in a few lines in the issue or pull request instead.

## Cross-review checklist

When you review another agent's pull request, check:

- The change does what its issue (and spec, if any) says, and nothing else.
- Every number in the output is computed by code from the snapshot; no network or model call inside `src/teardown.ts` or `src/signals/`.
- Each new or changed signal has a test on a fictional fixture, including a case where it must stay quiet, and states its evidence ("seen in N of M").
- Wording: correlation, never cause; no banned words (see CONTRIBUTING.md); views relative to a channel's usual level are labelled "Unbox estimate · not YouTube data"; no viral score and no prediction of views or revenue; recurrence levels (high, medium, low) sit next to "seen in N of M".
- Any label or level shown before calibration (the "outperformer" label at 3×, recurrence levels) is marked "provisional"; removing the mark needs calibration numbers.
- Quotes from someone else's transcript only as evidence and within the cap of PRD principle 8: the hook line or a named section's opening line, with timestamp; one sentence of at most 25 words; at most 5 per video; at most 10% of the video's words; never two consecutive sections; never a full script. These numbers are proposed and the R4 spec (#28) may change them; check against the latest approved spec. A test checks the cap. Descriptions: no more than 10 consecutive words. Public titles only identify a video.
- Transcripts and preview frames read from YouTube go only to the local cache (7 days), never into the repository, fixtures, reports or any other file; no report contains images.
- No public rankings or leaderboards of channels.
- No real or private data in fixtures, examples or tests.
- Reading public pages stays polite: no video or audio download, no login, no faked tokens, no proxy rotation, and a refusal stops the read.
- `src/explain.ts` matches any change in how a signal is computed; threshold changes carry calibration numbers.
- No version bump outside a release pull request.

## Never

- Push to `main`, or bump the version in a feature pull request.
- Merge a pull request yourself. In `grok` mode only the maintainer merges, on GitHub. In `claude` mode only Claude merges, after the maintainer's "duyệt" in the project chat, and nobody asks the maintainer for a merge anywhere else.
- Commit real channel data, credentials or analytics.
- Put specs, plans or notes under `docs/`.
- Download video or audio, sign in to YouTube, fake a token, rotate proxies, or retry after YouTube refuses.
- Add telemetry, or a feature whose purpose is to copy another channel's work.
- Edit the unslop-channel repository from here.
