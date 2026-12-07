@AGENTS.md

# Claude Code specifics

The workflow in AGENTS.md is the rule. This repository enables the Superpowers plugin (`.claude/settings.json`); the mapping below says how its skills fit that workflow. Where a skill and these rules differ, these rules win.

## When to use the Superpowers workflow

- Only for changes to code, tests, fixtures or skills in this repository. Analysis, research, calibration runs and questions do not need it.
- New signal, new requirement, change to how a number is computed: `brainstorming` (spec in `design/specs/`, maintainer approves) → `writing-plans` (plan in `design/plans/`) → `executing-plans` → `test-driven-development` → `verification-before-completion` → calibration gate → `requesting-code-review` → pull request.
- Small change (see AGENTS.md): skip brainstorming and planning. Use `systematic-debugging` for a wrong-call report or a bug, then `test-driven-development` and `verification-before-completion`.
- Changes to `skills/` (`channel-breakdown`, `video-teardown`, once they exist): use `writing-skills`.
- Releases do not go through Superpowers. Follow CONTRIBUTING > Releasing.

## Overrides

- Specs and plans go in `design/specs/` and `design/plans/`, never in `docs/superpowers/` (`docs/` ships to npm). A spec links its issue and PRD requirement and covers how, not what.
- `finishing-a-development-branch`: the only option is to push the branch and open a pull request. Never merge locally and never push to `main`.
- Default to `executing-plans`. Use `subagent-driven-development` only for plans with about six or more independent tasks.
- Worktrees on a local machine go in `.worktrees/` (ignored by git). A cloud session is already isolated.
- Do not use the brainstorming visual companion.
