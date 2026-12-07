# Roadmap

Where Unbox is going, in order. The reasons and the requirements for each item are in [docs/PRD.md](docs/PRD.md).

Last updated: 2026-12-07. There are no dates here on purpose: items ship when their tests pass, and the order is the commitment.

## Shipped

Nothing released yet.

## Now

1. **PRD v0.1.** Approved; English copy in [docs/PRD.md](docs/PRD.md).
2. **Repository scaffold.** Workflow, CI, review workflow, templates; public-page reading copied from Unslop with its tests; a minimal `channel` command on a fictional example channel.
3. **Issues and the first spec.** One issue per v0.1 part, labelled for the agent that takes it; a spec for the first signal.

## Next (v0.1)

- **R1 Channel teardown:** cadence, title forms, top and newest, topic groups, length, ratio to the channel's usual level (sorted, not labelled, until calibration), inflection point; several channels side by side.
- **Transcript reader for Unbox:** keeps segment timestamps; transcripts read from YouTube are cached on the user's machine for 7 days.
- **R2 Channel breakdown:** 10 videos (5 most viewed in 12 months, 5 newest), `--drop`, `--add`, `--more 10`.
- **R3 Keep / change to stand apart:** every line "seen in N of M", with policy and evidence level.
- **R4 Video teardown:** hook, structure, pace, with timestamps.
- **R5 Differentiation check:** draft titles against saved breakdowns.
- **Surfaces:** `explain`, MCP server, `channel-breakdown` and `video-teardown` skills, Claude Code plugin.
- **Calibration** on the maintainer's machine, then the first release.

## Later

- **R6 Visual teardown** from public preview frames.
- **R7 Topic suggestions** from existing breakdowns.
- Draft script check against reference channels.
- Calling the Unslop engine directly instead of copied code.
