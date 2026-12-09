# Spec: next video ideas

- Issue: #38
- PRD: [R7](../../docs/PRD.md); section 14 item 17; section 8 (which evidence an idea rests on, and the check that it matches no change line, are measured; the sentence is judgment); section 9 (the minimum, and the line below it); principles 1, 2, 3, 4, 5 and 6; the non-goal that next video ideas are a direction and never a finished title or script. R7 also names a comment theme (R10) and, with `--mine`, what in the user's channel already differs (R9). Those two inputs are not measured here. See Not this spec.
- Already on main, and not redefined here: topic groups ([2026-12-07-topic-groups.md](2026-12-07-topic-groups.md)), title traits and frames ([2026-12-07-title-forms.md](2026-12-07-title-forms.md)), top videos vs the rest ([2026-12-07-top-vs-rest-and-length.md](2026-12-07-top-vs-rest-and-length.md)), the usual level and the outperformer label, keep / change / what not to copy ([2026-12-08-breakdown-keep-change.md](2026-12-08-breakdown-keep-change.md)), and visual keep and change lines. A topic group needs at least 3 videos (`TOPICS.minVideos`). A median ratio is shown only when at least 3 videos in the group have a ratio (`TOPICS.minRatios`). A trait is "more common among top videos (provisional)" only when the existing comparison reports it. A keep line exists only at recurrence low or above, and the level stays provisional until calibration (#17).
- Not this spec: viewer comment themes (#39, R10), `--mine` (#35, R9), the HTML report and the chat summary (R8, #41), a change to `skills/channel-breakdown/`, `break_down_channel`, reading comments, reading a second channel, and any edit to `README.md` or `docs/readme/README.vi.md`.
- Status: waiting for the maintainer. The items under Decisions are proposals. Each one needs the maintainer's decision. Approved only by a comment "duyệt spec" on the pull request that adds this file. No code until then.

## What is measured

Up to 3 directions for the user's next video. Each direction is one idea. An idea is a topic, a title angle, or a hook type, and every idea carries the change lines and the "What not to copy" items it must avoid. When none of those three kinds has evidence that passes the checks, one fallback idea may rest on a keep line. That fallback is decision 2.

Code picks the evidence and runs the checks. The agent writes only the sentence. The sentence is judgment. It never changes a count (principles 1 and 2). This function does not call a model, does not read the network, and does not take data from a paid service.

The part is built only from lines the report already measured:

- a topic group (R1) that the channel teardown's top-vs-rest comparison already reports as more common among top videos
- a title trait from that same comparison, described as a trait, never as a title to fill in
- a hook: an opening technique seen in the breakdown, which is a keep line the caller marked, with that line's "seen in N of M" and recurrence level
- the breakdown's change lines and what-not-to-copy lines, printed with every idea as what the idea must avoid

A topic is a group measured over several videos. It is never the subject of one reference video. A high median ratio does not make a group an idea. The topic spec already says the "more common" label is the only way a group is called more common among top videos.

Section 8 says a suggested direction must point to a keep line. R7 says each idea points to at least one keep line or one top-vs-rest result, and section 9 allows the part to appear from a topic or a title trait alone. This spec follows R7 and section 9. A top-vs-rest result is enough for that idea. A keep line is enough on its own only at recurrence medium or high. The idea lists the keep line as well when it is the same pattern and the breakdown already shows it. It does not invent a keep line.

## Public data, already saved

A pure function of the channel teardown and the breakdown result, plus the caller's optional sentences and the names of the keep flags the caller marked as hooks. No network, no clock, no model, no cache, no comment, no second channel.

The teardown is the one `teardownChannel(snapshot)` already returns for that snapshot, with no thumbnail labels passed in and no caller `now`. The reference time stays the snapshot's `fetchedAt`, which is the rule `teardownChannel` already uses. The function reads `topVsRest.traits` where `reported` is true. It does not call `topVsRest` again. A second call with a shorter trait list would change Holm's correction, and the idea would no longer be a line the report measured.

Topic groups, medians and ratios come from that teardown. Title traits come from that same `topVsRest` result. Which list is the title-trait source is decision 1. The breakdown file's `titleTraitsMoreCommon` is a title-only comparison stored for the title check (R5). It is not the default source under the recommendation.

Keep, change and what-not-to-copy lines come from the breakdown result, including visual lines the command already merged. Hook marks come from the caller. How a keep line becomes a hook is decision 3.

The breakdown command has the snapshot in memory. It calls the existing teardown, then this function, after keep, change and what not to copy are already built. It does not fetch. Saved JSON stores the ideas that this run computed: counts, video ids, public titles, and the line ids the idea rests on. No transcript, no quote text, no image. `diff` is not changed. It reads `channelId`, `longFormTitles` and the stored title traits, and it ignores this field.

## The pure function

`buildNextVideoIdeas(teardown, breakdown, input)`.

`input.hookFlags` is the set of keep-flag names the caller marked. A name matches the breakdown keep line `keep:<name>`. `input.sentences` is an optional map from an idea id to one string. Absent keys mean no sentence.

The same teardown, breakdown, hook names and sentences give the same JSON.

## Minimum

Section 9. The part has an idea when at least one of these passed the checks:

- one topic group reported more common among top videos
- one title trait reported more common among top videos
- one keep line at recurrence medium or high

Below that, the part says "No idea with enough evidence" and points to what would add evidence (more channels, `--more 10`). It does not say "Not measured" in place of that phrase. When top vs rest was not measured, the comparison's existing not-measured sentence is included, so the reason is still there (principle 5). The exact sentences are decision 7.

A low keep line does not meet the minimum. A group that is not reported does not meet it. A title trait that is not reported does not meet it. One video with a high ratio does not meet it.

`--more 10` adds videos to this breakdown. It can add keep lines. It does not rebuild topic groups: those already come from the channel history on the snapshot. More channels means another channel's own breakdown. The hint names both, as R7 says. It does not promise that either one will produce a passing topic.

## Candidates

A candidate is withheld when it fails the match checks. The checks are decision 4. Under the recommendation, the survivors are ranked as follows. The rank is decision 2.

**Topic.** A teardown topic group whose trait id `topic:<group id>` is `reported`. The group has at least 3 videos, which is the topic rule already on main. Evidence videos are that trait's evidence ids (top videos in the group, the order top vs rest already uses). `pointsTo` is that trait only.

**Title angle.** A reported trait whose id is one of `words-short`, `words-long`, `number`, `question`, `you`, `caps-word`, `brackets`, `colon-or-dash`. A `frame:` trait is not a title angle. A frame is a masked pattern, and R7 says the angle is never a title to fill in. Length traits and thumbnail traits are not title angles. They stay on the channel teardown. When the trait id is `you` and the breakdown already shows keep line `title-you`, `pointsTo` lists that keep line as well as the trait. The idea qualifies because the trait is reported. A low recurrence on `title-you` does not remove it and does not, by itself, create an idea.

**Hook.** A keep line `keep:<name>` whose name is in `input.hookFlags`, at recurrence medium or high, that passes the checks. The technique is the caller's flag. Code does not read a transcript to name it, and it does not turn the flag name into a sentence.

**Fallback keep line.** Used only when the three kinds above produced no survivor. One keep line at recurrence medium or high that passes the checks. This includes `title-you` and a visual keep line. It excludes a line that decision 4 matches to a change line. A framing keep line has a change line with the same label whenever the breakdown shows it, so it does not survive. Kind is `keep`. Decision 2 chooses whether this fallback exists.

## How many, and which

At most 3 ideas. Under decision 2's recommendation the order is:

1. The strongest surviving topic, the strongest surviving title trait, and the strongest surviving hook.
2. If that is fewer than 3: the remaining topics, then the remaining title traits, then the remaining hooks.
3. If that list is empty: the one fallback keep line, when decision 2 includes it.

Strength, for a topic or a title trait: `differencePoints` descending, then `p` ascending, then the trait id with `localeCompare`. Strength, for a hook or a fallback keep line: recurrence high before medium, then the unrounded `seen / of` descending, then the line id with `localeCompare`. The comparison does not round to a percent before it ranks.

Idea ids, stable:

| Kind | Id |
| --- | --- |
| Topic | `topic:<group id>` |
| Title angle | `title:<trait id>` |
| Hook | `hook:<keep line id>` |
| Fallback | `keep:<keep line id>` |

A sentence is looked up by that id.

## Stand apart

Printed with every idea. The list is every change line and every what-not-to-copy line on the breakdown, in the breakdown's order, by id and by the text that line already has. The idea does not rewrite those lines.

An empty change list uses the breakdown's own `No change line.` An empty signature list uses `No signature element found.` when the breakdown printed that sentence. The not-measured rows (a trend across channels, series names, channel name and handle, signature labels that were not supplied) stay in the breakdown. They are not items to avoid, and this section does not repeat them.

This command does not take `--mine`. It does not print a difference for the user's channel, and it does not invent one. That column is #35.

The same stand-apart list is on every idea. "Matches no change line" means the idea's own pattern is not one of those lines. It does not mean the idea is dropped because the breakdown has a change line about something else.

## The sentence

The agent writes one sentence. It is a direction. It has no title, no script and no opening line. Code never writes it.

When `input.sentences` has no accepted string for that idea, the evidence is still printed, and the direction line is:

`Direction: an agent writes this sentence. This command does not.`

When a string is accepted, the line is `Direction (judgment): <the string>.` The idea's `kind` stays `topic`, `title`, `hook` or `keep`. The sentence does not change `seen`, `of`, a ratio, or a rank.

The `breakdown` command does not grow a flag for the sentence in this issue. Tests pass sentences into the function. The command passes none, so the saved file has no sentence. Decision 6 is this placement.

A sentence is not accepted, and the evidence still prints, when any of these hold. This is part of decision 4's recommendation:

- after trim, it equals a long-form public title on this channel, compared case-insensitively
- it contains a long-form public title of 3 or more words as a case-insensitive substring. A title of one or two words is not a substring match, because those words are often a topic keyword. A sentence that is only that short title still fails the equality check
- it contains `[…]`, `[number]`, `[name]`, `[-ing word]`, or `___`
- it contains a line break
- it contains `this will get views` or `viral score`, case-insensitive

Code does not scan the sentence for other ordinary words. The fixed evidence lines are the lines the wording tests lock. This function does not receive transcript text, so it cannot compare the sentence with a hook line. It attaches no quote. `quotes` is absent.

## Output

JSON. The illustration uses the recommendations. Where a decision goes another way, the illustration is wrong on that point and the test follows the decision.

```
{
  ideas: [Idea],
  empty?: string
}
```

`empty` is set only when `ideas` is empty. It is the whole empty-state text, decision 7. When `ideas` has a row, `empty` is absent.

```
Idea = {
  id: string,
  kind: "topic" | "title" | "hook" | "keep",
  evidenceKind: "measured" | "judgment" | "measured+judgment",
  pointsTo: ({ type: "top-vs-rest", traitId: string } | { type: "keep", lineId: string })[],
  lines: string[],
  evidence: [{ videoId: string, title: string }],
  standApart: { change: string[], notToCopy: string[] },
  sentence?: string
}
```

`pointsTo` has at least one entry. `evidenceKind` is `measured` for a topic and for a title angle. For a hook or a fallback, `judgment` and `measured+judgment` come from the keep line's own kind, as does `measured` when that line's kind is measured. A title angle that also points at `title-you` stays `measured`, because that keep line is measured. `standApart.change` and `standApart.notToCopy` are line ids. `lines` are the evidence sentences below, in that order. `sentence` is present only when a supplied sentence was accepted. The Markdown prints `Kind: <evidenceKind>.` on each idea.

`lines` for a topic, when the group has a median ratio:

1. `Group '<keywords>': <videos> videos, median <ratio>× the usual level. Unbox estimate · not YouTube data.`
2. `Videos on <keywords> sit above this channel's usual level more often (<a> of <b>). Unbox estimate · not YouTube data.`
3. `Group '<keywords>': <top> of <topOf> top videos vs <rest> of <restOf> others · more common among top videos (provisional).`

`<keywords>` is the group's keywords joined with ` · `, the topic spec's form. `<ratio>` is the group's median, formatted the way topic groups already format a ratio. `<b>` is the group's videos that have a ratio. `<a>` is how many of those have a ratio strictly greater than 1. Strictly greater, because the word is "above". Decision 5 is whether line 2 is printed. Line 3 is the comparison's existing counts. It is not a prediction.

When `withRatio` is not the group size, line 1 names the ratio count: `Group '<keywords>': <videos> videos, median <ratio>× the usual level (<withRatio> with a ratio). Unbox estimate · not YouTube data.` Line 1 is omitted when the group has no median, which is the topic spec's rule (fewer than 3 ratios). Under the recommendation, a reported topic group has at least 3 top videos in it, so it has a median. The omit stays so a hand-built teardown cannot print a median of one.

`lines` for a title angle is the comparison's existing line for that trait, the sentence `topVsRestLines` already prints, without the leading hyphen:

`Title contains a number: 4 of 5 top videos vs 6 of 22 others · more common among top videos (provisional).`

The label is the trait's stored label (`Title contains a number`, `Title addresses the viewer ("you")`, and the other labels `titleTraits` already builds). The implementation does not write a fresh description such as "a hands-on job". That description is the agent's sentence, when the agent writes one. The evidence line is the trait the code measured.

`lines` for a hook, and for a fallback keep line: the keep line's existing `text`, unchanged. That text already has `seen in N of M` and `recurrence medium (provisional)` or `recurrence high (provisional)`. It does not gain "Unbox estimate · not YouTube data". A keep line is a count, not a usual-level figure (principle 4, and the breakdown spec).

Evidence titles are the public titles already on the teardown or on the breakdown line. They identify a video. A missing title is left out. Descriptions are not quoted.

## Where it is printed

On `breakdown`, after What not to copy. The heading is `## Next video ideas`. One fixed line under it:

`Up to 3 directions from lines already measured. A direction is not a title or a script.`

Then each idea, in rank order, with its `lines`, its evidence titles and ids, the direction line, and the stand-apart lines. `--json` includes `nextVideoIdeas` on the breakdown object. The saved breakdown file includes the same object. The selection list and the three parts are unchanged.

The HTML report order is Summary, then next video ideas, then Keep. That order is R8. This command has no summary screen. Decision 6 recommends ending this command with the ideas, and leaving the HTML report and the chat summary untouched.

`explain` gains an entry `next-video-ideas` in the implementation. It says the function reads reported traits and keep lines, the minimum is section 9, recurrence medium is `BREAKDOWN_LINES.recurrenceMedium`, the provisional marks stay until calibration, and the function does not call a model. It does not add a new threshold to `src/config.ts`. The implementation merges `main` first. `src/explain.ts` is a file where two branches collide.

## Illustration

Fictional. Reference titles are `Fictional tape 1` through `Fictional tape 12`. None of those titles is a topic keyword.

**One topic.** Group id `topic-kettle-whistle`, keywords `kettle` and `whistle`, 4 videos, all 4 with a ratio, median 2.1, and 3 of the 4 ratios strictly greater than 1. The trait `topic:topic-kettle-whistle` is reported: 3 of 4 top videos vs 1 of 12 others. No title trait is reported. No hook flag. The one idea id is `topic:topic-kettle-whistle`. Its third line is `Group 'kettle · whistle': 3 of 4 top videos vs 1 of 12 others · more common among top videos (provisional).` The sit-above line, under decision 5's recommendation, is `Videos on kettle · whistle sit above this channel's usual level more often (3 of 4). Unbox estimate · not YouTube data.` That parenthetical counts the group's ratios. The top-vs-rest line in this fixture is also 3 of 4, so the digits coincide. They are different counts. Misleading result 7 splits them. Direction is the agent line. No sentence is stored.

**Three kinds.** The same topic. Title trait `number`, reported, 4 of 5 top videos vs 2 of 20 others. Keep flag name `questionEarly`, text `Main question early`, `hook: true`, true on 8 of 10 readable videos, recurrence high. Three ideas, ids `topic:topic-kettle-whistle`, `title:number`, `hook:keep:questionEarly`. A change line `title-frame` and a signature line are on each idea's stand-apart list. Neither is the idea's pattern, so neither idea is dropped.

**A frame is not an angle.** Trait `frame:ing-a` is reported and its pattern is `[-ing word] a […]`, and that pattern is the title-frame change line. No topic and no hook. There is no title idea. The empty state is printed, unless a fallback keep line survives.

## Wording

Correlation, never cause. A topic and a title angle say "more common among top videos (provisional)" next to the counts. A usual-level figure carries "Unbox estimate · not YouTube data". A hook says "seen in N of M" and "recurrence high (provisional)" or "recurrence medium (provisional)".

The evidence lines do not say a video will get views. They do not use the banned words in CONTRIBUTING rule 3 (clone, copy what works, viral score, safe, guaranteed, secret, formula) and they do not say a feature makes a video perform. The word "copies" appears only inside a change line or a what-not-to-copy line that this section repeats. It is not added to a direction.

No ranking of channels. No finished title, no fill-in frame, no script, no opening line from a transcript.

## Files

Implementation, in a later pull request, not this one:

- `src/signals/next-video-ideas.ts` — `buildNextVideoIdeas`.
- `src/signals/breakdown.ts` — optional `hook?: true` on `BreakdownKeepFlag`. The count ignores it. A flag without it stays a keep line exactly as it is now. Decision 3.
- `src/breakdown-run.ts` — after the three parts, call `teardownChannel` on the same snapshot and append this section. `--json` and the saved file include `nextVideoIdeas`. The command passes hook flag names through and passes no sentences.
- `src/explain.ts` — the entry `next-video-ideas`, after `main` is merged.
- Tests on fictional fixtures, including the cases below.

This pull request does not add those files. It does not change `src/`. It does not edit `README.md` or `docs/readme/README.vi.md`.

`skills/channel-breakdown/` is not edited. The case a later skill change has to handle: the skill may write the one direction sentence for an idea id this function returned, and it may not add an idea the function withheld, and it may not change a number. That change is not part of #38's implementation until the skill is allowed to call the breakdown. It does not call `break_down_channel` today.

## Misleading results it must not produce

Each one is a test on a fictional fixture. Where the expected value depends on a decision, the test asserts the maintainer's choice. Until that choice is made, that test is not written.

1. **Quiet.** No reported topic, no reported title trait, no keep line at medium or high. One video, `fict0000007`, title `Fictional tape 7`, ratio 4.2×. `ideas` is empty. `empty` starts with `No idea with enough evidence`. The title `Fictional tape 7` is not an idea. No recurrence word is printed for an absent idea.
2. **A group that is not "more common" stays quiet.** A group of 4 videos with median ratio 4.0× whose topic trait is tried and not reported produces no topic idea. The median is not a substitute for the comparison.
3. **A single video is not an idea.** A reported trait whose evidence list is one video id is withheld. A keep flag whose `text` is `Fictional tape 7`, marked as a hook, true on 8 of 10, recurrence high, is withheld. The pattern can remain a keep line on the breakdown. It is not an idea.
4. **A frame is not a title to fill in.** A reported `frame:` trait produces no title idea, including when that frame is also the title-frame change line. The change line still appears in stand apart when some other idea is shown.
5. **A change line is not reused as the idea.** A framing label that is both a visual keep line and a visual change line is not an idea. A topic whose keyword equals a signature string on a what-not-to-copy line, case-insensitively, is not an idea. A hook whose flag text equals a premise label on a change line is not an idea. A different topic, whose keywords do not equal that signature, is still an idea, and the signature line is on its stand-apart list.
6. **Below the keep floor.** The only keep line is 5 of 10, recurrence low. No reported topic or title trait. `ideas` is empty. A line at 7 of 10 is medium and can be the fallback under decision 2's recommendation. A line at 8 of 10 is high. The comparison uses the unrounded ratio. 13 of 20 is medium. 64 of 100 is low and is not a fallback.
7. **The sit-above count is the group's ratios.** Four videos in the group have a ratio, all four strictly above 1, and the trait is 3 of 5 top videos vs 1 of 12 others. Under decision 5's recommendation the parenthetical is `(4 of 4)`, not `(3 of 5)`. The top-vs-rest line still says 3 of 5 vs 1 of 12. The median line and the sit-above line carry `Unbox estimate · not YouTube data`. The top-vs-rest line carries `(provisional)` and does not carry that estimate label: it is a count of videos, and the provisional mark is the one the comparison already prints.
8. **The sentence cannot smuggle a title.** For the topic idea in the illustration, the supplied sentence `Remake "Fictional tape 7" with a new opening today.` is not stored. The evidence lines are unchanged. A sentence that is exactly `Fictional tape 7` is not stored. A sentence that contains `[-ing word]` or `___` is not stored. A sentence that contains a line break is not stored. A sentence that contains `this will get views` is not stored. A sentence that contains none of these is stored, and the counts are the same with or without it.
9. **No transcript and no picture.** The five tokens `blue kettle whistles at noon` are absent from the JSON and the Markdown. No quote field is filled. Evidence may carry video ids and public titles. A recording network caller is not called.
10. **Top vs rest not measured.** 2 top videos and 8 others. No medium or high keep line. `empty` contains `No idea with enough evidence` and the comparison's not-measured sentence, which names the counts and the floors 3 and 10.
11. **Wording.** Shown evidence lines do not predict views or revenue, do not contain `viral score`, and do not say a trait makes a video perform. A hook line does not carry `Unbox estimate · not YouTube data`. A topic median line does.
12. **Determinism.** The same teardown, breakdown, hook names and sentences give the same JSON, including idea ids and evidence order.
13. **Three slots do not drop a second measured topic when the other kinds are absent.** Two reported topic groups and no title trait and no hook produce two topic ideas, in the strength order above, under decision 2's recommendation. A third reported group fills the third slot. A fourth is not shown.
14. **The breakdown's other comparison is not the source.** A title trait that is listed on `titleTraitsMoreCommon` and is not `reported` on the teardown's comparison produces no title idea, under decision 1's recommendation. A trait that is `reported` on the teardown produces the idea even when the breakdown file's title-only list omitted it.

## Decisions

These are open. The docs state the requirement and leave the choice. Each recommendation is what the illustration uses. None of them is approved until the maintainer decides it. A "duyệt spec" that does not pick one of these leaves that item open, and the implementation waits on it.

R10 and `--mine` are not in this list. They are outside this spec, under the header.

1. **Which list supplies a title trait.** Needs the maintainer's decision. Both lists exist on main. They do not always agree, because Holm's correction depends on how many traits were tried.
   - Option A. The channel teardown's top-vs-rest comparison: length, title, topic and thumbnail traits tried together. An idea uses a trait only when that comparison has `reported: true`. The function does not recompute the test.
   - Option B. The breakdown file's `titleTraitsMoreCommon`: title traits only. Topic groups still come from the teardown, because that file does not store them.
   - Recommendation: A. R7 builds an idea from a line the report measured. The report's comparison is the teardown's. The title-only list is there for the title check.

2. **Which survivors fill the three slots, and whether a keep line that is not a hook can be an idea.** Needs the maintainer's decision. R7 lists topic, title angle and hook type, and says up to 3. Section 9 also allows the part to appear from one keep line at recurrence medium or high. The issue names the change line as something the direction avoids, not as a fourth idea.
   - Option A. First the strongest topic, the strongest title trait and the strongest hook. Then remaining topics, then remaining title traits, then remaining hooks, until 3. If none survived, one fallback idea from the strongest keep line at medium or high that passes the checks. Kind `keep`. A second keep line does not fill a second fallback slot.
   - Option B. At most one topic, one title trait and one hook. No fallback. A medium or high keep line that is not a hook never becomes an idea. The empty state is used when those three are absent, even if a visual keep line is at recurrence high.
   - Option C. One ranked list of every surviving topic, title trait, hook and medium-or-high keep line, strongest first, take 3, with no preference for one of each kind.
   - Recommendation: A. A channel that has all three kinds shows all three. Further measured lines can fill a slot that a kind left empty. Section 9's keep line still produces one idea when it is the only evidence, and it does not crowd out a topic.

3. **How a keep line is a hook type.** Needs the maintainer's decision. The opening technique is judgment (R4). The breakdown counts keep flags the caller supplies. It does not name a technique.
   - Option A. The caller marks a keep flag with `hook: true`. The ideas function receives those flag names. The keep line `keep:<name>` is a hook candidate only when the name is in that set, and only at recurrence medium or high. Code does not read the transcript. The breakdown line's text is unchanged. The Markdown of the keep section does not gain the word "hook".
   - Option B. Every keep flag is a hook type. There is no separate mark.
   - Option C. This issue has no hook idea. A hook waits until some later measurement names an opening technique. A medium or high keep line is only the fallback in decision 2, when that option includes a fallback.
   - Recommendation: A. The PRD's hook is an opening technique the breakdown already counted. The mark says which flag is that technique. Option B would turn a visual keep line into a hook. Option C drops a direction R7 lists.

4. **What "matches" means.** Needs the maintainer's decision. R7 says each idea matches no change line and no "What not to copy" item, and is withheld when it would match the subject or title of a single reference video. It does not say how equality is computed.
   - Option A. Structural, on the candidate, before the sentence is considered. A candidate is withheld when any of these hold.
     - Its evidence video ids, unique, are fewer than 2.
     - Its display text equals one long-form public title on this channel, case-insensitive after trim. For a topic the display text is the keywords joined with ` · `. For a keep line it is the caller's flag text, or the visual label.
     - It is a `frame:` trait. Frames are excluded before any other title trait is considered.
     - A pattern key equals a change line's key or a what-not-to-copy line's key, case-insensitive after trim. Topic keys are the joined keywords and each keyword. A keep line's key is the flag text or the visual label. A change line's key is the masked title-frame pattern, the framing label, the hue name, the caller label on a script skeleton or a premise, or the words `thumbnail family` for that row. A what-not-to-copy key is the signature string or the layout string. A catchphrase has no public string. This function does not receive the five tokens, and it never cites a what-not-to-copy line as `pointsTo`.
     - The supplied sentence is checked separately and does not remove the idea. It is omitted when it equals a title, contains a title of 3 or more words, contains a fill-in token (`[…]`, `[number]`, `[name]`, `[-ing word]`, `___`), contains a line break, or contains `this will get views` or `viral score`. A title of one or two words is not a substring match.
   - Option B. The same structural checks, and a failing sentence withholds the whole idea, evidence included.
   - Recommendation: A. The issue says code checks the evidence and the agent writes only the sentence. Dropping the counts because of the sentence would let the sentence change what was measured.

5. **How the sentence "Videos on X sit above this channel's usual level more often (3 of 4)" is filled.** Needs the maintainer's decision. R7 gives that sentence, and the topic bullet gives the other number as "4 videos, median 2.1× the usual level". The parenthetical is not defined. Filling it with the top-vs-rest fraction would describe the wrong set: the grammar is "videos on X", and the top-vs-rest line is already printed beside it.
   - Option A. Print it for a topic idea. `<b>` is the group's videos that have a ratio. `<a>` is how many of those have a ratio strictly greater than 1. The median line is printed too, with the Unbox estimate label on both. The top-vs-rest line is printed unchanged. The sentence is omitted when the group has fewer than 3 ratios, the same floor as a topic median.
   - Option B. Do not print that sentence. Print the median line and the top-vs-rest line only. Those are the numbers the report already shows. The quoted sentence stays the voice of the section: a count, never a prediction.
   - Recommendation: A. It uses the sentence R7 states, and the count is a count of ratios the usual-level part already computed. It is not a new permutation test and it is not a prediction. The test that the parenthetical is not the top-vs-rest fraction is misleading result 7.

6. **Where the section is printed, and how a sentence reaches the command.** Needs the maintainer's decision. R7 says the report ends the breakdown with the ideas. The R8 report order puts them after the summary and before Keep. This command has no summary.
   - Option A. On `breakdown`, after What not to copy. The saved JSON gains `nextVideoIdeas`. The HTML report, the chat summary, `README.md` and `docs/readme/README.vi.md` are not edited. The command takes no sentence flag. The function accepts sentences so the check is tested. The command passes none.
   - Option B. On `breakdown`, before Keep, so this command matches the R8 order. The rest of option A is the same.
   - Recommendation: A. "Ends the breakdown" is this command's order. R8 places the same JSON after the summary when that report is built.

7. **The empty-state text.** Needs the maintainer's decision. The required phrase is `No idea with enough evidence`. R7 also says the part points to more channels and `--more 10`.
   - Option A. When top vs rest was not measured, one paragraph of three sentences: `No idea with enough evidence.` then the comparison's not-measured sentence, with a period added when that sentence has none, then `More channels, or the same breakdown with --more 10, would add evidence.` When it was measured and nothing survived: `No idea with enough evidence. No topic or title trait is more common among top videos, and no keep line has recurrence medium or high. More channels, or the same breakdown with --more 10, would add evidence.`
   - Option B. The single sentence `No idea with enough evidence.` The hint waits for a later spec.
   - Recommendation: A. The phrase and the hint are both in R7, and the not-measured sentence keeps the reason next to the count.
