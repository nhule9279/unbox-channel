# Spec: video teardown

- Issue: [#12](https://github.com/udify-hq/unbox-channel/issues/12)
- PRD: [R4](../../docs/PRD.md) (hook in the first 30 seconds, structure, pace, each number next to the channel median when that comparison is available; visual style is named there and is out of scope below); [principle 8](../../docs/PRD.md) (the hook line and the opening line of a named section, with timestamp and video, inside the cap); principles 1, 2, 3, 5 and 9; section 8 (what is measured and what is judgment; transcript source order; the four statuses; the 7-day cache); section 9 (video teardown against the channel needs 5 videos of the same channel with analysis results; below that, only the video's own numbers). The R3 keep examples "before 0:35", "160–190 words per minute" and "77–84% of runtime" are wording examples. The approved breakdown spec does not encode them. Decision 8 says whether this spec encodes them.
- Already on main, and not redefined here: `selectQuotes` in `src/signals/quotes.ts` and `QUOTE_CAP` in `src/config.ts` (one sentence of at most 25 words, at most 5 quotes, quote words divided by transcript words at most 0.10, never two consecutive sections, never a full script). The cap is not a calibrated threshold. `words` and `sentences` in `src/text.ts`. `median` in `src/stats.ts`. Transcript segments and `startSeconds` (`src/types.ts`: null means the time was not read, and it is not guessed). The reader in `src/ingest/transcripts.ts` (source order, the 7-day cache, cleaning, the usable check of at least 20 words, `paced` requests, stop on `Refused`). `captionsToSegments` and `readTextFile` in `src/ingest/files.ts`. `resolveAdded` in `src/signals/breakdown-selection.ts` (an 11-character video id or a watch URL). `buildBreakdown` (`src/signals/breakdown.ts`): every line has `quotes` present and empty. No command attaches a quote. `explain breakdown` prints the cap and still prints `Quotes stay empty until #28`. The quote-cap spec file is `design/specs/2026-12-08-quote-cap.md` on branch `grok/28-quote-cap` at `5d6454b`, and it is not on main. This spec calls the function that is on main. It does not set a second cap. Issue #12 said this spec sets the cap. #28 set it. The PRD on main says the approved #28 spec set the numbers in principle 8.
- Not this spec: visual style and preview frames ([R6](../../docs/PRD.md), #29). This spec does not define picture changes, colour, brightness, on-screen text, footage type, framing, storyboards, or the label "estimated from preview frames". The output has no visual-style section. Changing `selectQuotes`, `QUOTE_CAP`, or the breakdown's empty `quotes` arrays. Filling those arrays. A quote on `breakdown`. `teardown_video` on the MCP server. A change to `skills/video-teardown/` or `skills/channel-breakdown/`. The HTML report, the share card, and the chat summary (R8). `--mine` (R9). Next video ideas (R7). The differentiation check (R5). Making `video` the default command. A version bump. README, ROADMAP.md, and docs/PRD.md.
- Status: waiting for the maintainer. The decisions below are open. The illustration uses the recommendations. None of them is approved until the maintainer picks it. A "duyệt spec" that does not pick one of these leaves that item open, and the implementation waits on it.

This pull request adds this file only. It does not add a command, and it does not attach a quote. Approving it does not close #12 or #28.

## What is measured

One video. Three layers from R4, in this order: hook, structure, pace. Then the comparison with the channel, when section 9 allows it.

| Layer | Computed by this function | Not computed |
| --- | --- | --- |
| Hook (first 30 seconds) | Word count, question count, "you/your" count, number count, and the second of the main question when decision 7's rule has a second | Opening technique. The caller may pass a string. The function does not choose moment, paradox, or promise |
| Structure | For each beat the caller named: position as a share of runtime and as a timestamp; length of body and of ending | The beat names. The caller supplies them. The names in the R4 table are opening, main question, body, turn, ending |
| Pace | Words per minute per named section, when the section has a measured length in seconds; questions per 1,000 words; "you/your" per 1,000 words | A judgment about pace |
| Against the channel | Each measured number next to the median of other videos of the same channel that already have analysis results, when there are at least 5 | A median below that floor. The video's own numbers are still printed |

Visual style is the next issue. It is not a fourth layer of this function.

The same input gives the same JSON. No network, no clock, no model, no cache, no browser, inside the function. A judgment never changes a count (principle 2).

## The pure function

`buildVideoTeardown(input)` in `src/signals/video-teardown.ts`.

`input`:

```
{
  videoId?: string,
  title?: string,
  channelId?: string,
  durationSeconds?: number,
  transcript: string,
  segments?: { startSeconds: number | null, text: string }[],
  beats?: [{
    name: "opening" | "main question" | "body" | "turn" | "ending",
    text: string,
    startWord: number,
    startSeconds: number | null
  }],
  openingTechnique?: string,
  priors?: [{ videoId: string, numbers: Record<string, number> }]
}
```

The beat `name` union is decision 13's recommendation. If that decision goes another way, `name` is any string the caller supplies.

`transcript` is the whole video's text. The 10% share in `selectQuotes` divides by it. A partial transcript is not this input.

`segments`, when present, are that transcript in order. The command sets `transcript` to the segment texts joined by one space, after the reader's cleaning. This function does not clean sound tags and does not apply the 20-word check. Decision 12 is what the command does with a short transcript before it calls the function.

`durationSeconds` is used only when it is a finite number greater than 0. Any other value is missing. `startSeconds` is a read time only when it is a finite number. Any other value is null. The function does not read the clock and does not fetch a duration.

`startWord` is a 0-based index into `words(transcript)`. A beat whose `text` is empty, whose `text` is not a substring of `transcript`, or whose `startWord` is not an integer in range, is dropped. A dropped beat is not a section, not a pace row, and not a quote candidate.

`priors` are numbers from earlier video teardowns. No transcript, no segments, no quote text. A prior whose `videoId` equals this input's `videoId` is ignored, so a re-run is not part of its own median.

`title` is copied through to identify the video. It is not a quote. `description` is not an input. `frames`, comments, and thumbnail fields are not read. A string that arrives only inside those fields cannot appear in the output.

The function calls `selectQuotes` as Quotes describes. It does not reimplement the cap. It does not edit `buildBreakdown`.

## Hook

The hook is the first 30 seconds. The 30 is `VIDEO_TEARDOWN.hookSeconds` in `src/config.ts`. It is the definition R4 states, not a calibrated threshold and not a provisional label. `explain` prints it. Changing it is a new spec, not a calibration run.

Decision 4 is which segment text falls inside those 30 seconds. Under the recommendation: a segment is inside when `startSeconds` is a finite number and is strictly below 30. The whole segment text is inside. A start of exactly 30 is outside. A null start is outside. The function does not split a segment, because a segment has no end time.

When no segment starts before 30, decision 5 is how the hook is placed from word count, and when it is not measured. Under that recommendation the included words are the tokens `words(transcript)` would return, at the indexes decision 5 names. `words` is how many of those tokens there are. `youYour` and `numbers` are counted on those tokens. A question is counted only from `sentences(transcript)`, so the `?` is still on the sentence: the sentence ends with `?`, and every word of that sentence is an included token. A sentence the cut splits does not count. `words()` drops punctuation, so the hook text is not a rejoined token list. The counts above do not need that list.

When the hook is taken from segments, the hook text is those segments joined by one space. The counts use decisions 1, 2 and 3 on that text:

- `words`: `words(hookText).length`
- `questions`: how many of `sentences(hookText)` end with `?`
- `youYour`: how many of those words are `you` or `your`
- `numbers`: how many of those words start with a digit

When the hook is placed by word count, the counts are the ones in the paragraph above, not a second pass over a string that has lost its `?`.

The second of the main question is decision 7. Under the recommendation it is the read `startSeconds` of the beat named `main question`, and only when that value is a finite number. It is not the first question the function finds. With no such beat, the output says `Not measured: the main question's second. No beat was named main question.` When that beat exists and its `startSeconds` is not a finite number, the output says `Not measured: the main question's second. The main question has no read time.` The hook's question count is still computed.

`openingTechnique`, when the caller set it, is printed under the hook with kind `judgment`. It does not change a count. The function does not fill it from the transcript. It is dropped when it contains a five-token window of `transcript`. The token rule is the breakdown's: split on whitespace, lowercase, strip characters that are not letters or digits from the ends of each token, drop a token that becomes empty, keep stopwords, keep order, do not stem. A window is five consecutive tokens. The dropped string is not written out. A label such as `moment` has fewer than five tokens and stays. With no string, the line is absent. There is no classifier and no closed list the function checks the string against.

## Structure

Beat names are judgment. The function does not invent one, rename one, or sort the list. Caller order is kept. Decision 13 is which names are accepted. Under the recommendation, only the five names in the input type are accepted, and a second beat with a name already used is dropped.

For a kept beat, the position is a share, a timestamp, or both, when they can be computed.

- Read time and duration. `startSeconds` is a finite number, and `durationSeconds` is a finite number greater than 0. `share` is `startSeconds / durationSeconds`, unrounded. The timestamp is that `startSeconds`. Neither carries `estimated from word count`.
- Read time and no duration. The timestamp is that `startSeconds`, with no estimate label. The share is not measured. A word-count share is not added beside a read time.
- No read time. Decision 5. Under the recommendation, `share` is `startWord / words(transcript).length` when the transcript has at least one word. The line says `estimated from word count`. When `durationSeconds` is a finite number greater than 0, the timestamp is that share times the duration, and it carries the same label. When duration is missing, the share is printed and the timestamp is omitted. The function does not assume a speaking rate.

Length is reported for `body` and for `ending` only, when that beat was kept. Where the beat ends is decision 14. Under the recommendation, the end is the next kept beat's start, or `durationSeconds` for the last kept beat.

- Both ends are read times, and the end is greater than the start. Length is `endSeconds - startSeconds`, in seconds. Otherwise the length in seconds is not measured.
- The position is estimated. Decision 5. Under the recommendation, when duration is known, length is the difference of the estimated seconds and carries `estimated from word count`. When duration is missing, length is `words(text).length`, the line says the unit is words, and it carries `estimated from word count`.

`Not measured: late turn. No share is defined.` is printed under decision 8's recommendation, including when a `turn` beat has a share. The share is still printed. The function does not add a boolean.

No beats kept: `Not measured: structure. No beat was named.`

## Pace

Decision 9 is which sections. Under the recommendation, one row per kept beat, in caller order. No kept beat: `Not measured: pace per section. No section was named.` The hook counts are not copied into pace and are not divided per 1,000 words.

Questions per 1,000 words and "you/your" per 1,000 words use the same definitions as the hook (decisions 1 and 2). The rate is `count / words(text).length * 1000` when the text has at least one word. The JSON stores the unrounded division. A text with no words has no rate: `Not measured: pace for <name>. The section has no words.` The PRD states no minimum length. A short section is still a rate, and the row includes the word count so the denominator is visible.

Words per minute are `words(text).length / ((endSeconds - startSeconds) / 60)` when the section's start and end are read times and the end is later than the start. The end is the end from decision 14. The JSON stores the unrounded division. An estimated end does not produce a words-per-minute figure. The row says `Not measured: words per minute for <name>. The section has no measured length in seconds.` The questions rate and the "you/your" rate can still be present. The function does not assume a speaking rate to fill the gap.

## Against the channel

Section 9. Below 5 other videos of the same channel with analysis results, the output has the video's own numbers and no median. Decision 10 is which videos count and where the results are stored. Under the recommendation the median uses `priors` only, not this video. Fewer than 5 priors that remain after ignoring this video's id: `Not measured: comparison with the channel. Fewer than 5 other videos of this channel have analysis results.` No channel id: `Not measured: comparison with the channel. No channel id.`

When at least 5 priors remain, each numeric field below gets a median if at least 5 of those priors have that field as a finite number. The median is `median` in `src/stats.ts`. The JSON stores it unrounded. A field that fewer than 5 priors have is printed without a median and without a second sentence.

The fields are: hook words, hook questions, hook you/your, hook numbers, the main question's second, each kept beat's share, body length in seconds, ending length in seconds, and each kept beat's words per minute, questions per 1,000 words, and "you/your" per 1,000 words. An estimated second is not mixed into a median of read seconds. A prior value is used only when it is the same kind of quantity (a read second with read seconds, an estimated share with estimated shares). The kind travels in the prior's field name, not in a second copy of the transcript.

The median is a median of counts. It does not carry "Unbox estimate · not YouTube data" and it does not carry "provisional". No recurrence level is printed. Recurrence is a property of a pattern across videos in the breakdown, not of one video.

## Quotes

`selectQuotes` is the only way a transcript sentence enters the output. This function builds one `QuoteInput` and calls it. The returned array is the teardown's `quotes`. A sentence `selectQuotes` drops is not copied back. Beat text, hook text, and `openingTechnique` are not stored on the output.

The call, under the recommendations in decisions 6 and 13:

1. `videoId` is the input's id. No id: do not call `selectQuotes`. The counts are still computed. The output says `Not measured: quotes. No video id.`
2. `transcript` is the input's transcript.
3. `sections` is the kept beats in caller order. `name` is the beat name. `text` is the beat's `text`. The hook is not a section.
4. `candidates`, in this order. The hook is first so that, when the same sentence and the same read time are also a section opener, `selectQuotes` keeps the hook role.
   - One hook candidate when the hook was taken from segments and the hook text has at least one word: `role` `"hook"`, `text` the hook segments joined by one space, no `section`. `startSeconds` is the first in-hook segment's finite start. When the hook was placed by word count, decision 6 applies. Under the recommendation that candidate is omitted. The estimated second is not passed, because `selectQuotes` would treat a number as a read time and would not add the estimate label.
   - Then one candidate per kept beat: `role` `"section-opener"`, `section` the beat name, `text` the beat's `text`. `startSeconds` is the beat's read time when that time is a finite number. When the time is missing or estimated, the candidate is still passed and `startSeconds` is null. Under decision 6's recommendation `selectQuotes` drops that null. The estimated second is not written into the field.
5. The function stores the array `selectQuotes` returns and nothing else. Markdown places a quote under the hook or the named beat by `role` and `section`. The quote text is not repeated on the beat object.
6. A dropped quote does not remove the counts or the position. The cap can keep the hook and drop a later opener. The opener's position remains.
7. The words are evidence. The function adds no sentence that offers them as a line to reuse. Markdown prints the quote, the video id, and `at <startSeconds>s` with the number `selectQuotes` returned. It does not format a clock and does not build a watch URL. A watch URL in the HTML report is R8.

`buildBreakdown` is not a caller. Its `quotes` arrays stay empty. The saved breakdown JSON gains no quote text. The later `video` command is the first command that may print a quote, and only a quote this call returned. This pull request does not add that command.

## The command

Later pull request, not this one. `unbox-channel video <id or watch URL>`. The id is `resolveAdded`. A handle or a channel URL is rejected with the error that function already returns. Exit 2.

`--transcript <path>` reads a `.srt`, a `.vtt`, or a `.txt` file. `.srt` and `.vtt` use `captionsToSegments`. `.txt` is the file text and has no segments. The file wins over a fetch. The command does not add a second caption parser. Decision 11 is pasted text with no path, and a run with no video id.

`--from <snapshot.json>` supplies the channel id, the title, the duration, and a transcript already on that video. The video must be in the snapshot. If it is not, exit 2 with an English error, and do not fetch the channel. A usable transcript already on that video is not fetched again. Duration on the snapshot is kept. A page read does not replace it. Duration from the watch page is used only when the snapshot has no duration and a fetch already loaded the page for the transcript.

`--beats <file.json>` is the beat array. It is the same kind of input as `--thumbnail-labels`: labels the caller already decided. The function does not read the file. A file that is not that JSON exits 2. No file: no beats.

`--confirm` follows principle 9. With it, and only when a fetch would run, print the video id and the four sources, in the reader's order: a file the user provides, this machine's cache from the last 7 days, a public caption track, the transcript panel in Chrome. Then exit 0. Do not read. The breakdown's source sentence also says "only after this list is printed". This command has no selection list, so it does not print that clause. A path the user already passed is not a fetch, and `--confirm` does not block it. Without `--confirm`, print the four sources and then read.

The read is the existing reader, for this one id. No new source, no new gap, no retry. A `Refused` stops the read. Stderr says `YouTube stopped answering (<message>). Nothing was retried.` The output says `Not measured: could not fetch.` The other statuses use the section 8 words: `no captions`, `unreadable`, `no narration`. After a status, stderr prints the unlock sentence already in `src/report/unlock.ts`: `Give a transcript file: unbox video <id> --transcript file.srt`. This spec does not edit that sentence.

`--json` prints the teardown JSON to stdout. Otherwise Markdown, in the order hook, structure, pace, against the channel. Stderr carries the source line, a refusal, and the saved path. The command does not write the HTML report and does not open a browser.

One video. The command does not read a second video's transcript to build the median. It reads saved number files only.

## Saved JSON

Decision 10. Under the recommendation, after a run that produced numbers, the command writes `<cache dir>/video-teardowns/<channel id>/<video id>.json`. The cache directory is `cacheDir()`. The channel id and the video id are stripped to the same safe character set the breakdown file uses. The path is printed on stderr. The next run of that video overwrites the file. No channel id: no file.

The file holds the video id, the channel id, the public title, and the numeric fields. It does not hold `transcript`, `segments`, quote text, `openingTechnique`, or a five-token window of the transcript. A test writes it under a temporary cache directory and asserts the window is absent.

These files are analysis results, not the transcript cache. Section 8's 7 days applies to transcripts and preview frames read from YouTube. It does not apply here. A file stays until the next run of that video overwrites it. The command does not delete it because it is a week old. A file that cannot be read, or that is not this numbers JSON, is skipped. It is not one of the 5. The command does not guess the missing numbers.

Stdout may contain the quotes `selectQuotes` returned. The file may not. The file is not committed.

A run that stops before a transcript ( `--confirm`, a bad id, a refusal, a not-usable fetch under decision 12's recommendation) does not write the file.

## Output

JSON from the pure function. The illustration uses the recommendations. Where a decision goes another way, the illustration is wrong on that point and the test follows the decision.

```
{
  videoId?: string,
  title?: string,
  channelId?: string,
  hook?: {
    kind: "measured",
    words: number,
    questions: number,
    youYour: number,
    numbers: number,
    estimatedFromWordCount?: true,
    mainQuestionSeconds?: number
  },
  openingTechnique?: { kind: "judgment", text: string },
  beats?: [{
    name: "opening" | "main question" | "body" | "turn" | "ending",
    kind: "measured+judgment",
    share?: number,
    startSeconds?: number,
    estimatedFromWordCount?: true,
    lengthSeconds?: number,
    lengthWords?: number
  }],
  pace?: [{
    name: string,
    words: number,
    wordsPerMinute?: number,
    questionsPerThousand?: number,
    youYourPerThousand?: number
  }],
  medians?: Record<string, number>,
  quotes: SelectedQuote[],
  notMeasured: [string]
}
```

`SelectedQuote` is the object `selectQuotes` already returns. `quotes` is that array. It is empty when nothing was kept. `kind` on a beat is `measured+judgment` because the name is judgment and the position is computed. Hook counts and pace rates are `measured`. The technique is `judgment`.

`notMeasured` holds the sentences this spec states. Markdown prints a rate, a words-per-minute figure, and a share-as-percent to one decimal, half away from zero. That rounding is display only. The JSON and the median use the unrounded number.

No field holds the transcript, a segment, a beat's full text, a description, a frame, or a second copy of a quote.

## Illustration

Fictional. Video `fict0000001`, title `Fictional tape 1`, channel `fictchannel0001`, duration 120 seconds. Counts use `words` and `sentences` in `src/text.ts`. None of the title's words is a five-token window of the transcript.

Segments, joined by one space into a transcript of 60 words:

| Start | Text | Words |
| --- | --- | --- |
| 0 | Blue kettle whistles at noon today. | 6 |
| 12 | Why does the kettle whistle when the shop is shut? | 10 |
| 40 | The body of the tape walks the long street past the clock and the door while the quiet narrator keeps talking about nothing in particular here today now indeed until the bell stops ringing. | 34 |
| 90 | Then the ending puts the kettle back on the shelf. | 10 |

Beats, in order: `opening` (the 6-word sentence, `startWord` 0, `startSeconds` 0), `main question` (the 10-word question, `startWord` 6, `startSeconds` 12), `body` (the 34-word sentence, `startWord` 16, `startSeconds` 40), `ending` (the 10-word sentence, `startWord` 50, `startSeconds` 90).

Hook, under decision 4's recommendation: the segments at 0 and at 12. 16 words, 1 question, 0 you/your, 0 numbers. The segment at 40 is outside. The main question's second is 12, under decision 7's recommendation. Share of that beat is 12/120 = 0.1. Body share is 40/120. Ending share is 90/120 = 0.75. Under decision 14's recommendation the body ends at the ending's start, so its length is 50 seconds, and the ending ends at the duration, so its length is 30 seconds. Words per minute use those ends: opening 30 (6 words in 12 seconds), main question 150/7 (10 words in 28 seconds), body 40.8 (34 words in 50 seconds), ending 20 (10 words in 30 seconds). 40.8 is 34 × 60 / 50, which is exact. Questions per 1,000 words on the main question: 100. These rates are unrounded in the JSON.

Quote candidates, hook first, then the four beats. `selectQuotes` keeps the hook sentence `Blue kettle whistles at noon today.` (6 words). 6/60 is 0.10, which stays. The opening candidate is the same sentence and the same start, so it is not a second quote. The body sentence is 34 words, so it is dropped before the share check. The main-question sentence and the ending sentence are dropped from the end until the share is at most 0.10, which leaves only the hook. The three positions remain. The output does not contain `narrator`.

`openingTechnique` `"moment"` is printed, kind judgment. The hook word count stays 16.

Five priors, other video ids, hook words 10, 12, 14, 16 and 18. The median is 14. This video's 16 is not one of the five. Markdown shows the hook words next to that median. The prior files contain no transcript and no quote.

A second fixture has the same 60-word string, no segments, and duration 120. Under decision 5's recommendation the hook is the words whose index `i` satisfies `i / 60 < 30 / 120`. That is indexes 0 through 14, 15 words, labelled `estimated from word count`. The question sentence is words 6 through 15 (`Why` through `shut`). Index 15 is outside the cut, so the sentence is not wholly inside and the question count is 0. Under decision 6's recommendation there is no hook quote. A beat with `startWord` 16 and `startSeconds` null has share 16/60, timestamp 32, both labelled `estimated from word count`, and no quote.

A third fixture has a transcript and no duration and no segment times. The hook says `Not measured: hook. No timestamps and no duration, so the first 30 seconds cannot be placed.` A beat still has a word-count share, labelled `estimated from word count`, and no timestamp.

## Wording

Correlation, never cause. Counts are counts. A position with no read time says `estimated from word count`, the PRD's words, and does not say "Unbox estimate · not YouTube data".

No prediction of views or revenue. No viral score. No ranking of channels. No recurrence word. The banned words in CONTRIBUTING rule 3 are not used. A quote is not introduced as a line to reuse. The public title identifies the video. The description is not quoted.

## Files

Implementation, in a later pull request, not this one:

- `src/signals/video-teardown.ts` — `buildVideoTeardown`. It calls `selectQuotes`. It does not import `src/ingest/`.
- `src/video-run.ts` — the read, the file, and Markdown. `--confirm` as above.
- `src/cli.ts` — the `video` command and its help line.
- `src/config.ts` — `VIDEO_TEARDOWN.hookSeconds` 30 and `VIDEO_TEARDOWN.minCompared` 5. These are the numbers R4 and section 9 state. The comment says they are not a calibrated threshold. `provisional` is not added.
- `src/explain.ts` — an entry that states the 30-second hook, the question and "you/your" and number rules the maintainer picked, the estimate label, the pace rates, the median floor of 5, the quote call, and that the function does not read and does not call a model. The implementation merges `main` first. `src/explain.ts` and `src/config.ts` are files where two branches collide.
- Tests on fictional transcripts, including the cases below.

This pull request does not add those files. It does not change `src/`.

`src/signals/breakdown.ts`, `src/signals/quotes.ts`, and `src/report/` stay as they are. `skills/` stays as it is. `teardown_video` stays off the server. The breakdown command stays a command that does not attach a quote.

## Misleading results it must not produce

Each one is a test on a fictional fixture. Where the expected value depends on a decision, the test asserts the maintainer's choice. Until that choice is made, that test is not written.

1. **Quiet.** `transcript` is empty. No segments and no beats. Hook, structure, and pace each say not measured. `quotes` is empty. No word of a planted sentence appears, because that sentence was not in the input. `openingTechnique` is absent. No visual-style field. No frame hash. The function has no model argument and does not import `src/ingest/`.
2. **Hook boundary.** The illustration's segments. The question at 12 seconds counts. A question whose segment starts at 30 does not. A segment that starts at 28 counts in full, under decision 4's recommendation, including words that a reader might think fall after 30. A segment with a null start, placed between the segments at 12 and 40, does not count toward the hook.
3. **Question, you/your, and number, on the definitions the maintainer picks.** Under the recommendations: a sentence that ends with `?` counts, and `What a kettle.` does not. `your` counts once, `you` counts once, and `you're` and `yourself` do not, because each is one token from `words()` and neither token equals `you` or `your`. A token that starts with a digit counts, including `3rd`. `three` does not. `10:30` is two tokens, `10` and `30`, because a colon is not part of a word.
4. **No beat, no pace section.** A timed transcript and no beats. Hook counts are present. Structure says `Not measured: structure. No beat was named.` Pace says `Not measured: pace per section. No section was named.` No section-opener candidate is passed to `selectQuotes`.
5. **The quote is the cap's, and the position survives the cap.** The illustration. `quotes` equals `selectQuotes` of the candidates in Quotes. One hook quote, the 6-word sentence, at 0 seconds. The 34-word body sentence is not a quote. The main-question sentence is not a quote. `narrator` is absent from the JSON, the Markdown, and the saved file. Body share and ending share are present. A second fixture has no segments and no duration, so the hook is not measured and there is no hook candidate. It has one section opener whose first sentence is 11 words, a read `startSeconds`, and a transcript of 110 words. 11/110 is 0.10, so `selectQuotes` returns that sentence. The function does not contain a second 25-word constant.
6. **No read time.** The second and third fixtures. The words `estimated from word count` appear on the estimated position. They do not appear on a position that has a read time. The second fixture's hook question count is 0: the question sentence is not wholly inside the 15-word cut. Under decision 6's recommendation, `selectQuotes` is not given an estimated second, and that span has no quote. Words per minute for an estimated section say not measured. The function does not divide by an assumed rate.
7. **Main question.** Under decision 7's recommendation, the second is 12 because the caller named that beat and the time was read. A fixture with questions and no beat named `main question` has the hook question count and the sentence `Not measured: the main question's second. No beat was named main question.` A fixture with that beat and `startSeconds` null has `Not measured: the main question's second. The main question has no read time.` The function does not report the first question's time as that second.
8. **Late, and the example bands.** Under decision 8's recommendation, a turn whose read start is 80% of the duration does not add a boolean, and the not-measured sentence for late is present. The share is present. No output says `0:35`, `160–190`, or `77–84`. A words-per-minute figure of 170 is the number 170, not a band.
9. **Median floor.** Four priors: no `medians`, and the sentence that fewer than 5 other videos have results. The video's own hook words are present. Five priors: the median is `median` of those five hook-word values, and this video's value is not among them. A prior with this video's id is ignored. A prior file that is not valid JSON is skipped and is not one of the five. A prior file's transcript window is not required, and a window planted in a prior is not copied. No channel id: the comparison sentence for no channel id, and no file written. The saved numbers file is not removed because it is older than 7 days.
10. **Short transcript.** Under decision 12's recommendation, a user `.txt` of 15 words with a segment at 0 is measured. A fetched transcript the reader would mark not usable is not passed to the function, the output says `Not measured: no narration.`, and the unlock sentence is printed.
11. **Technique cannot carry the script.** `openingTechnique` set to `moment` is kept. Set to `Blue kettle whistles at noon today` it is dropped, and the five tokens are not a field. The hook word count does not change either way. Absent, it stays absent.
12. **Breakdown quotes stay empty.** A `buildBreakdown` fixture that this repository already uses still has `quotes` equal to `[]` on every line. This issue's tests do not fill them. The saved breakdown path is not written by the video command.
13. **Wording and scope.** No banned word, no view prediction, no viral score, no recurrence, no "Unbox estimate · not YouTube data". The title may appear. A description string on the input does not. A `frames` value does not. There is no visual-style key.
14. **Determinism and the read.** The same input gives the same JSON, including quote order. The pure function does not call a recording fetcher. The command, under `--confirm`, does not call it either. A `Refused` does not retry. A video id that `resolveAdded` rejects exits 2 and writes no file.

## Decisions

These are open. The docs state the requirement and leave the choice. Each recommendation is what the illustration uses. None of them is approved until the maintainer decides it. A "duyệt spec" that does not pick one of these leaves that item open, and the implementation waits on it.

The cap, the call into `selectQuotes`, the empty breakdown quotes, and visual style being out of scope are not in this list. They are settled above.

1. **What a question is.** Needs the maintainer's decision. R4 counts questions in the hook and per 1,000 words. It does not say what is counted. The title trait's question test is a different signal.
   - Option A. A sentence from `sentences()` in `src/text.ts` whose text ends with `?`. One question per such sentence.
   - Option B. The title-trait test: the text ends with `?`, or it starts with how, why, what, when, where, which, who, can, is, are, do, does, or should.
   - Option C. One count per `?` character, including a second mark in the same sentence.
   - Recommendation: A. The rate is per words of narration. A sentence that ends with `?` is the question. Option B is built for titles. Option C counts punctuation, not questions.

2. **What "you/your" counts.** Needs the maintainer's decision. R4 writes "you/your". The title trait `you` also matches `you're` and `yourself`, and it is a boolean on a title, not a count in a transcript.
   - Option A. Tokens from `words()`, lowercased, equal to `you` or `your`. Each occurrence counts. `you're` is one token and does not count. `yourself` does not count. `your` does not also count as `you`.
   - Option B. The title-trait set, counted as occurrences: `you`, `your`, `you're`, `yourself`.
   - Recommendation: A. The R4 table names those two words. The title trait stays the title trait.

3. **What a number in the hook is.** Needs the maintainer's decision. R4 lists "numbers" beside the word count. It does not say which tokens. Pace does not count numbers. This decision is the hook count only.
   - Option A. A token from `words()` that starts with a digit, Unicode category number. `3` and `3rd` count. `three` does not. A colon is not part of a word, so `10:30` is two tokens and both count.
   - Option B. A token that is only digits. `3rd` does not count.
   - Option C. Option A, plus a fixed list of number words (`one`, `two`, and the rest of that list).
   - Recommendation: A. It uses the word split the quote cap already uses. Option C adds a lexicon the PRD does not give.

4. **Which text is the first 30 seconds.** Needs the maintainer's decision. A segment has a start and no end. A segment can start before 30 and continue past it.
   - Option A. A segment is in the hook when its `startSeconds` is a finite number strictly below 30. The whole text counts. A start of exactly 30 is outside. A null start is outside. The function does not split a segment.
   - Option B. Cut the straddling segment at 30 seconds. This needs an end the segment does not have, or an assumed rate inside the segment.
   - Recommendation: A. The type stores a start, not an end. Option B would invent the missing end.

5. **How a missing timestamp is estimated.** Needs the maintainer's decision. R4 and the issue say that without timestamps, positions are estimated from word counts and labelled "estimated from word count". They do not give a speaking rate. They do not say the hook, which is a time window, can be built from words alone.
   - Option A. A beat with no read time has share `startWord / words(transcript).length`. The line says `estimated from word count`. When `durationSeconds` is a finite number greater than 0, the timestamp is that share times the duration and carries the same label. When duration is missing, the share is printed and the timestamp is omitted. No assumed speaking rate. The hook, when no segment starts before 30: if duration is missing, `Not measured: hook. No timestamps and no duration, so the first 30 seconds cannot be placed.` If duration is known, the included words are the tokens `words(transcript)` would return whose index `i` satisfies `i / wordCount < 30 / durationSeconds`. `words` is that count. `youYour` and `numbers` are counted on those tokens. A question counts only when `sentences(transcript)` yields a sentence that ends with `?` and every word of that sentence is an included token. A sentence the cut splits does not count. The hook counts carry the label. A word whose share equals `30 / durationSeconds` is outside, matching a segment that starts at exactly 30. Length uses decision 14's end. When both ends are estimated and duration is known, length is the difference of those estimated seconds, with the label. When duration is missing, that length is the word count of the beat text, the unit is words, and the label is present. Words per minute stay not measured unless the start and the end are read times.
   - Option B. Assume a speaking rate and turn every word offset into a second, including when duration is missing. The rate would be a new constant.
   - Option C. Do not estimate. A missing time is `Not measured`, and the words `estimated from word count` are not used.
   - Recommendation: A. The PRD requires the label on a position. It does not state a rate. Option C drops a sentence the issue requires. Option B invents the rate option A refuses.

6. **Whether an estimated second is passed to `selectQuotes`.** Needs the maintainer's decision. `selectQuotes` copies any finite `startSeconds` and drops null. It does not add `estimated from word count`. Principle 8 says a quote has its timestamp. The quote-cap spec leaves the estimate label to R4.
   - Option A. Omit the hook candidate when the hook was placed by word count. For a beat whose time is missing or estimated, still pass the candidate and set `startSeconds` to null. Do not write the estimated second into that field. `selectQuotes` drops a null. The position line still says `estimated from word count`. That span has no quote.
   - Option B. Pass the estimated second. The quote can be shown, and the line that carries it also says `estimated from word count`.
   - Recommendation: A. The estimate is a share of words, not a time that was read. `selectQuotes` cannot tell the two apart once it is given a number. A quote stays tied to a read time.

7. **Which second is the main question.** Needs the maintainer's decision. R4 lists that second as measured, and lists the beat label "main question" as judgment. Section 8 lists "time of the main question" as measured and "beat labels" as judgment.
   - Option A. The read `startSeconds` of the beat the caller named `main question`. No such beat: `Not measured: the main question's second. No beat was named main question.` The beat exists and the time is not a finite number: `Not measured: the main question's second. The main question has no read time.` The hook's question count is separate. The function does not choose which question is the main one.
   - Option B. The first question sentence in the transcript, and its time. The beat label is not required.
   - Option C. The first question sentence inside the hook, and its time.
   - Recommendation: A. The label is judgment. The time of the labelled beat is the measurement. Option B and option C would be a classifier the PRD does not state.

8. **What "a late turn" is, and the R3 example bands.** Needs the maintainer's decision. R4 says "whether there is a late turn" and does not define late. The R3 keep examples use "before 0:35", "160–190 words per minute", and "77–84% of runtime". The breakdown spec records those as wording examples and does not encode them.
   - Option A. Do not encode 0:35, 160–190, or 77–84. Report the main question's second, the words per minute, and the turn beat's share. Print `Not measured: late turn. No share is defined.` Do not add a boolean for late, for "before 0:35", or for "inside 160–190".
   - Option B. Late means the turn's share is at least 0.77 and below 0.85. Also add booleans for a main question before 35 seconds and for a words-per-minute figure inside 160–190, as proposed cuts in `src/config.ts`, marked provisional.
   - Option C. Late means the turn's share is at least 0.75. Do not add the other two bands.
   - Recommendation: A. The examples show the sentence shape of a keep line. They are not a threshold table. Option B would add cuts the breakdown spec already left out, and it would mark them provisional before a calibration this issue does not run.

9. **Which sections pace is counted on.** Needs the maintainer's decision. R4 says "per section" and does not list the sections. The beat names are the sections the agent labels.
   - Option A. One pace row per kept beat. No kept beat: `Not measured: pace per section. No section was named.` Hook counts stay on the hook. They are not restated per 1,000 words.
   - Option B. The function always builds three sections, hook, body, and ending, and finds their boundaries itself.
   - Option C. One row for the whole video. No per-section row.
   - Recommendation: A. The sections R4 names are the labelled beats. Option B invents boundaries. Option C drops "per section".

10. **The channel median: which videos, and where the numbers are kept.** Needs the maintainer's decision. Section 9 requires 5 videos of the same channel with analysis results, and below that only the video's own numbers. R4 says the median of the videos already broken down for the same channel, if any. "Already" can be read as excluding the video being torn down. The PRD does not give a path. The breakdown file is `<cache dir>/breakdowns/<channel id>.json` and holds no transcript.
    - Option A. The pure function takes `priors` and does not read the disk. The median uses other videos only. This video's id is ignored if it appears. At least 5 remaining priors are required, and at least 5 of them must have that field. The command saves this video's numbers, with no transcript and no quote text, at `<cache dir>/video-teardowns/<channel id>/<video id>.json`, and reads the other files in that directory as priors. A file that cannot be read, or that is not this numbers JSON, is skipped and is not one of the 5. The files are analysis results. They are not the 7-day transcript cache. A file stays until the next run of that video overwrites it. No channel id: no file and no median.
    - Option B. The median includes this video. It is present when this video plus the priors is at least 5.
    - Option C. The function takes `priors`, and the command does not save a file and does not read one. A path is a later issue.
    - Recommendation: A. "Already" leaves out the video being torn down. The cache stays on the machine, which is where the breakdown file already goes. The file contains no transcript. Option C would leave the section 9 comparison with no source.

11. **Pasted text, and a transcript with no video id.** Needs the maintainer's decision. R4's input is a video link or id, or a transcript the user pastes, or an `.srt`, `.vtt`, or `.txt` file. The unlock sentence already says `unbox video <id> --transcript file.srt`. Principle 8 attaches a quote to a video. The PRD also allows a transcript with no link.
    - Option A. `--transcript <path>` is the file, as above. `--transcript -` reads stdin as pasted text with no timestamps. A video id is optional. With no id, counts are computed, `selectQuotes` is not called, and the output says `Not measured: quotes. No video id.`
    - Option B. A video id is required. Stdin is not read. A paste is a `.txt` file passed with the id.
    - Recommendation: A. The PRD lists a paste and a file as inputs of their own. The quote still needs a video, so it stays off until an id is present. That is principle 8, not a new requirement.

12. **A transcript under 20 words.** Needs the maintainer's decision. The reader's usable check is at least 20 words. The breakdown maps a shorter fetched transcript to `no narration`. Section 9 does not give R4 a word minimum for one video. Principle 9's fallback is a transcript the user supplies.
    - Option A. A transcript the user passed (a file or stdin) is measured even below 20 words. Zero words is not measured. A fetched transcript the reader would reject is not passed to the function. The output says `Not measured: no narration.` and stderr prints the existing unlock sentence.
    - Option B. Below 20 words is `no narration` for a file and for a fetch. Nothing is counted.
    - Recommendation: A. The user passed the text so that it would be counted. The 20-word check stays the reader's check on a fetch. This spec does not retune it.

13. **Which beat names are accepted.** Needs the maintainer's decision. The R4 table names opening, main question, body, turn, and ending. Principle 8 allows the opening line of a section the breakdown names, and it does not limit the names to those five. `selectQuotes` accepts any section name.
    - Option A. Only those five names, one of each. Caller order is video order and is not sorted. A repeated name is dropped. Any other name is dropped.
    - Option B. Any name the caller supplies. The five names are examples. A repeated name is still dropped, because `selectQuotes` drops a section name that matches more than one section.
    - Recommendation: A. Those are the beats this report is about. Option B would let one video quote an arbitrary section. A later issue can add a name if the breakdown needs one.

14. **Where a beat ends.** Needs the maintainer's decision. Length of body and ending, and words per minute, need an end. The PRD does not say whether the end is the next beat, a field the caller passes, or the video's duration alone.
   - Option A. The end is the next kept beat's start, using a read time when both starts are read times, and using the estimated second when both positions are estimated. The two kinds are not mixed: a read start and an estimated next start do not make a length in seconds. The last kept beat ends at `durationSeconds` when that is a finite number greater than the start. Otherwise the end is not measured.
   - Option B. The caller also passes `endWord` and `endSeconds` on each beat. The function does not look at the next beat.
   - Recommendation: A. The beats are an ordered list of starts. A second end field can disagree with the next start, and the PRD does not add that field. The illustration's 50 seconds and 30 seconds use this rule.
