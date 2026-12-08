# Spec: Vietnamese report and a language switch

- Issue: #77
- PRD: not in [docs/PRD.md](../../docs/PRD.md) or ROADMAP.md. The maintainer asked for this on 2026-12-08. This spec records that request and does not add another requirement.
- Uses: the approved HTML report spec [2026-12-07-html-report.md](2026-12-07-html-report.md), in particular section 5 (one self-contained file, inline CSS and SVG, no script, CSP `default-src 'none'; style-src 'unsafe-inline'`). Wording follows [docs/readme/README.vi.md](../../docs/readme/README.vi.md): natural Vietnamese, and commands, flags, file paths and product terms stay in English.
- Not in this spec: a change to how any number is computed, a new signal, calibration, or a translation of the README.
- Status: waiting for the maintainer to comment "duyệt spec" on the pull request that adds this file. No code until then.

## What the maintainer asked for

A Vietnamese version of the report, for Vietnamese users, and a language switch on the report. The Vietnamese is natural, local, and easy to understand. It is not a word-for-word translation.

## Which outputs

The smallest set that matches the request is the report the user reads, plus the switch on that report.

| Output | Vietnamese in this issue | Why |
|---|---|---|
| HTML report | Yes | This is the report the user reads. It is the file saved under the cache `reports/` folder and the copy `--html <file>` writes. |
| Language switch on that HTML file | Yes | The maintainer asked for a switch on the report. |
| Markdown printed by `channel` | No | The request is the report, not the terminal teardown. `renderMarkdown` in `src/teardown.ts` stays English. |
| The Evidence `<pre>` inside the HTML file | No, and only in the English view | Today `renderHtml` pastes that Markdown under "Evidence". The Vietnamese view does not include it. Evidence in the Vietnamese view is the same per-line `<details>` the HTML spec already requires. |
| JSON report saved next to the HTML | No | Keys stay English. The string values already stored on the report stay English too, so `share` and the current tests keep reading one English report. This issue does not ask for a second JSON shape. |
| Share card (SVG, PNG, and the text version) | No | `unbox share` is a separate surface. Its labels stay the English strings in `src/report/card.ts`. |
| `explain` | No | `explain` prints how a number is computed. That text stays English. Translating it is not part of the report the user reads. |

CLI help and error messages stay English (CONTRIBUTING rule 7). This includes a bad `--lang` value.

## What is translated

Only Unbox's own wording. Text that comes from YouTube stays as published, in both languages, character for character:

