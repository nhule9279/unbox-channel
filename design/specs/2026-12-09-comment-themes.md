# Spec: viewer comment themes, top videos vs the rest

- Issue: #39
- PRD: [R10](../../docs/PRD.md); section 14 item 19; section 7 (the same test as top videos vs the rest, and the number tried is printed); section 9 (20 comments on each of at least 3 top videos and 5 others, otherwise "Not measured"); section 8 (shared-keyword groups and the counts are measured; the theme name is judgment); principles 1, 2, 3, 5, 6 and 8. Principle 8: public comments are cached for 3 days and stay out of the repository, fixtures and reports, apart from excerpts of at most 10 consecutive words and with no author names.
- Already on main, and not redefined here: top videos vs the rest ([2026-12-07-top-vs-rest-and-length.md](2026-12-07-top-vs-rest-and-length.md)), the usual level and the outperformer label, topic keyword cleaning (`STOPWORDS`, `GENERIC_WORDS`, `words()`), and the comment reader in `src/ingest/watch.ts` and `src/ingest/enrich.ts`.
- Not this spec: thumbnail patterns (R11), next video ideas (R7), `--mine` (R9), making `breakdown` the default (issue #32), a new MCP tool, a change to `skills/`, and any edit to `README.md`, `ROADMAP.md`, `docs/PRD.md` or `docs/readme/README.vi.md`.
- Status: waiting for the maintainer. The numbered decisions are proposals. The body below uses the recommended option of each one. Approved only when the maintainer says so in the project chat. A comment on the pull request does not approve this spec. No code until then.

## What is measured

Public comments, grouped by shared keywords. For each theme, code counts how many kept comments contain the keyword, how many videos those comments come from, and whether the theme is more common among top videos than among the rest.

The comparison is the section 7 test, through the comparison `src/signals/top-vs-rest.ts` already runs: at least 3 top videos have the theme, the difference in shares is at least 20 percentage points, and the theme passes the permutation test with Holm's correction, the fixed seed, and the shuffle count that spec already sets. The report prints how many themes were tried. The label is "more common among top videos (provisional)" until calibration. This part does not remove that mark.

Top videos and the rest are the groups that comparison already uses, on the channel's whole history. They are not the 10 breakdown videos. A video with no ratio is in neither group.

The counts are measured. The agent's name, when one is attached, is judgment. The name never changes a count (principles 1 and 2). The command does not write a name and does not call a model.

Comments are what some viewers wrote. The section says so. It is not a claim about the audience. It has no score, no view prediction and no revenue.

## Where it is printed

`unbox-channel channel` prints the section. The heading is `## Viewer comment themes`. It sits after `## Top videos vs the rest` and before `## Limits`.

One channel prints it in that channel's Markdown. With two or more channels, each channel's own teardown Markdown includes it, and the side-by-side summary table does not gain a row for it.

`channel` stays the command this section belongs to. `breakdown` is unchanged. This spec does not make `breakdown` the default. Issue #32 is the one that changes the default command.

`--json` for one channel includes `commentThemes` on the teardown object. With two or more channels, the side-by-side JSON does not gain a comment-themes pattern. Each channel teardown still has `commentThemes`, and each saved HTML file is still one channel.

The English Evidence block of the HTML report is the English Markdown, so the section is in that block, including its Not measured sentence. This issue adds no Vietnamese sentences, no new row on the HTML summary's Not measured list, and no new unlock code. The share card is unchanged. `teardown_channel` returns the same JSON as `channel --json`. It does not become a new tool. `explain` gains an entry `comment-themes` in the implementation pull request, after `top-vs-rest`.

Which command prints the section is decision 1.

## Public data, and where comment text stays

The reader already in `src/ingest/watch.ts` and `src/ingest/enrich.ts` is the only comment read:

- The first page of public comments, most relevant first, one request, at most 20 comments (`fetchComments`).
- Top-level comments only. A reply is skipped.
- The text is trimmed and kept to 500 characters (`parseComments`).
- Author names are not read. The stored value is `string[]`. There is no author field.
- Turned-off comments are `commentsOff` on the video. They are not cached.
- A kept list is cached on this machine for 3 days (`COMMENTS_CACHE_DAYS`), under `<cache dir>/comments/`. A video younger than 14 days is not served from that cache. Top videos and the rest are already older than 28 days, so that age gate does not drop them.
- A refusal stops the read. Nothing is retried. Comments kept before the refusal stay. The snapshot note already says so.

Comment text stays in that local cache, and on the in-memory snapshot for the run that read it. It does not enter the repository, `examples/`, or any fixture file. The teardown JSON, the breakdown file, the share card and the HTML report do not contain a `comments` array. The only comment words in a report are the excerpts below.

`examples/channels/` is not given comments. On those files the section is Not measured. Tests build fictional comments in memory. They do not write a fixture file of comments.

A live `channel <handle>` still fetches the channel the way it does today, with comments left off on that fetch and with preview frames left off. The groups are known only after that snapshot exists. The comment read is a second step, for every measured video already on that snapshot, top videos by ratio descending, then the rest by ratio descending. It uses this same reader. `channel --from` skips that step. It uses `comments` already on the snapshot, and a missing list means that video was not read.

The read is bounded by those measured videos. It uses the existing paced fetcher (`paced` in `src/ingest/pages.ts`, one request at a time, at least 500 ms apart) and the 3-day comment cache. A list still inside that cache skips the comment request. The watch page is still read, which is how the reader learns that comments are turned off. A refusal stops the read. Nothing is retried. The read does not stop when the minimum is met: videos left unread would drop out of the shares, and the shares would then depend on read order. On a live run the cost can be one watch page plus one comment request per measured video. A channel with several hundred measured videos means several hundred extra requests. There is no separate video cap. The PRD does not set one.

The read stays polite: public pages, no login, no faked token, no proxy, and a refusal stops it.

Which videos are read is decision 2.

## Minimum

Section 9. The part is measured when at least 3 top videos and 5 others each have a `comments` array of length 20 or more.

A video with a shorter array, a missing array, or `commentsOff` does not count toward those two numbers. Once the part is measured, a shorter array still answers each theme (the keyword is there, or it is not). A missing array and `commentsOff` are unknown, and that video is left out of the theme's shares, the same way an unknown answer is left out of top vs rest.

This part does not also require the section 7 row of 10 others. A channel that meets the comment minimum and has fewer than 10 others is still measured here. The main top-vs-rest section is a separate call. Adding themes does not change how many traits that section tried, and does not change its Holm correction.

Below the minimum, the themes are not computed and no excerpt is printed:

`Not measured: 2 top videos and 4 others have 20 comments, 3 and 5 needed.`

The two counts are the videos that have 20 kept comments. When the usual level is not measured, there are no top videos to compare, and the line is:

`Not measured: views relative to the usual level are not measured, so top videos are not known.`

The first line of the section is printed in both cases. It is the line under Output.

## How a theme is grouped

Code groups comments. The grouping is decision 3. Under the recommendation:

A keyword is a token from `words()` on the lowercased comment, minus `STOPWORDS`, minus `GENERIC_WORDS`, minus a token that is only digits, minus a token shorter than 3 letters. Those are the lists topic groups already use. This part does not add a comment word list, and it does not read the title or the description.

A keyword is a theme when it occurs in at least 2 kept comments and those comments come from at least 2 videos in the top and rest groups whose comments were read. A keyword on one video is not a theme and is not tried. A keyword on at most 40% of those videos (`TOPICS.maxShare`, the same `<=` test topic groups use) can be a theme. A larger share is not a theme and is not tried. A comment counts toward every theme whose keyword it contains. Themes are not merged.

The theme id is `comment:<keyword>`. Order is the comment count descending, then the keyword with `localeCompare`.

A theme whose answer is the same on every video with a known answer is not tried, which is the comparison's existing rule.

## The comparison

After the minimum passes, each theme is a trait. `has` is true when one kept comment on that video contains the keyword, false when the video has a `comments` array and none contain it, and unknown when the array is missing or comments are turned off.

The trait is reported when all three of the section 7 tests hold, including Holm across the themes tried in this part only. The shuffle seed is `TOP_VS_REST.seed`. The same snapshot, the same comments and the same names give the same JSON.

Only the "more common among top videos" direction is reported.

The call uses the existing comparison with `minRest` set to 5 for this call only, so the function's own gate matches section 9. `minTopWithTrait`, the 20 point difference, the shuffle formula and the correction stay as they are. No new threshold is added to `TOP_VS_REST`.

## The name

The agent names the theme. The command does not. How the name is attached is decision 4. Under the recommendation, `channel` takes `--comment-theme-names <file.json>`, a map from keyword to one string. `teardown_channel` accepts the same optional map. With no file and no map, no name is printed.

A name is printed only when, after trim, it has no line break, `words(name).length` is from 1 to 10, and no run of 4 or more consecutive `words()` tokens in the name equals, in order and ignoring case, 4 or more consecutive `words()` tokens of any kept comment. A name that fails any of these is left off. The keyword and the counts are still printed. The name does not change a count, a share, or which theme is reported.

The keyword stays in the line. The name does not replace it. With a name, the name is marked `(judgment)`.

## Excerpts

Up to 2 excerpts per reported theme. Each excerpt is at most 10 consecutive words, from one kept comment that contains the keyword, with the public title and the video id of the video it comes from. No author name.

How the 10 words are chosen is decision 5. Under the recommendation, words are `words()` tokens of the stored comment, in order, original casing. The excerpt starts at the first token whose lowercase form is the keyword, and takes that token and the tokens after it, stopping at 10 tokens. It does not take tokens before the keyword. The printed text is those tokens joined by single spaces.

Two excerpts prefer two video ids when two videos have the keyword. The order is top videos before the rest, then the comment's place in the stored list (most relevant first), then the video id with `localeCompare`. One comment is used at most once for that theme. A theme with one matching comment has one excerpt. A theme that is not reported has no excerpt.

An excerpt is evidence of the keyword. It is not a line to reuse.

JSON stores those same excerpts and nothing else from the comment. A report, Markdown or JSON, does not contain 11 consecutive `words()` tokens of any kept comment, and does not contain an author name. The test that locks this is below.

## Output

The first line is always:

`Comments are what some viewers wrote, not the audience. Correlation, not cause.`

Then either the Not measured sentence, or the themes.

A reported theme, with no name:

`- kettle: 14 comments on 4 videos. 3 of 3 top videos vs 1 of 6 others · more common among top videos (provisional).`

With a name that was accepted:

`- kettle — "shares the same fault at home" (judgment): 14 comments on 4 videos. 3 of 3 top videos vs 1 of 6 others · more common among top videos (provisional).`

The keyword, the comment count, the video count and the comparison are measured. The name is judgment. The comment count is kept comments in the top and rest groups that contain the keyword. The video count is videos in those groups with at least one such comment.

Under each reported theme, the excerpts:

`  Excerpt: "the kettle still leaks after" — Fictional tape 1 (fict0000001)`

Then the tried line, always, when the part is measured:

`12 themes tried, 1 more common among top videos (significance corrected for 12 tries, 1,000 shuffles).`

When none is reported:

`No theme is clearly more common among top videos (12 tried).`

That line is printed, never hidden (principle 6). The tried count is the themes that entered the comparison.

Comment counts do not carry "Unbox estimate · not YouTube data". They are counts of public comments. The provisional mark sits on the comparison label, because that label is not calibrated yet.

JSON:

```
commentThemes: {
  measured: boolean,
  notMeasured?: string,
  topWithComments: number,
  restWithComments: number,
  tried: number,
  shuffles: number,
  themes: [{
    id: string,
    keyword: string,
    name?: string,
    comments: number,
    videos: number,
    top: [number, number],
    rest: [number, number],
    differencePoints: number,
    p: number,
    reported: boolean,
    excerpts: [{ videoId: string, title: string, text: string }]
  }]
}
```

`notMeasured` is set only when `measured` is false. `themes` is empty then, and `tried` is 0. `name` is set only when a supplied name was accepted. `excerpts` is empty unless `reported` is true, and then it has at most 2 entries. `text` is at most 10 words. All tried themes are stored, with `reported` false when the test did not pass, so calibration can see them. The `comments` arrays on the snapshot are not copied onto this object.

## Wording

Correlation, never cause. "N of M top videos vs K of L others". "more common among top videos (provisional)". "N themes tried".

The section does not say a theme makes a video do well. It does not use the banned words in CONTRIBUTING rule 3 (clone, copy what works, viral score, safe, guaranteed, secret, formula). It does not score the channel and it does not say what the audience is. The one sentence about the audience is the sentence under Output: comments are what some viewers wrote, not the audience.

## Configuration

The comparison thresholds stay in `TOP_VS_REST`. The keyword share stays `TOPICS.maxShare`. The reader limits stay where they are (20 comments, 500 characters, 3 days).

The implementation adds this, and `explain comment-themes` prints it:

```ts
export const COMMENT_THEMES = { minComments: 20, minTop: 3, minRest: 5, minSharedComments: 2, minVideos: 2, maxExcerptWords: 10, maxExcerpts: 2 } as const;
```

`minComments`, `minTop` and `minRest` are the section 9 row. `minSharedComments`, `minVideos` and the 40% share are decision 3. `maxExcerptWords` and `maxExcerpts` are the issue's cap.

## Files

Implementation, in a later pull request, not this one:

- `src/signals/comment-themes.ts` — the grouping, the comparison, the excerpts, the Markdown lines. Pure: snapshot, usual level and optional names in. No network and no model.
- `src/teardown.ts` — the section, and `commentThemes` on the teardown.
- `src/channel-run.ts` — on a live run, read comments for the videos decision 2 names, through the existing reader. `--from` does not fetch. Read the names file when the flag is set.
- `src/cli.ts` — the flag on `channel`. `breakdown` does not take it.
- `src/mcp.ts` — the optional names map on `teardown_channel`. No new tool.
- `src/config.ts`, `src/explain.ts` — the entry `comment-themes`. `src/explain.ts` is a file where two branches collide; the implementation merges `main` first.
- Tests on fictional comments built in the test, including the cases below.

This pull request does not add those files.

## Misleading results it must not produce

Each one is a test on a fictional fixture the test builds in memory. No comment text is written to a fixture file. Where the expected value depends on a decision, the test asserts the maintainer's choice. Until that choice is made, that test is not written.

1. **Below the minimum.** 2 top videos and 5 others have 20 comments. `measured` is false. The sentence names 2 and 5 and the floors 3 and 5. `themes` is empty. No excerpt is printed. A video with 19 comments does not add to the 2 or the 5. `commentsOff` does not add.
2. **Quiet.** The minimum is met and every shared keyword is about as common in both groups. No theme is reported. The line starts `No theme is clearly more common among top videos` and includes the tried count. The disclaimer is present. There is no score.
3. **One theme, more common.** The keyword `kettle` is on all 3 top videos and on 1 of 6 others, with 20 comments on each of those videos. The theme is reported, with `(provisional)`, the comment count and the video count. At most 2 excerpts, each at most 10 words, each with its video id and public title.
4. **The cap.** A kept comment has 15 words. Markdown and JSON do not contain 11 consecutive words of it. A raw comment entity whose author display name is `Fictional Author`, and whose body does not contain those two words, leaves that name out of `comments`, out of the Markdown and out of the JSON.
5. **The command writes no name.** With no names file, the keyword is printed and `name` is absent. A supplied name of 11 words is not printed. A supplied name whose `words()` tokens contain 4 or more consecutive tokens of a kept comment, ignoring case, is not printed, and the comment count stays. A name of 3 words that shares no such run is printed and marked judgment, and the comment count is the same with or without it.
6. **Separate from the main comparison.** The main top-vs-rest `tried` count on the same snapshot is the same whether this part runs or not.
7. **`--from` does not fetch.** A snapshot with no `comments` arrays does not call the page reader. The section is Not measured.
8. **Wording.** Shown lines do not predict views or revenue, do not contain `viral score`, and do not say the audience wants the theme. The disclaimer is the sentence in Output.
9. **Determinism.** The same snapshot, comments and names give the same theme ids, the same order, the same p-values and the same excerpts.
10. **`breakdown` stays as it is.** Its printed parts do not gain this heading. A run with no command still prints help and exits 2. `breakdown` is not the default.

## Decisions

These are open. The PRD states the requirement and leaves the choice. Each recommendation is what the body uses. None of them is approved until the maintainer decides it in the project chat. A pull-request comment that does not pick one of these leaves that item open, and the implementation waits on it.

1. **Which command prints the themes.** Needs the maintainer's decision. R10 does not name a command. On main, `channel` prints the whole-history top-vs-rest section. `breakdown` prints the 10 selected videos and is not the default. Issue #32 is what makes `breakdown` the default.
   - Option A. `unbox-channel channel` prints `## Viewer comment themes` after `## Top videos vs the rest` and before `## Limits`. One channel, and each channel's own Markdown when several are printed. The side-by-side summary table does not gain a row. `breakdown` is unchanged. `channel` stays the command for this section. `breakdown` is not made the default.
   - Option B. `unbox-channel breakdown` prints the section. `channel` does not. `breakdown` is still not the default, so the command people run today does not print themes.
   - Recommendation: A. Section 7 measures top videos against the rest on the whole history, and `channel` already prints that comparison. Putting the section on `breakdown` would hang it on the 10 selected videos, which section 7 keeps out of that comparison.

2. **Which videos' comments are read.** Needs the maintainer's decision. The reader exists. `channel` currently calls the fetch with `comments: false`. The reader's sample is the newest 20 videos and the 10 most viewed, which is not the top group and the rest.
   - Option A. After the snapshot is fetched, read the first page with that reader for every measured video already on the snapshot: top videos by ratio descending, then the rest by ratio descending. Videos with no ratio are not read. `--from` does not read the network. The read is bounded by those measured videos. It uses the existing paced fetcher (`paced` in `src/ingest/pages.ts`, one request at a time, at least 500 ms apart), the 3-day comment cache, and a stop at the first refusal. Nothing is retried. A list still inside the cache skips the comment request. The watch page is still read. The cap of 20, the 500 characters and the rule that author names are not read stay as they are. The read does not stop when the minimum is met. A video with fewer than 20 comments does not count toward the minimum. Once the minimum passes, that shorter array still answers the theme, and a missing array stays unknown. The cost is plain: on a live run this can be one watch page plus one comment request per measured video, and a channel with several hundred measured videos means several hundred extra requests. There is no separate video cap. The PRD does not set one.
   - Option B. Do not change the read. Use `video.comments` only when a snapshot already has them. A live `channel` run keeps `comments: false`.
   - Recommendation: A. The minimum asks for top videos and for others. The current sample is not those groups, and a live run currently stores no comments, so option B leaves the section Not measured on the command that prints it. The read does not stop once the minimum is met, because videos left unread would drop out of the shares, and the shares would then depend on read order. The bound the maintainer approves is the measured videos already on the snapshot, the 500 ms gap, the 3-day cache, and the stop at the first refusal.

3. **How a theme is grouped from shared keywords.** Needs the maintainer's decision. R10 says code groups comments by shared keywords. It does not say what a keyword is, or when a keyword is shared.
   - Option A. One keyword is one theme. Tokens are `words()` of the lowercased comment, minus `STOPWORDS`, minus `GENERIC_WORDS`, minus digit-only tokens, minus tokens shorter than 3 letters. Shared means at least 2 kept comments and at least 2 videos. A keyword on at most 40% of the videos whose comments were read can be a theme. A larger share is not a theme. A comment can sit in more than one theme. Themes are not merged.
   - Option B. The same tokens, then merge keywords the way topic groups merge titles (Jaccard at least 0.6). The measured label is the keywords joined with ` · `.
   - Recommendation: A. A theme the agent names is one shared keyword with a count. Merging would make the measured label a phrase the code assembled. The 2-comment and 2-video floors keep a word that appears once out of the tried count, so Holm is not tightened by themes that cannot pass.

4. **How the agent name is attached, without the command inventing a name.** Needs the maintainer's decision. Section 8 says the name is judgment. The PRD's examples are short phrases ("asks for a follow-up"). The command has no model call.
   - Option A. `--comment-theme-names <file.json>` maps a keyword to a name. `teardown_channel` takes the same optional map. With no file and no map, the keyword is printed and there is no name. A name longer than 10 words, a name with a line break, or a name that contains 4 or more consecutive `words()` tokens of any kept comment (in order, ignoring case), is left off. The counts stay. The name is marked `(judgment)` and does not replace the keyword.
   - Option B. No flag and no map on the command. The function accepts a map so a test can pass one. The command and `teardown_channel` pass none. The report shows keywords only.
   - Recommendation: A. This is how `--thumbnail-labels` already passes an agent's judgment. The command still writes no name. Option B would ship the section with no way to attach the name R10 asks the agent to give.

5. **How an excerpt is chosen, inside the cap.** Needs the maintainer's decision. The issue caps a theme at 2 excerpts of at most 10 consecutive words, with no author name. It does not say which 10 words, or which comment.
   - Option A. For a reported theme, at most 2 comments that contain the keyword. The excerpt starts at the keyword and takes the words after it, up to 10 words, original casing, joined by single spaces. It does not take words before the keyword. Two excerpts prefer two videos. Order: top videos, then the stored comment order, then the video id. Unreported themes have no excerpt. JSON stores the same excerpts and not the rest of the comment.
   - Option B. The first 10 words of the comment, whether or not those words contain the keyword. The same cap of 2, and the same order.
   - Recommendation: A. The excerpt is evidence of the shared keyword. The first 10 words can miss it. Both options stay inside 10 consecutive words, and neither one prints an author name.
