# Contributing

Thanks for helping. Unbox is only useful if creators can trust the numbers and if it never turns into a copying tool, so most rules here protect those two things.

Coding agents and contributors: the workflow (issues, specs, tests first, calibration, review) is in [AGENTS.md](AGENTS.md).

## Ground rules

1. **Numbers are computed by code.** A teardown is a pure function: a channel snapshot in, numbers and evidence out. No network and no model calls inside `src/teardown.ts` or `src/signals/`. A language model may word a result; it never produces the number.
2. **Every signal ships with a test that shows where it must stay quiet.** For example, a channel with too few videos, or a pattern seen in one video only. Results say how often a pattern was seen ("seen in 4 of 10").
3. **Correlation, never cause.** Results describe what top videos have in common, not what makes a video do well. Do not use "clone", "copy what works", "viral score", "safe", "guaranteed", "secret" or "formula", and do not say a feature "makes" a video perform.
4. **No copying.** Output never quotes more than 10 consecutive words of another creator's transcript or description; a video's public title is shown only to identify the video. Other people's transcripts are kept only in the user's local cache, for 7 days; never in the repository, fixtures or reports.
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

No release has been made yet. `package.json` is marked private until the first release pull request adds a publish workflow, removes that flag and bumps the version. That pull request is merged only with the maintainer's explicit consent.
