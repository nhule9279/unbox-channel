# Judgment rubric

Never produce a number. Never change a number. Code counts. This skill names. Every line is measured or judgment. A judgment line is never presented as a measurement.

## What a channel result can say about one video

| Part | Who | Mark |
| --- | --- | --- |
| id, title, views, durationSeconds, publishedAt, and ratio, usualLevel, outperformer when that video is in `usualLevel.videos` | Already in the `teardown_channel` result | measured |
| The name of a topic group the video's keywords already belong to | Agent, from the channel result. Do not count videos | judgment |
| What the thumbnail shows | Agent, only with the labels face, product-or-object, before-after-split, map, arrow-or-circle, text-only, other, passed to `teardown_channel` as `thumbnailLabels`. The tool counts them | judgment |

If no thumbnail labels were passed, do not describe what the thumbnail shows.

## Video teardown, not available yet

Do not call `teardown_video`: it is not available yet. There is no `unbox-channel video` command.

| Part | Who | Mark |
| --- | --- | --- |
| Hook words, questions, the second of the main question, words per minute | Code, once a video teardown result exists | measured |
| Opening technique | Agent | judgment |
| Beat labels | Agent names them. Code counts how often a label was seen | judgment |
| Footage type, framing, what on-screen text does | Agent. "AI-generated" is a look, never a claim about how the video was made | judgment |
| Picture changes per minute, colour, brightness, share of frames with large text | Code | measured |

Until that result exists, leave this table unused. Do not label an opening, a beat or a footage type from a title.

A transcript quote is not in the current tool result. Do not quote one. When a later result includes a quote, it is the hook line or a named section's opening line, with its timestamp, one sentence of at most 25 words, at most 5 quotes per video, at most 10% of that video's words, never two consecutive sections and never a full script.
