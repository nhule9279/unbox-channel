@AGENTS.md

# Claude Code specifics

The workflow in AGENTS.md is the rule. This repository enables the Superpowers plugin (`.claude/settings.json`); the mapping below says how its skills fit that workflow. Where a skill and these rules differ, these rules win.

## When to use the Superpowers workflow

- Only for changes to code, tests, fixtures or skills in this repository. Analysis, research, calibration runs and questions do not need it.
- New signal, new requirement, change to how a number is computed: `brainstorming` (spec in `design/specs/`, maintainer approves) → `writing-plans` (plan in `design/plans/`) → `executing-plans` → `test-driven-development` → `verification-before-completion` → calibration gate → `requesting-code-review` → pull request.
- The spec is already approved (most report-core issues: see `design/specs/`): skip `brainstorming` and start at `writing-plans`. If a plan for it is already in `design/plans/`, start at `executing-plans`. Brainstorm only what no approved spec covers, and only the open questions.
- Small change (see AGENTS.md): skip brainstorming and planning. Use `systematic-debugging` for a wrong-call report or a bug, then `test-driven-development` and `verification-before-completion`.
- Changes to `skills/` (`channel-breakdown`, `video-teardown`, once they exist): use `writing-skills`.
- Releases do not go through Superpowers. Follow CONTRIBUTING > Releasing.

## Overrides

- Specs and plans go in `design/specs/` and `design/plans/`, never in `docs/superpowers/` (`docs/` ships to npm). A spec links its issue and PRD requirement and covers how, not what.
- `finishing-a-development-branch`: the only option is to push the branch and open a pull request. Never merge locally and never push to `main`.
- Default to `executing-plans`. Use `subagent-driven-development` only for plans with about six or more independent tasks.
- Worktrees on a local machine go in `.worktrees/` (ignored by git). A cloud session is already isolated.
- Do not use the brainstorming visual companion.
- Plans are short: one step per behaviour, each naming the fictional fixture and the test that proves it, and the files it touches. No full code listings; the code is written test first in `executing-plans`.
- `verification-before-completion` means AGENTS.md step 4: `npm run typecheck`, `npm test`, `npm run build` and the example CLI command, with their output read, not assumed.
- `requesting-code-review`: once, before opening the pull request, and only for spec'd changes. Small changes skip it: the Claude review workflow and the other agent already review every pull request. Fix what it finds that breaks the Cross-review checklist; note the rest in the pull request.
- `receiving-code-review` applies to comments from the Claude review workflow and from Grok: check each against AGENTS.md before changing code, and reply on the pull request when a suggestion is declined.
- Superpowers is for Claude Code only. Grok and other agents follow AGENTS.md as written; nothing here asks them to install the plugin.
- If the Superpowers skills are not loaded in a session (for example a cloud or project session where the plugin is not enabled on the account), follow the same steps from AGENTS.md by hand and say so in the pull request.
