# Wording

Read this before writing a sentence. The digits in a sentence are copied from the tool result.

## Banned

Do not use these words or phrases:

- clone
- copy what works
- viral score
- safe
- guaranteed
- secret
- formula
- what works
- makes

"makes" here means do not say a feature makes a video perform. Do not predict views or revenue.

## Allowed

- Correlation, not cause.
- Repeat "seen in N of M" only by copying N and M from number fields.
- For a trait in `topVsRest.traits` with `reported` true, copy `top[0]`, `top[1]`, `rest[0]` and `rest[1]` into "N of M top videos vs K of L others", then write `more common among top videos (provisional)`.
- When that trait's `judgment` field is true, add the word judgment.
- A ratio, a usual level, an inflection and a top-vs-rest line each carry `Unbox estimate · not YouTube data`.
- An outperformer label is `outperformer (provisional)`, next to the ratio copied from the tool.
- Copy `cadence` number fields and date fields. Write `Counts of public upload dates. Correlation, not cause.` Cadence carries no `Unbox estimate · not YouTube data` label and no provisional mark.
- Copy each `cadence.weekdays` entry as its `seen` and `of`. Day 0 is Sunday.
- When `measured` is false, write the tool's `notMeasured` text and no count. When nothing stands out, say so in the tool's own words.
- When no trait has `reported` true, say that no trait is clearly more common among top videos, and copy `tried`.
- Say group, never cluster. Copy `topics.groups[].medianViews`, `medianRatio`, `withRatio` and `outperformers` when those fields are present. A median ratio carries `Unbox estimate · not YouTube data`. An outperformer count on a group is provisional while `topics.provisional` is true.
- A repeated title frame is the `pattern` string. Copy `titleForms.traits[].seen` and `titleForms.titles` when you state a count. Do not count `frames[].titles`.
- Copy `inflection.before`, `inflection.after`, `inflection.rise` and `inflection.position` when those fields are present. That line carries `(provisional)` and `Unbox estimate · not YouTube data`. When `inflection.found` is false, write `reason` or `notMeasured` and do not state a position.
- The sentences for a title frame or a thumbnail family as something to change are in the Markdown from `unbox-channel channel` without `--json`. Repeat those sentences, including `if your channel copies this, it will look like` when that sentence is already there. Do not say the reference channel breaks a rule. `teardown_channel` returns JSON and does not include those sentences. From JSON, name the `pattern` or the family id, and do not decide that it is something to change.
- Recurrence levels (high, medium, low) are not in this result. Do not assign one. When a later result includes a level, print it next to its seen-in count and mark it (provisional).
- `unbox-channel share` draws the card. The card shows no views, ratios or outperformer labels, and it hides the reference channel's name unless `--show-name` was passed. Do not type those figures onto a card.
