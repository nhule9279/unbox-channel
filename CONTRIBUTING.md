# Contributing

Thanks for helping. Unbox is only useful if creators can trust the numbers and if it never turns into a copying tool, so most rules here protect those two things.

Coding agents and contributors: the workflow (issues, specs, tests first, calibration, review) is in [AGENTS.md](AGENTS.md).

## Ground rules

1. **Numbers are computed by code.** A teardown is a pure function: a channel snapshot in, numbers and evidence out. No network and no model calls inside `src/teardown.ts` or `src/signals/`. A language model may word a result; it never produces the number.
2. **Every signal ships with a test that shows where it must stay quiet.** For example, a channel with too few videos, or a pattern seen in one video only. Results say how often a pattern was seen ("seen in 4 of 10").
3. **Correlation, never cause.** Results describe what top videos have in common, not what makes a video do well. How often a pattern recurs is a level (high, medium, low) printed next to its count, never a prediction; a label shown before calibration is marked "provisional". Do not use "clone", "copy what works", "viral score", "safe", "guaranteed", "secret" or "formula", and do not say a feature "makes" a video perform.
4. **No copying.** Output quotes another creator's transcript only as evidence: the hook line or the opening line of a named section, each with its timestamp, at most one sentence of 25 words, at most 5 quotes per video, never more than 10% of that video's words, never two consecutive sections and never a full script (PRD principle 8; the numbers are proposed and the R4 spec may change them). Descriptions are not quoted beyond 10 consecutive words, and a video's public title is shown only to identify the video. Other people's transcripts and preview frames are kept only in the user's local cache, for 7 days; never in the repository, fixtures or reports, and reports never contain their images.
5. **Public data, read politely.** Unbox reads public pages and the official API when a key is given. It never downloads video or audio, signs in, fakes a token or rotates proxies. When YouTube refuses, it stops and says so.
6. **Fixtures are fictional.** Never commit real channel data, private scripts, analytics or credentials. Use invented channels and `*.example` URLs.
7. **English** for code, docs, skills and error messages. Translations of the README are welcome under `docs/readme/`.

## Development

The built package (`dist/`) runs on Node 20 or later. Development needs Node 22.18 or later, because `npm test` and the tests run the TypeScript sources directly.

```bash
npm install
npm test            # Node 22.18+ (tests run the TypeScript directly)
npm run typecheck
npm run build
node dist/cli.js channel --from examples/channels/outliers-channel.json
```

Thresholds live in `src/config.ts`. If you change how a signal is computed, update its entry in `src/explain.ts` in the same pull request.

## Releasing (maintainers)

A release is its own pull request that changes only the version: `version` in `package.json` and `package-lock.json`, and `VERSION` in `src/version.ts` (a test checks they match), plus the README status line and ROADMAP.md. The first release also removes `"private": true` from `package.json`. A release pull request is merged only with the maintainer's explicit consent ("duyệt" in the project chat).

When it lands on `main`, the Publish workflow (`.github/workflows/publish.yml`) runs the checks, installs the packed package and runs it on the example channel, then publishes to npm with provenance. It publishes nothing while `package.json` is private or when that version is already on npm. It needs the repository secret `NPM_TOKEN`: an npm granular access token with read and write access to `unbox-channel` (for the first release, to all packages, because the package does not exist yet). npm ends direct publishing with 2FA-bypass tokens around January 2027, so after the first release set up trusted publishing for this repository and workflow (`publish.yml`) on npmjs.com, then delete the secret and, in the same pull request, the `NODE_AUTH_TOKEN` line of the publish step: the workflow already runs an npm that publishes through OIDC.

The MCP Registry step is left out until the package has an MCP server.