- the channel name
- video titles, including a title cut at 40 characters on the timeline
- topic keywords taken from titles (the word "nhóm" around a keyword is Unbox's; the keyword inside the quotes is not)
- the measured title-frame pattern, including the channel's words and the slot tokens `[number]`, `[name]`, `[-ing word]` and `[...]`
- video ids, watch URLs, and timestamps

Numbers do not change between languages. The same counts, ratios, dates and view figures are printed in both views. Dates stay `YYYY-MM-DD`. View figures and the usual-level figure stay grouped as they are now (`toLocaleString("en-US")`), so `12,000` does not become `12.000`. A ratio stays `5.2×` with the same digits. The machine locale is not read: the HTML spec's determinism rule (same inputs, byte-identical HTML) would break if it were.

Product terms stay the English tokens `docs/readme/README.vi.md` already keeps, inside the Vietnamese sentences:

- `Unbox`
- `outperformer` and `(provisional)`
- `Not measured`
- `Unbox estimate · not YouTube data`
- `thumbnail` (README.vi keeps this word)
- `transcript`, `perceptual hash`, `Chrome`, `Chromium`, `Claude Code`

Commands, flags, environment variables and paths stay exactly as in the English report, including `unbox diff --title "..."`, `unbox video <id>`, `unbox video <id> --transcript file.srt`, `YOUTUBE_API_KEY`, and the README link in the unlock lines. The `"..."` stays literal. No title, topic or hook is written for the user.

Translating the report does not change what is measured. The `not-english` line still means the titles are not English, so question titles, "you" and capitalized words are not measured. It does not mean the report cannot be Vietnamese.

Agent label tokens the user passes in `--thumbnail-labels` stay the English ids (`face`, `product-or-object`, `before-after-split`, `map`, `arrow-or-circle`, `text-only`, `other`). The sentence around them is translated. Hue names that are degree ranges (`0°–30°`) stay as computed. The two word buckets `dark` and `light grey` are Unbox's labels and are in the glossary.

## How the language is chosen

`channel` gains one flag: `--lang en|vi`. The default is `en`. Any other value is an error in English on stderr, exit 2, and no report is written.

The flag only chooses which language is visible when the file opens. It does not change Markdown, JSON, the share card, or `explain`. It does not read the machine's locale.

Both languages are always written into the one HTML file. `--lang vi` sets `checked` on the Vietnamese control. The default, and `--lang en`, set `checked` on the English control. Exactly one control is checked. The saved path stays `<cache dir>/reports/<channel id>-<YYYY-MM-DD>.html`, and `--html <file>` copies that same file. There is no second file and no `-vi` suffix.

## How the switch works

No script. The approved HTML spec forbids one, and a switch does not need one. This spec does not ask the maintainer to allow a script.

The file contains both languages. Two radio inputs, `name="unbox-lang"`, `id="lang-en"` and `id="lang-vi"`, sit at the top of `<body>`, before the report. Each has a visible `<label>`: `English` and `Tiếng Việt`, in that order, the same order as the README language line. The inputs are visually hidden and stay in the tab order (a clip, not `display: none`, so a label click still checks them).

The English block and the Vietnamese block are siblings inside one report container that follows the radios. CSS shows one block:

- `#lang-en:checked ~ .report .vi { display: none }`
- `#lang-vi:checked ~ .report .en { display: none }`

The checked label is marked (weight and underline are enough). `<html lang>` stays `en`, because changing it needs script. The Vietnamese block carries `lang="vi"`, and the English block carries `lang="en"`.

The existing print rule `details > * { display: block }` must not reveal the hidden language. The language wrappers are not direct children of `<details>`, and the print stylesheet repeats the two `display: none` rules with `!important`. The visible language's `<details>` still open in print, as the HTML spec requires.

Content-Security-Policy stays `default-src 'none'; style-src 'unsafe-inline'`. The radios, labels and CSS make no request. Inline SVG stays inline. The hostile-title escape test applies to both blocks: one `esc` function, both copies.

The timeline SVG is drawn twice, once per language, with the same points. The data table is drawn twice, with translated headers and the same cells. Repeating YouTube titles is expected. The HTML spec's size target (under 1 MB for 5 channels of 500 videos) still applies to this bilingual file. If a fixture of that size exceeds it, the implementation says so in its pull request. It does not add a script, and it does not drop a language, to get under the target.

## Where the Vietnamese sentences come from

`buildReport` still decides the lines, the numbers and the order, in English, and that English report is what the JSON file stores. `renderHtml` lays out two languages. It does not compute a median, a ratio or a threshold again.

The Vietnamese sentence uses the same choice the English one used: `headline.template`, the figure id, the line id, the Not measured code, and the numbers already on the report or on `report.teardown`. It does not recover a number by parsing the English sentence. If a number the Vietnamese sentence needs is not already stored as a field, the implementation may add an English key whose value is that same number. It does not rename or remove a key, and it does not add a Vietnamese key.

A Keep or Change line whose text comes from a signal is translated by its id (`trait:<id>`, `frame`, `thumb-family`), not by editing `src/signals/`. An id with no Vietnamese line fails the wording test. The English text is not a silent fallback.

## Glossary

Printed Vietnamese, for the labels in `src/report/` as of `main` on 2026-12-08. Product tokens that stay English are shown as printed. The gloss in the third column is the one README.vi already uses, or a short gloss in that style; it is not a second claim.

### Columns, sections, table, timeline

| English | Printed in the Vietnamese view | Gloss, where the English token stays |
|---|---|---|
| Keep | Giữ lại | |
| the system | hệ thống | |
| Change | Thay đổi | |
| to stand apart | để khác biệt | |
| Do this next | Làm tiếp theo | |
| your moves | việc của bạn | |
| Evidence | Bằng chứng | |
| Not measured | Not measured | không đo được |
| Data | Số liệu | |
| Title | Tiêu đề | the cell text is the YouTube title |
| Views | Lượt xem | |
| Usual level | Mức thường ngày | |
| Ratio | Tỷ lệ | |
| Date | Ngày | |
| no ratio | không có tỷ lệ | |
| n/a | không có | |
| and N more | và còn N nữa | the digits are unchanged |
| N of M | N trên M | |
| judgment | nhận định | the line is still an agent label, not a measurement |
| outperformer (provisional) | outperformer (provisional) | README.vi keeps this label; "provisional" is tạm thời in the footer, not a new status |
| outperformer | outperformer | only if the provisional mark is off |
| Unbox estimate · not YouTube data | Unbox estimate · not YouTube data | ước tính của Unbox, không phải dữ liệu YouTube |
| No clear inflection. | Chưa thấy điểm chuyển rõ. | |
| inflection (provisional) | điểm chuyển (provisional) | |
| log scale | thang log | |
| long-form videos | video dài | |
| read {date} | đọc {date} | |
| Unbox channel breakdown | Unbox · mổ xẻ kênh | |
| Not in this version yet | Bản này chưa có | |
| Made with Unbox | Làm bằng Unbox | on the HTML footer; the share card keeps "Made with Unbox" |
| upload 1 … upload N | đăng 1 … đăng N | |
| line: usual level | đường: mức thường ngày | |
| hollow: no ratio | chấm rỗng: không có tỷ lệ | |
| highlighted: {ratio}× or more, provisional | tô đậm: từ {ratio}× trở lên, provisional | |
| No videos with views to plot | Không có video nào có lượt xem để vẽ. | |
| Views per video, by upload date | Lượt xem từng video, theo ngày đăng | |
| Views per video, by upload order | Lượt xem từng video, theo thứ tự đăng | |
| {title}: {views} views | {title}: {views} lượt xem | title unchanged; views grouped as in English |

### Empty states and the one-channel note

| English | Vietnamese |
|---|---|
| No clear pattern among top videos yet. | Chưa thấy mẫu rõ ở các video đứng đầu. |
| Nothing found that would make your channel look like this one, in what this version measures. | Chưa thấy điều gì, trong những gì bản này đo, khiến kênh của bạn trông giống kênh này. |
| No step to take in this version. | Bản này chưa có bước nào để làm. |
| These are this channel's patterns, which may be its own style. Add 2–4 channels of the same niche to see what they share. | Đây là mẫu của riêng kênh này, có thể chỉ là phong cách của kênh. Thêm 2–4 kênh cùng ngách để thấy chúng giống nhau ở điểm nào. |

### Footer

English, unchanged in the English view:

"Counts from public data. Views ÷ usual level is an Unbox estimate · not YouTube data. Labels marked provisional wait for calibration. Patterns are correlations, not causes. No view or revenue prediction."

Vietnamese view, the same claims:

"Số đếm lấy từ dữ liệu công khai. Lượt xem chia cho mức thường ngày là Unbox estimate · not YouTube data. Nhãn ghi provisional chờ hiệu chỉnh. Các mẫu là tương quan, không phải nguyên nhân. Không dự đoán lượt xem hay doanh thu."

"Not in this version yet" items:

| English | Vietnamese |
|---|---|
| channel breakdown from transcripts (Keep, Change, What not to copy) | phân tích kênh từ transcript (Giữ lại, Thay đổi, Không được chép) |
| video teardown | mổ xẻ video |
| title check | kiểm tra tiêu đề |
| next video ideas | ý tưởng video tiếp theo |
| several channels side by side | nhiều kênh cạnh nhau |
| your channel next to the reference | kênh của bạn cạnh kênh tham khảo |

### Headline templates

The same template id, the same numbers, `(provisional)` kept where the English template prints it.

| Id | Vietnamese |
|---|---|
| H1 | {n} trên {m} kênh có điểm chung này: {phrase} |
| H2 | Mức thường ngày của kênh này tăng khoảng {rise}× quanh {where} và giữ ở mức đó (provisional) |
| H3 | {a} trên {b} video đứng xa nhất so với mức thường ngày của kênh {phrase}, so với {c} trên {d} video còn lại (provisional) |
| H4 | {phrase}, thấy ở {n} trên {m} video đã đọc · mức lặp lại cao (provisional) |
| H5 | {n} trên {m} tiêu đề dùng cùng một khung tiêu đề: "{pattern}" |
| H6 | Chưa thấy mẫu rõ: {m} video dài, {k} video từ {ratio}× trở lên (provisional) |
| H7 | Chưa thấy mẫu rõ: {reason} |

`{where}` is `đăng {position} trên {of}`, plus the same `(YYYY-MM-DD)` when the English has a date. `{pattern}` and `{phrase}` follow the rules above. Recurrence words, for H4 and for a later Keep line that carries one: high → cao, medium → vừa, low → thấp, next to the count, as now.

### Cadence and key figures

| English | Vietnamese |
|---|---|
| Daily | Hằng ngày |
| 2–3 a week | 2–3 lần một tuần |
| Weekly | Hằng tuần |
| Every 2 weeks | Hai tuần một lần |
| Monthly | Hằng tháng |
| Every {d} days | Mỗi {d} ngày |
| Sunday … Saturday | Chủ Nhật, Thứ Hai, Thứ Ba, Thứ Tư, Thứ Năm, Thứ Sáu, Thứ Bảy |
| {day}s, {k} of {n} gaps are {d} days | {day}, {k} trên {n} khoảng cách giữa các lần đăng là {d} ngày |
| {cadence} uploads since {YYYY-MM}. | Đăng {cadence} từ {YYYY-MM}. |
| usual level of the {n} newest measured videos, {trend} | mức thường ngày của {n} video mới nhất đã đo, {trend} |
| rose around upload {p} | tăng quanh lần đăng {p} |
| no clear inflection | chưa thấy điểm chuyển rõ |
| highest ratio: {title} | tỷ lệ cao nhất: {title} |
| usual level not measured | mức thường ngày chưa đo được |

The big cadence word is the Vietnamese row above. `~{number}` keeps the tilde and the English grouping.

### Lead, Keep and Change notes, Do this next

| English | Vietnamese |
|---|---|
| More common among top videos (provisional): {text}, {n} of {m}. | Hay gặp hơn ở các video đứng đầu (provisional): {text}, {n} trên {m}. |
| What would make your channel look like this one: {text}, {n} of {m}. | Điều làm kênh của bạn trông giống kênh này: {text}, {n} trên {m}. |
| of top videos vs {a} of {b} others · more common among top videos (provisional) | ở video đứng đầu, so với {a} trên {b} video còn lại · hay gặp hơn ở các video đứng đầu (provisional) |
| Title frame "{pattern}" | Khung tiêu đề "{pattern}" |
| titles | tiêu đề |
| Thumbnail family (same layout by perceptual hash) | Nhóm thumbnail cùng bố cục (perceptual hash) |
| thumbnails | thumbnail |
| Check your draft titles against this channel. | So tiêu đề nháp của bạn với kênh này. |
| Tear down the video furthest above the usual level. | Mổ xẻ video đứng xa nhất trên mức thường ngày. |
| Add 2–4 channels from your niche to see what the niche shares, not one channel. | Thêm 2–4 kênh cùng ngách để thấy các kênh đó giống nhau ở điểm nào, chứ không chỉ một kênh. |
| Put your own channel next to this one. | Đặt kênh của bạn cạnh kênh này. |

The command under each "Do this next" line is the English command, unchanged.

### Not measured: part names

| English part | Vietnamese |
|---|---|
| Views relative to the usual level | Lượt xem so với mức thường ngày |
| Recent videos | Video mới |
| Top videos vs the rest | Video đứng đầu so với phần còn lại |
| Title traits that depend on language | Dạng tiêu đề phụ thuộc ngôn ngữ |
| Topic groups | Nhóm chủ đề |
| Thumbnails | Thumbnail |
| What thumbnails show | Thumbnail cho thấy gì |
| Length per period | Độ dài theo từng giai đoạn |
| Cadence | Nhịp đăng |
| Inflection point | Điểm chuyển |
| Labels and levels | Nhãn và mức |

### Unlock lines

The URL, the command and `YOUTUBE_API_KEY` stay as in English. `{n}` and the day count are the same digits the English line prints.

| Code | Vietnamese |
|---|---|
| no-dates | Đặt YOUTUBE_API_KEY (miễn phí) để đọc ngày chính xác: {url} |
| few-dated | Đặt YOUTUBE_API_KEY (miễn phí) để đọc ngày chính xác: {url} |
| too-recent | Chạy lại sau, khi thêm {n} video đủ {days} ngày. |
| channel-small | Không có việc gì bạn cần làm: kênh không đủ video cho phần này. |
| few-top | Không có việc gì bạn cần làm: chưa đủ video đứng trên mức thường ngày để so. |
| no-transcript | Đưa một file transcript: unbox video <id> --transcript file.srt |
| captions-locked | Cài Chrome hoặc Chromium; Unbox đọc bảng transcript bằng trình duyệt đó. |
| could-not-fetch | Thử lại sau; Unbox không thử lại sau khi bị từ chối. |
| few-thumbnails | Không có việc gì bạn cần làm: không đọc được đủ thumbnail. |
| needs-agent | Chạy từ Claude Code hoặc một agent khác có skill của Unbox. |
| not-english | Chưa có việc gì bạn cần làm: đo các ngôn ngữ khác của tiêu đề sẽ có sau. |
| no-reference-time | Không có việc gì bạn làm từ dòng lệnh; bên gọi thư viện truyền thời điểm dữ liệu được đọc. |
| calibration | Không có việc gì bạn cần làm: phần này đổi sau khi hiệu chỉnh. |

Reasons that `build.ts` writes next to those codes, with the same numbers:

| English | Vietnamese |
|---|---|
| {a} videos with an exact date, {b} needed | {a} video có ngày chính xác, cần {b} |
| fewer than {p}% of long-form videos have an exact date ({a} of {b}) | chưa tới {p}% video dài có ngày chính xác ({a} trên {b}) |
| {n} videos under {days} days old or of unknown age are not compared yet | {n} video chưa đủ {days} ngày, hoặc chưa rõ tuổi, nên chưa được so |
| titles are not in English, so questions, "you" and capitalized words are not measured | tiêu đề không phải tiếng Anh, nên câu hỏi, chữ "you" và chữ viết hoa chưa được đo |
| needs an agent to label them | cần một agent để gắn nhãn |
| the {ratio}× outperformer threshold and the inflection rule are provisional | ngưỡng outperformer {ratio}× và quy tắc điểm chuyển đang provisional |

A reason that arrives from the teardown with only the `Not measured:` prefix removed is still Unbox wording. The Vietnamese line for that code uses the count already on the teardown, not a fresh translation of whatever sentence the signal happens to return. The wording test lists each code the fictional fixtures emit.

### Line text that comes from a signal id

These are Unbox's phrases. The report prints them as Keep or Change text. The id is the key; the English label stays in the JSON.

| Id | Vietnamese label | Vietnamese phrase, for H3 |
|---|---|---|
| words-short | 6 từ trở xuống | có tiêu đề từ 6 từ trở xuống |
| words-long | 11 từ trở lên | có tiêu đề từ 11 từ trở lên |
| number | Có chứa một số | có một số trong tiêu đề |
| question | Câu hỏi | có câu hỏi trong tiêu đề |
| you | Nói với người xem ("you") | nói với người xem ("you") trong tiêu đề |
| caps-word | Có chữ viết hoa | có chữ viết hoa trong tiêu đề |
| brackets | Có ngoặc | có ngoặc trong tiêu đề |
| colon-or-dash | Có dấu hai chấm hoặc gạch ngang | có dấu hai chấm hoặc gạch ngang trong tiêu đề |
| length-above-median | Dài hơn độ dài trung vị của kênh | dài hơn độ dài trung vị của kênh |
| length-below-q25 | Ngắn hơn phân vị 25 của kênh | ngắn hơn phần lớn video của kênh |
| thumb-bright | Thumbnail sáng hơn mức thường của kênh | có thumbnail sáng hơn mức thường của kênh |
| thumb-dark | Thumbnail tối hơn mức thường của kênh | có thumbnail tối hơn mức thường của kênh |
| thumb-contrast | Thumbnail tương phản cao so với kênh này | có thumbnail tương phản cao so với kênh này |
| thumb-hue:{name} | Thumbnail chủ yếu {name} | có thumbnail chủ yếu {name} |
| thumb-text | Chữ lớn trên thumbnail (ước tính) | dùng chữ lớn trên thumbnail (ước tính) |
| thumb-big-shape | Một mảng lớn trên thumbnail | có một mảng lớn trên thumbnail |
| thumb-family:{id} | Thumbnail trong nhóm {id} (cùng bố cục, perceptual hash) | có thumbnail trong nhóm {id} (cùng bố cục, perceptual hash) |
| thumb-label:{token} | Thumbnail cho thấy: {token} | có thumbnail cho thấy: {token} |
| topic:{id} | Nhóm '{name}' | nằm trong nhóm '{name}' |
| frame (the Change line) | Khung tiêu đề "{pattern}" | dùng khung tiêu đề "{pattern}" |

`{name}` on a hue is `tối` for `dark`, `xám nhạt` for `light grey`, and the degree range unchanged. `{token}` is the English agent label. `{name}` on a topic and `{pattern}` on a frame stay as published or as computed. A family id stays the id.

The share card's own strings ("What I learned from a channel in my niche", "My angle", "Run a breakdown first", "Nothing found yet", "Change to stand apart", the card footer) are not given Vietnamese here, because the card stays English.

## Wording rules

The Vietnamese says what the English says. It does not add a cause, a promise, a prediction of views or revenue, or a viral score. It does not use a Vietnamese wording of the banned English words in CONTRIBUTING rule 3 (no "công thức", no "đảm bảo", no "điểm viral", no claim that something makes a video do well). "Điều làm kênh của bạn trông giống kênh này" is the existing look-alike claim, not a claim about views. Correlation stays correlation: "thấy ở N trên M", "hay gặp hơn", never "nhờ đó mà nhiều lượt xem".

## Files the implementation would edit

After "duyệt spec", and not in this pull request:

- `src/report/html.ts` — both blocks, the radios, the print rule
- `src/report/timeline-svg.ts` — the captions, once per language
- `src/report/headline.ts` — Vietnamese templates next to the English ones
- `src/report/unlock.ts` — Vietnamese unlock sentences, same codes
- a new `src/report/wording.ts` — the glossary as data, keyed by the ids above
- `src/report/build.ts` — only if a number is not already stored as a field; no change to what is measured, and no renamed JSON key
- `src/cli.ts` — `--lang` only
- `test/report.test.ts` — extend the HTML safety test, and add the cases below

Unchanged by that work: `src/report/save.ts` (same path, one file), `src/report/card.ts`, `src/teardown.ts`, `src/config.ts`, `src/explain.ts`, README, ROADMAP.md, docs/PRD.md. Language does not change a threshold, so `src/explain.ts` does not need a new entry for this issue.

PR #76 (issue #9) is open and edits `src/cli.ts`, `src/config.ts` and `src/explain.ts`. Implementation of this issue must not start in parallel on those files. The `--lang` flag waits until that pull request is merged, or the implementation stays off all three. The report files are not in PR #76. They are still a usual place for two branches to collide (AGENTS.md), so the implementation branch merges `main` as soon as `main` moves.

## Tests the implementation adds

On fictional fixtures, not in this pull request:

1. The HTML contains both language blocks, exactly one checked radio, no `<script`, no external `src`, and the same CSP meta. A hostile title is escaped in both blocks.
2. Default and `--lang en` check English. `--lang vi` checks Vietnamese. `--lang` with any other value writes an English error and does not write a report.
3. Every number, date and ratio that appears in the English block appears with the same digits in the Vietnamese block. View grouping stays `en-US`.
4. Channel names and video titles are the same strings in both blocks.
5. The Vietnamese block contains the English commands and `YOUTUBE_API_KEY`, and does not contain the banned claims above.
6. A Keep line from a known trait id uses the glossary phrase. A fixture that emits an id missing from the glossary fails.
7. The `not-english` line is still about titles, in both languages.
8. Same snapshot and same `--lang` produce byte-identical HTML. The locale is not consulted.
9. The hidden language is not shown under the print stylesheet.

## Open questions

These are not decided by the issue or the docs. The recommendations above stand until the maintainer says otherwise.

1. The Evidence `<pre>` stays English and only in the English view. Translating it would mean translating the Markdown teardown, which this spec leaves out.
2. Markdown stdout, JSON string values, the share card and `explain` stay English.
3. The title-frame slot tokens stay as computed inside the pattern. They are part of the measured pattern, mixed with the channel's words.
4. `Not measured`, `outperformer`, `(provisional)` and `Unbox estimate · not YouTube data` stay English tokens, as in README.vi. The three column names are Vietnamese, because README.vi already writes them that way (Giữ lại, Thay đổi để khác biệt, Làm tiếp theo).
