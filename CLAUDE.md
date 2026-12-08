@AGENTS.md

# Claude Code specifics

**Pipeline mode.** Read AGENTS.md > Pipeline mode first. While the mode is `grok`, do not write code, open pull requests or merge unless the maintainer asks for that piece of work by name; answer questions and do analysis only. When the maintainer says to switch back to Claude, follow "Switching back" in `design/handover-grok.md`.

The workflow in AGENTS.md is the rule. This file says how Claude Code works through it on Unbox, with the least ceremony that still keeps each step.

## Which steps a change needs

- Only changes to code, tests, fixtures or skills follow these steps. Analysis, research, calibration runs and questions do not.
- New signal, new requirement, change to how a number is computed: spec in `design/specs/` (maintainer approves) → plan in `design/plans/` → test first → verify → calibration gate → one self-review → pull request.
- The spec is already approved (most report-core issues: see `design/specs/`): start at the plan. If a plan for it is already in `design/plans/`, start at the code. Raise with the maintainer only what no approved spec covers.
- Small change (see AGENTS.md): no spec, no plan. For a wrong-call report or a bug, find the cause first and reproduce it in a failing test on a fictional fixture, then fix it and verify.
- Changes to `skills/` (`channel-breakdown`, `video-teardown`, once they exist): write down the case the skill must handle, run the skill on a fictional fixture before and after the change, and keep its wording within CONTRIBUTING's ground rules.
- Releases follow CONTRIBUTING > Releasing.

## How each step is done

- **Spec**: in `design/specs/`, never under `docs/` (`docs/` ships to npm). It links its issue and PRD requirement and covers how, not what.
- **Plan**: short. One step per behaviour, each naming the fictional fixture, the test that proves it and the files it touches. No full code listings; the code is written test first.
- **Test first**: write the failing test, run it and watch it fail for the expected reason, then write the code that makes it pass.
- **Verify**: AGENTS.md step 4, `npm run typecheck`, `npm test`, `npm run build` and the example CLI command, with their output read, not assumed. Do not report work as done before this.
- **Self-review**: once, before opening the pull request, and only for spec'd changes: read the whole diff against the Cross-review checklist and fix what breaks it. Small changes skip it, because the Claude review workflow and the other agent already review every pull request.
- **Review comments**: check each comment from the Claude review workflow or Grok against AGENTS.md before changing code, and reply on the pull request when a suggestion is declined.
- **Finishing**: push the branch and open a pull request. Never merge locally and never push to `main`.
- **Worktrees** on a local machine go in `.worktrees/` (ignored by git). A cloud session is already isolated.
