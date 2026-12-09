# Unbox: Channel Teardown

[English](../../README.md) · **Tiếng Việt**

[![npm version](https://img.shields.io/npm/v/unbox-channel?style=flat-square)](https://www.npmjs.com/package/unbox-channel) [![npm downloads](https://img.shields.io/npm/dm/unbox-channel?style=flat-square)](https://www.npmjs.com/package/unbox-channel) [![CI](https://img.shields.io/github/actions/workflow/status/udify-hq/unbox-channel/ci.yml?branch=main&style=flat-square&label=CI)](https://github.com/udify-hq/unbox-channel/actions/workflows/ci.yml) [![license](https://img.shields.io/badge/license-Apache--2.0-blue?style=flat-square)](../../LICENSE) [![sister project: unslop-channel](https://img.shields.io/badge/sister_project-unslop--channel-8A2BE2?style=flat-square)](https://github.com/udify-hq/unslop-channel) [![unbox-channel MCP server – quality and maintenance score on Glama](https://glama.ai/mcp/servers/nhule9279/unbox-channel/badges/score.svg)](https://glama.ai/mcp/servers/nhule9279/unbox-channel)

**Học từ các kênh hàng đầu mà không trở thành bản sao.**

![Báo cáo Unbox mẫu cho một kênh hư cấu, Volt Bench Repairs: một câu kết luận, bốn con số chính, lượt xem từng video so với mức thường ngày của kênh với ba video nổi bật màu hồng đậm, và ba cột: Giữ lại, Thay đổi để khác biệt, Làm tiếp theo, mỗi dòng kèm "N trên 9" (ảnh bằng tiếng Anh)](../../.github/assets/report.png)

<sub>Bản mẫu màn hình đầu của báo cáo HTML dự kiến (sau 0.2.0), trên một kênh hư cấu. Chưa phải kết quả thật.</sub>

Unbox mổ xẻ một kênh YouTube từ dữ liệu công khai: nhịp đăng video, dạng tiêu đề, video nhiều lượt xem nhất và mới nhất, các nhóm chủ đề, độ dài, và những video nào làm tốt so với mức thường ngày của chính kênh đó. Sau đó nó phân tích phần mở đầu (hook), cấu trúc và nhịp độ của các video, rồi cho bạn biết hai điều: hệ thống nào đáng giữ lại, và bạn phải thay đổi gì để kênh của mình không trở thành một bản sao. Mỗi dòng đều nói nó được thấy bao nhiêu lần ("thấy ở 7 trên 10 video") và video nào cho thấy điều đó.

> **Tình trạng: bản 0.2.0, phát hành sớm.** Lệnh `channel` liệt kê các video dài nhiều lượt xem nhất và mới nhất cùng lượt xem so với mức thường ngày của kênh, gắn nhãn "outperformer (provisional)" cho video từ 3.0× trở lên, và so video top với phần còn lại theo độ dài, dạng tiêu đề và khung tiêu đề lặp lại, nhóm chủ đề, số đo và nhóm thumbnail, kèm điểm chuyển (provisional). Lệnh này lưu một báo cáo HTML trong thư mục cache và in đường dẫn, còn `share` vẽ thẻ chia sẻ từ báo cáo đó. Lần hiệu chỉnh đầu trên 5 kênh thật giữ nguyên các ngưỡng; dấu "provisional" vẫn giữ cho đến khi một lần chạy rộng hơn xác nhận. Trên `main`, trước bản phát hành tiếp theo, `explain` in cách mỗi con số được tính và các ngưỡng nó dùng; `explain <signal>` in một tín hiệu. `channel` cũng nhận tối đa 5 kênh và, từ hai kênh trở lên, Markdown và JSON mở đầu bằng một cột mỗi kênh và một dòng tóm tắt "thấy ở N trên M kênh". Báo cáo HTML trên `main` là một tệp gồm tiếng Anh và tiếng Việt; `--lang en|vi` chọn ngôn ngữ được đánh dấu khi mở tệp (mặc định `en`). Markdown, JSON, thẻ chia sẻ và `explain` vẫn là tiếng Anh. Markdown trên `main` cũng có một mục Upload cadence và lần đăng dài đầu tiên; `explain cadence` in cách con số đó được tính. Phần này nằm trên `main` và không có trong bản 0.2.0. Trên `main`, `unbox-channel mcp` là máy chủ MCP chỉ đọc, với `teardown_channel` (cùng JSON với `channel --json`) và `explain_signal` (cùng chữ với `explain`). Máy chủ không ghi báo cáo HTML. `break_down_channel`, `teardown_video` và `check_differentiation` không có trên máy chủ. Trên `main`, skill `channel-breakdown` và `video-teardown` chỉ diễn đạt kết quả mà code đã trả về; chúng không tạo ra con số. Plugin Claude Code cài các skill đó cùng máy chủ MCP. Plugin khởi động máy chủ bằng `npx -y github:udify-hq/unbox-channel mcp`, vì gói npm 0.2.0 chưa có lệnh `mcp`. Trên `main`, trước bản phát hành tiếp theo, `breakdown --from <snapshot.json>` in danh sách đã chọn (tối đa 5 video dài nhiều lượt xem nhất trong 365 ngày gần đây và tối đa 5 video dài mới nhất, không lặp video id) cùng các nguồn transcript, rồi đọc transcript của những video đó bằng bộ đọc sẵn có, rồi in phần giữ lại, thay đổi để khác biệt, và không được chép. `--confirm` in danh sách và thoát với mã 0 trước lần đọc transcript. Không có `--confirm`, lệnh in danh sách rồi mới đọc. Stderr khi tạm dừng là `Paused before reading transcripts. Run the same command without --confirm to read them.` Đối số kênh trực tiếp bị từ chối bằng một câu lỗi tiếng Anh. Khi snapshot không được đọc bằng API key, ngày chính xác còn thiếu có thể được đọc từ trang của các video ứng viên trước khi in danh sách. Đó là lần đọc ngày. `channel` vẫn là lệnh mặc định. `breakdown` không phải lệnh mặc định, và `break_down_channel` không phải công cụ MCP. `unbox-channel video` đo hook, cấu trúc và nhịp độ của một video. Phong cách hình ảnh không có trong lệnh này. `teardown_video` không phải công cụ MCP, và không có báo cáo HTML cho video. Tệp số đã lưu không chứa transcript và không chứa chữ trích dẫn. Phần này nằm trên `main` và không có trong bản 0.2.0. Xem [ROADMAP.md](../../ROADMAP.md) và yêu cầu trong [docs/PRD.md](../PRD.md).

**Dự án anh em:** [Unslop: AI Channel Check](https://github.com/udify-hq/unslop-channel) kiểm tra kênh của chính bạn theo chính sách của YouTube về nội dung lặp lại và dùng lại, trước khi bạn đăng. Dùng Unbox để học từ kênh khác, và Unslop để chắc rằng kênh của bạn không bị lặp lại.

## Bạn nhận được gì (dự kiến, sau 0.2.0)

- **Mổ xẻ kênh** cho một kênh tham khảo. Trên `main`, lệnh `channel` cũng so tối đa 5 kênh cạnh nhau, và phần mổ xẻ của mỗi kênh có nhịp đăng cùng lần đăng dài đầu tiên.
- **Phân tích kênh** qua 10 video tiêu biểu: **giữ lại**, **thay đổi để khác biệt** và **không được chép** (dấu ấn riêng của kênh tham khảo), mỗi dòng kèm số lần thấy và bằng chứng. Trên `main`, trước bản phát hành tiếp theo, `breakdown --from` in danh sách đã chọn, đọc transcript của những video đó, và in phần giữ lại, thay đổi để khác biệt, và không được chép. Mức lặp lại chỉ nằm trên dòng giữ lại, và vẫn provisional cho đến khi hiệu chỉnh. Bước kiểm tra dùng chung cho câu trích dẫn bằng chứng ngắn đã có trên `main` sau #94. Trích dẫn trong phần phân tích vẫn để trống cho đến khi một caller gắn một câu. Tên series không được tính.
- **Mổ xẻ video** của một video. Trên `main`, trước bản phát hành tiếp theo, `unbox-channel video` đo hook (30 giây đầu), cấu trúc (các beat đã đặt tên) và nhịp độ (words per minute, questions per 1,000 words, và you/your per 1,000 words, cho mỗi beat được giữ). Mỗi con số đứng cạnh số đứng giữa của các video khác cùng kênh chỉ khi ít nhất 5 video khác đã có kết quả phân tích đã lưu. Câu trích dẫn chỉ đến từ `selectQuotes`, trong mức trần của nguyên tắc 8. Trích dẫn trong phần phân tích vẫn để trống. Khi không có mốc thời gian, vị trí được ước lượng từ số từ và ghi nhãn "estimated from word count". Phong cách hình ảnh (nhịp dựng, loại cảnh quay, chữ trên màn hình, màu sắc, từ khung hình xem trước công khai) không có trong lệnh này.
- **Kiểm tra độ khác biệt** của các tiêu đề nháp của bạn so với những kênh bạn đã phân tích.
- **Ý tưởng video tiếp theo**: tối đa 3 hướng cho video tiếp theo của bạn (chủ đề, góc tiêu đề, kiểu hook), mỗi hướng kèm bằng chứng.
- **Người xem nói gì và thumbnail cho thấy gì** ở các video đứng đầu so với phần còn lại.
- **Kênh của bạn cạnh kênh của họ** (`--mine`).

Chỉ cần một câu hoặc một lệnh kèm kênh: báo cáo tự mở, và trong agent (Claude Code, Claude desktop hoặc claude.ai, Codex, Cursor) cùng phần tóm tắt đó sẽ hiện ngay trong chat. Màn hình đầu tóm tắt kênh, mỗi dòng mở ra bằng chứng của nó, và một thẻ chia sẻ cho thấy điều bạn học được cùng góc riêng của bạn, không có số liệu hay tên của kênh kia trừ khi bạn thêm vào.

## Dùng thử

```bash
npx unbox-channel channel @somechannel                 # đọc trang công khai, không cần khóa
npx unbox-channel channel @somechannel --json
YOUTUBE_API_KEY=... npx unbox-channel channel @somechannel
```

Cần Node 22 trở lên. Từ bản clone, với kênh ví dụ hư cấu:

```bash
git clone https://github.com/udify-hq/unbox-channel && cd unbox-channel
npm install && npm run build
node dist/cli.js channel --from examples/channels/outliers-channel.json
node dist/cli.js channel --from examples/channels/outliers-channel.json --from examples/channels/flat-channel.json   # hai kênh, cạnh nhau (trên main)
node dist/cli.js channel --from examples/channels/outliers-channel.json --lang vi   # HTML chọn Tiếng Việt (trên main)
node dist/cli.js explain                                # cách mỗi con số được tính (trên main)
node dist/cli.js explain length                         # một tín hiệu
node dist/cli.js explain cadence                        # nhịp đăng và lần đăng dài đầu tiên (trên main)
node dist/cli.js breakdown --from examples/channels/outliers-channel.json --confirm   # in danh sách và thoát trước lần đọc transcript (trên main)
node dist/cli.js explain breakdown-selection            # cách danh sách đó được chọn (trên main)
node dist/cli.js explain video-teardown                 # hook, cấu trúc và nhịp độ của một video (trên main)
node dist/cli.js mcp                                    # máy chủ MCP chỉ đọc trên stdin/stdout (trên main)
```

`explain` in cách mỗi con số được tính và các ngưỡng nó dùng. Gọi tên một tín hiệu để in riêng mục đó.

Tệp HTML đó chứa cả hai ngôn ngữ. Hai lựa chọn ở đầu trang, nhãn English và Tiếng Việt, chọn khối nào hiện ra. Không có script. `--lang en|vi` chỉ đặt lựa chọn nào được đánh dấu khi mở tệp; mặc định là `en`. Giá trị khác in `--lang must be en or vi, got "<value>".` ra stderr, thoát với mã 2, và không ghi báo cáo. Đường dẫn đã lưu không đổi: một tệp, không có tệp thứ hai và không có hậu tố `-vi`, và `--html <file>` chép đúng tệp đó. `<html lang>` vẫn là `en`. Khối tiếng Việt là `lang="vi"`. Câu của Unbox trong khối đó là tiếng Việt, trừ phần bằng chứng nhịp đăng và những dòng giới hạn không có câu tiếng Việt. Tên kênh, tiêu đề video, từ khóa chủ đề và khung tiêu đề đã đo giữ nguyên như đã đăng. Số đếm, ngày và tỷ lệ dùng cùng các chữ số ở cả hai ngôn ngữ (`12,000`, `YYYY-MM-DD`, `5.2×`). Mục Evidence của khối tiếng Anh là Markdown tiếng Anh. Khối tiếng Việt cho cùng bằng chứng dưới tiêu đề Bằng chứng. Khối đó không gồm phần còn lại của Markdown tiếng Anh. Phần nhịp đăng của nó là mục tiếng Anh, dưới tiêu đề Nhịp đăng. Limits và Giới hạn chỉ thêm câu Not measured tiếng Anh của mục này khi một video không phải Short đã biết không có ngày chính xác. Khi mọi video như vậy đều có ngày chính xác, câu đó không có, kể cả khi chưa đủ 10 video dài có ngày chính xác. Khi một video thiếu ngày và lần đăng đầu không được đo, câu đó là lý do của lần đăng đầu: "Not measured: the oldest long-form video has no exact date…" khi video dài đã biết cũ nhất không có ngày chính xác, hoặc "Not measured: no long-form videos." khi kênh không có video dài đã biết. Khi một video thiếu ngày, video dài đã biết cũ nhất có ngày chính xác, và nhịp đăng không được đo, câu đó là câu Not measured của nhịp đăng. Khi video dài cũ nhất đó có ngày chính xác và nhịp đăng được đo, không có câu như vậy, kể cả khi một video khác không có ngày chính xác. Khi kênh có một video dài đã biết, Giới hạn cũng hiện câu tiếng Anh này: "Livestreams and premieres are not told apart. One that is long-form and dated is counted as an upload." Câu về mức thường ngày, nói những ngày đầu của một premiere có thể làm mức đó dịch, vẫn là tiếng Việt. Cách gọi của hình nhịp đăng chính đã được dịch. Tiêu đề ba cột trong khối tiếng Việt là Giữ lại, Thay đổi để khác biệt và Làm tiếp theo. Lệnh, cờ, đường dẫn và các từ `outperformer`, `(provisional)`, `Not measured` và `Unbox estimate · not YouTube data` giữ nguyên tiếng Anh. Dòng `not-english` vẫn có nghĩa là tiêu đề không phải tiếng Anh. Markdown in ra stdout, báo cáo JSON, thẻ chia sẻ và `explain` vẫn là tiếng Anh. Với nhiều kênh, mỗi tệp HTML vẫn là một kênh và vẫn chứa cả hai ngôn ngữ, và cùng một `--lang` được chọn trên mỗi tệp.

`channel` nhận tối đa 5 kênh: lặp `--from <snapshot.json>`, hoặc truyền nhiều đối số kênh. Mỗi kênh được mổ xẻ riêng. Từ hai kênh trở lên, Markdown và JSON mở đầu bằng một cột mỗi kênh và một dòng tóm tắt "thấy ở N trên M kênh". Một mẫu chỉ được liệt kê ở dòng tóm tắt đó khi nó đạt quy tắc riêng của tín hiệu đó ở ít nhất 2 kênh. Mẫu chỉ có ở một kênh vẫn nằm trong phần mổ xẻ của kênh đó. Cùng một channel id đưa vào nhiều hơn một lần thì bị từ chối, sau khi các đầu vào đã được phân giải, trước khi so hoặc ghi bất kỳ báo cáo nào: stderr in `The same channel was given more than once (<id>). Give each channel once.` và lệnh thoát với mã 2. Hai kênh chỉ trùng tên hiển thị vẫn được so, và tiêu đề cột ghi channel id. Markdown, JSON và HTML của một kênh không đổi. HTML đã lưu vẫn là một kênh mỗi tệp; với nhiều kênh, `--html <file>` ghi một bản sao cho mỗi kênh, channel id đứng trước phần mở rộng.

Trên `main`, trước bản phát hành tiếp theo và không có trong bản 0.2.0, Markdown của mỗi kênh có một mục Upload cadence. Cùng các số đếm đó nằm trên JSON của phần mổ xẻ, ở trường `cadence`. Với nhiều kênh, mục đó nằm trong phần mổ xẻ riêng của từng kênh. Dòng tóm tắt cạnh nhau vẫn là dạng tiêu đề, khung tiêu đề, nhóm chủ đề, đặc điểm hay gặp hơn ở các video đứng đầu, nhóm thumbnail và điểm chuyển. `explain` liệt kê `cadence` sau `length`, và `explain cadence` in cách mục này được tính.

Lần đăng đầu là video dài đã biết cũ nhất, thời lượng đã biết và trên 180 giây, và chỉ khi video đó có ngày chính xác. Một video có ngày muộn hơn không được dùng thay thế. Short và video chưa rõ thời lượng cũ hơn video đó được đếm, và chúng không phải lần đăng dài đầu tiên. Tuổi kênh chạy từ ngày đăng dài đầu tiên đó đến thời điểm snapshot. Thời điểm snapshot là thời điểm được truyền vào phần mổ xẻ, hoặc `fetchedAt` của snapshot khi chuỗi đó phân tích được. Phần mổ xẻ không đọc đồng hồ. Khi không có thời điểm snapshot, hoặc thời điểm snapshot đứng trước ngày đó, tuổi kênh không được đo.

Nhịp đăng là số video mỗi tháng, khoảng cách đứng giữa và thứ trong tuần theo UTC, cho cả lịch sử và theo từng quý lịch. Mức tối thiểu là 10 video dài có ngày chính xác. Cổng 80% video có ngày mà hình nhịp đăng trong HTML dùng thì không áp dụng cho mục này. Một tháng là 30 ngày. Số video mỗi tháng là số video dài có ngày chia cho khoảng từ lần đăng dài có ngày đầu tiên đến lần mới nhất, khoảng đó tính bằng tháng 30 ngày. Khoảng đó kết thúc ở lần đăng dài có ngày mới nhất. Khoảng dưới 30 ngày thì là số đếm và khoảng đó, và không có nhịp theo tháng. Số đứng giữa là của các khoảng chưa làm tròn giữa các lần đăng dài đã biết, và chỉ làm tròn khi in. Một khoảng trải qua các lần đăng dài đã biết nhưng không có ngày thì được chia cho số lần đăng nó bao. Dưới 10 video dài có ngày, số video mỗi tháng, khoảng cách đứng giữa, thứ và các quý ghi Not measured, kèm gợi ý sẵn có là đặt `YOUTUBE_API_KEY`. Lần đăng đầu và tuổi kênh theo quy tắc riêng: một video dài cũ nhất có ngày là đủ. Thứ trong tuần được liệt kê từ Chủ nhật, dạng "seen in N of M". Một quý là một dòng khi quý đó có ít nhất một video dài có ngày. Một quý lịch có dưới 3 video dài có ngày thì ô nhịp, khoảng cách và thứ là n/a, và vẫn hiện số video có ngày. Một khoảng vượt qua ranh giới quý nằm trong số đứng giữa của cả lịch sử và không nằm trong quý nào. Mục này ghi "Counts of public upload dates. Correlation, not cause." Nó không mang nhãn "Unbox estimate · not YouTube data" và không có dấu provisional. Một livestream hoặc premiere dài và có ngày được tính là một lần đăng.

Hình nhịp đăng trong HTML không đổi. Hình đó vẫn cần 10 video trong danh sách của nó có ngày chính xác và ít nhất 80% danh sách đó có ngày, và làm tròn từng khoảng cách trước khi lấy số đứng giữa. Số đứng giữa của hình có thể khác mục này. Mục này có thể được đo trong khi hình vẫn Not measured. Khi hình được đo và video dài cũ nhất có ngày chính xác, câu dẫn là "{cách gọi} uploads since YYYY-MM" từ ngày đó. Trong khối tiếng Việt cùng câu dẫn là "Đăng {cách gọi} từ YYYY-MM". Khi video đó không có ngày chính xác, câu dẫn được bỏ. Dòng đầu Markdown ghi nguồn, số video dài và thời lượng đứng giữa. Dòng đó không mang mệnh đề lần đăng đầu.

Trên `main`, trước bản phát hành tiếp theo và không có trong bản 0.2.0, `breakdown --from <snapshot.json>` chọn các video cho một lần phân tích kênh và in danh sách đó cùng các nguồn transcript. Lệnh nhận một snapshot. Đối số kênh trực tiếp bị từ chối bằng câu lỗi tiếng Anh: `A channel argument is not accepted by breakdown. This command reads a snapshot with --from. A live fetch is a later command.` Lệnh chọn tối đa 5 video dài nhiều lượt xem nhất trong 365 ngày gần đây và tối đa 5 video dài mới nhất, không lặp video id. Video dài ở đây là thời lượng đã biết và trên 180 giây. Thời lượng đã biết từ 180 giây trở xuống bị loại và được đếm, và video không có thời lượng đã biết cũng bị loại và được đếm. Khi một video nằm ở cả hai nhóm, nhóm nhiều lượt xem nhất giữ video đó và nhóm mới nhất lấy video kế tiếp. Nhóm mới nhất theo thứ tự snapshot của các video dài, và không bị giới hạn trong cửa sổ 365 ngày. Ngày bị thiếu không đổi chỗ một video trong nhóm đó. Nhiều lượt xem nhất là số lượt xem công khai, cao nhất trước, rồi đến video id. Video không có số lượt xem bằng số thì không vào bảng xếp hạng đó. Cửa sổ là 365 ngày, kết thúc tại `fetchedAt` của snapshot khi chuỗi đó phân tích được, và thời điểm bắt đầu nằm trong cửa sổ. Khi `fetchedAt` không phân tích được, nhóm nhiều lượt xem nhất không được chọn. Tiêu đề in ra gọi cửa sổ đó là the last 12 months. Lệnh in các nguồn transcript theo thứ tự này: a file you provide, this machine's cache from the last 7 days, a public caption track, the transcript panel in Chrome. Sau danh sách đó, lệnh đọc transcript của những video đã chọn bằng bộ đọc đó, rồi in phần giữ lại, thay đổi để khác biệt, và không được chép. Lệnh không viết bản mổ xẻ video R4. Đây không phải lệnh mặc định. `channel` vẫn là lệnh mặc định. `break_down_channel` không phải công cụ MCP.

`--drop` bỏ vị trí đó trong danh sách đã in. Vị trí bắt đầu từ 1. `--drop` lặp lại chỉ các vị trí trong danh sách trước những lần bỏ đó. `--add` nhận video id 11 ký tự hoặc một watch URL và thêm vào cuối. `--more <n>` thêm bấy nhiêu video: video nhiều lượt xem nhất kế tiếp trong 365 ngày gần đây, rồi đến video mới nhất kế tiếp. `--confirm` in danh sách và thoát với mã 0 trước lần đọc transcript. Stderr in `Paused before reading transcripts. Run the same command without --confirm to read them.` Không có `--confirm`, lệnh in danh sách rồi mới đọc. Các lần `--drop` được áp dụng trước, rồi `--add`, rồi `--more`. `--drop`, `--add`, `--more` và `--confirm` thuộc về lệnh `breakdown`.

Khi snapshot không được đọc bằng API key, và chưa đủ 5 video dài trong cửa sổ đã có ngày chính xác, `breakdown` nêu tên các video dài chưa có ngày và có số lượt xem bằng số, nhiều lượt xem nhất trước, rồi đọc các trang video công khai đó để lấy ngày chính xác còn thiếu, trước khi in danh sách. Lần đọc dừng khi 5 video dài trong cửa sổ đã có ngày chính xác, hoặc khi hết trang. Đó là lần đọc ngày, không phải lần đọc transcript. Nếu YouTube từ chối, lệnh dừng và không thử lại. Livestream và premiere không được phân biệt. Một video dài thuộc loại đó có thể được chọn. `explain breakdown-selection` in cách danh sách được chọn. Hai số 5 và cửa sổ 365 ngày là định nghĩa của danh sách này. Chúng không phải ngưỡng chờ hiệu chỉnh, và danh sách không có dấu provisional.

Mẫu từ transcript cần ít nhất 6 transcript đọc được, dù danh sách chọn dài bao nhiêu. Dưới mức đó, các mẫu đó ghi Not measured. Bước kiểm tra dùng chung cho câu trích dẫn bằng chứng ngắn đã có trên `main` sau #94. Mức trần là một câu tối đa 25 từ, tối đa 5 câu trích dẫn mỗi video, và số từ trong các câu trích dẫn chia cho số từ của transcript tối đa 0.10; không bao giờ hai phần liên tiếp và không bao giờ nguyên cả script. Đây không phải ngưỡng đã hiệu chỉnh. Trích dẫn trong phần phân tích vẫn để trống cho đến khi một caller gắn một câu. JSON phân tích đã lưu không có chữ trích dẫn. Lệnh `video` có thể gắn một câu trích dẫn qua `selectQuotes`. Trích dẫn trong phần phân tích vẫn để trống. Một cửa sổ năm token không được in. Khi đạt mức sàn, mỗi cửa sổ năm token khác nhau xuất hiện ở ít nhất hai video đọc được là một dòng riêng. Tên series không được tính: `Not measured: series names. A named phrase is not defined.` Mức lặp lại chỉ nằm trên dòng giữ lại, và vẫn provisional cho đến khi hiệu chỉnh. Tệp JSON là `<cache dir>/breakdowns/<channel id>.json` và không chứa transcript. Đường dẫn được in ra stderr. `--json` in cùng đối tượng đó ra stdout, và danh sách đi ra stderr. `explain breakdown` in cách các dòng này được tính, in mức trần đó, và vẫn in `Quotes stay empty until #28`. Phần này không có trong bản 0.2.0.

Trên `main`, trước bản phát hành tiếp theo và không có trong bản 0.2.0, `unbox-channel video [<id or watch URL>] [--transcript <file|->] [--from <snapshot.json>] [--beats <file.json>] [--confirm] [--json]` đo hook, cấu trúc và nhịp độ của một video. Lệnh nhận một video id hoặc watch URL, và tối đa một `--from`. Hook là 30 giây đầu. Một đoạn được tính khi điểm bắt đầu của nó nhỏ hơn 30, và cả đoạn được tính. Điểm bắt đầu đúng 30, hoặc điểm bắt đầu bị thiếu, nằm ngoài hook. Khi không có đoạn như vậy và thời lượng đã biết, hook là một lát cắt theo chỉ số từ, ghi nhãn "estimated from word count". Một câu hỏi chỉ được tính khi cả câu nằm trong lát cắt đó. Khi không có mốc thời gian và không có thời lượng, hook không được đo. Một câu hỏi là một câu kết thúc bằng `?`. You/your đếm các từ `you` và `your`. Một số trong hook là một từ bắt đầu bằng chữ số. Cấu trúc là các beat người gọi đã đặt tên trong `--beats`: opening, main question, body, turn và ending, mỗi tên một lần, theo thứ tự người gọi đưa. Giây của câu hỏi chính là thời điểm đã đọc của beat tên main question. Lệnh không chọn câu nào là câu hỏi chính. Một beat không có thời điểm đã đọc thì được đặt từ chỉ số từ và ghi nhãn "estimated from word count". Nhịp độ là một dòng cho mỗi beat được giữ: words per minute, questions per 1,000 words, và you/your per 1,000 words. Thời lượng được báo cho body và ending. Words per minute cần một thời lượng đã đo bằng giây. Một late turn vẫn không được đo: `Not measured: late turn. No share is defined.` Phần chia của chính beat turn vẫn được in. So với kênh, mỗi con số đứng cạnh số đứng giữa của các video khác cùng kênh, chỉ khi ít nhất 5 video khác đã có kết quả phân tích đã lưu cho trường đó. Video này không nằm trong số đứng giữa của chính nó. Dưới mức sàn đó, chỉ có số của video này. 30 giây và mức sàn 5 là các số mà R4 và mục 9 đã nêu. Chúng không phải ngưỡng đã hiệu chỉnh, và không có dấu provisional. Số đứng giữa là số đứng giữa của các số đếm. Nó không mang nhãn "Unbox estimate · not YouTube data". Câu trích dẫn chỉ đến từ `selectQuotes`, trong mức trần của nguyên tắc 8. Một giây ước lượng không được truyền vào. Khi không có video id, các số đếm vẫn được tính và không có câu trích dẫn nào được gắn. Trích dẫn trong phần phân tích vẫn để trống. `explain breakdown` vẫn in `Quotes stay empty until #28`. Transcript do người dùng đưa vẫn được đo kể cả khi dưới 20 từ. Một transcript mà lệnh đọc về, nếu dưới 20 từ, ghi `Not measured: no narration.` `--confirm`, khi một lần đọc từ YouTube sẽ chạy, in video id và bốn nguồn transcript rồi thoát với mã 0 trước lần đọc. Một tệp hoặc đoạn dán không phải lần đọc đó. Tệp số đã lưu là `<cache dir>/video-teardowns/<channel id>/<video id>.json`. Tệp giữ video id, channel id, tiêu đề khi lệnh có tiêu đề, và các con số. Tệp không có transcript và không có chữ trích dẫn. Tệp ở lại cho đến khi lần chạy tiếp theo của video đó ghi đè. Đường dẫn được in ra stderr. `--json` in JSON của bản mổ xẻ. Lệnh không ghi báo cáo HTML. `teardown_video` không phải công cụ MCP. Phong cách hình ảnh là R6 và không có trong lệnh này. `channel` vẫn là lệnh mặc định. `explain video-teardown` in cách các con số này được tính.

## Vì sao bạn có thể tin con số

- Mọi con số đều do mã tính từ dữ liệu công khai. Mô hình ngôn ngữ có thể giải thích một kết quả; nó không bao giờ tạo ra con số.
- Cùng một đầu vào cho cùng một đầu ra.
- Kết quả mô tả điểm chung giữa các video ("thấy ở N trên M"), không bao giờ nói điều gì gây ra lượt xem. Không có điểm viral, không dự đoán lượt xem hay doanh thu.
- Khi chưa hiệu chỉnh trên kênh thật, mọi nhãn (ví dụ "outperformer" ở mức 3× mức thường ngày) đều ghi "provisional" (tạm thời).
- Khi dưới mức dữ liệu tối thiểu, phần đó ghi "Not measured" (không đo được), kèm lý do.
- Những con số so sánh một video với mức thường ngày của kênh được gắn nhãn "Unbox estimate · not YouTube data" (ước tính của Unbox, không phải dữ liệu YouTube).

## Dùng từ agent của bạn

Trên `main`, `unbox-channel mcp` là máy chủ MCP chỉ đọc. Công cụ có hôm nay là `teardown_channel` (cùng JSON với `channel --json`, một kênh hoặc tối đa 5, kể cả snapshot `--from`) và `explain_signal` (cùng chữ với `explain`). Máy chủ không ghi báo cáo HTML. `breakdown` trên `main` in danh sách đã chọn từ `--from`, đọc những transcript đó, và in phần giữ lại, thay đổi để khác biệt, và không được chép. Lệnh đó không phải công cụ MCP. `video` trên `main` đo hook, cấu trúc và nhịp độ của một video. Lệnh đó không phải công cụ MCP. `break_down_channel`, `teardown_video` và `check_differentiation` không có trên máy chủ. Skill `channel-breakdown` và `video-teardown` chỉ diễn đạt kết quả mà các công cụ đó đã trả về. Chúng không tạo ra con số.

Plugin Claude Code cài các skill và máy chủ:

```text
/plugin marketplace add udify-hq/unbox-channel
/plugin install unbox-channel@unbox
```

Plugin khởi động máy chủ bằng `npx -y github:udify-hq/unbox-channel mcp`. Lệnh đó cài nhánh mặc định, nơi có lệnh `mcp`. Gói npm 0.2.0 chưa có lệnh đó, nên plugin không ghim `unbox-channel@0.2.0`. Xem [ROADMAP.md](../../ROADMAP.md). Trong agent, cùng phần tóm tắt đó sẽ hiện ngay trong khung chat:

![Bản mẫu phần tóm tắt Unbox dự kiến trong khung chat Claude, trên một kênh hư cấu: câu kết luận, bốn con số chính, ý tưởng video tiếp theo, nên học và không được chép, mỗi dòng kèm "thấy ở N trên M"](../../.github/assets/chat-summary.png)

<sub>Bản mẫu phần tóm tắt trong chat dự kiến, trên một kênh hư cấu. Chưa phải kết quả thật.</sub>

## Dữ liệu của bạn

- Unbox chạy trên máy của bạn. Không cần tài khoản, không có telemetry.
- Nó đọc các trang YouTube công khai (`www.youtube.com`), và chỉ đọc YouTube Data API (`www.googleapis.com`) khi có đặt `YOUTUBE_API_KEY`. Các phiên bản sau cũng sẽ đọc ảnh thumbnail (`i.ytimg.com`).
- Nó lưu đệm danh sách video công khai, và transcript đọc từ các trang video công khai, trên máy bạn tối đa 7 ngày (đặt `UNBOX_CACHE_DIR` để đổi chỗ lưu). Các phiên bản sau sẽ lưu đệm khung hình xem trước công khai theo cùng cách. Bộ nhớ đệm không bao giờ rời khỏi máy bạn, và báo cáo không bao giờ chứa hình ảnh.
- Nó không bao giờ tải video hay âm thanh, không bao giờ đăng nhập, và dừng ngay ở lần đầu tiên YouTube từ chối.

Đọc trang công khai ngoài API chính thức là một rủi ro mà chúng tôi chấp nhận và nói rõ.

## Những gì nó sẽ không làm

- Dự đoán lượt xem, khả năng lan truyền hay doanh thu.
- Giúp bạn bắt chước một kênh khác, hay chép lại kịch bản của nhà sáng tạo khác. Nó chỉ trích một câu ngắn làm bằng chứng (một câu, vài câu mỗi video, kèm mốc thời gian).
- Công bố bảng xếp hạng các kênh.
- Chấm điểm rủi ro chính sách cho kênh của nhà sáng tạo khác.
- Phân tích Shorts.

## Cách nó được xây dựng

TypeScript, Node 22 trở lên. Phần đọc trang công khai được chép từ [Unslop: AI Channel Check](https://github.com/udify-hq/unslop-channel), một công cụ anh em giúp kiểm tra kênh của chính bạn theo chính sách nội dung lặp lại của YouTube (xem [NOTICE](../../NOTICE)). Đóng góp: [CONTRIBUTING.md](../../CONTRIBUTING.md) và [AGENTS.md](../../AGENTS.md).

## Lộ trình

Kế hoạch theo thứ tự nằm trong [ROADMAP.md](../../ROADMAP.md), và các yêu cầu đằng sau nằm trong [docs/PRD.md](../PRD.md).

- [x] 0.1.0: lệnh `channel` (video dài nhiều lượt xem nhất và mới nhất, lượt xem so với mức thường ngày của kênh, được sắp xếp, chưa gắn nhãn)
- [x] 0.2.0: nhãn "outperformer (provisional)", so video top với phần còn lại (độ dài, dạng tiêu đề, nhóm chủ đề, thumbnail), báo cáo HTML và thẻ chia sẻ
- [x] Trên main, sau 0.2.0: `explain` in cách mỗi con số được tính và các ngưỡng nó dùng
- [x] Trên main, sau 0.2.0: nhiều kênh cạnh nhau (tối đa 5; từ hai kênh trở lên, một cột mỗi kênh và "thấy ở N trên M kênh")
- [x] Trên main, sau 0.2.0: báo cáo HTML là một tệp tiếng Anh và tiếng Việt; `--lang en|vi` chọn ngôn ngữ được đánh dấu (mặc định `en`)
- [x] Trên main, sau 0.2.0: nhịp đăng và lần đăng dài đầu tiên (10 video dài có ngày; hình nhịp đăng trong HTML không đổi)
- [x] Trên main, sau 0.2.0: máy chủ MCP (`unbox-channel mcp`) với `teardown_channel` và `explain_signal`
- [x] Trên main, sau 0.2.0: `breakdown --from` in danh sách đã chọn (tối đa 5 video dài nhiều lượt xem nhất trong 365 ngày gần đây và tối đa 5 video mới nhất, không lặp video id) cùng các nguồn transcript, rồi đọc những transcript đó và in phần giữ lại, thay đổi để khác biệt, và không được chép. `--confirm` thoát với mã 0 trước lần đọc. Mức sàn là 6 transcript đọc được, dù danh sách chọn dài bao nhiêu. Bước kiểm tra dùng chung cho câu trích dẫn bằng chứng ngắn đã có trên `main` sau #94. Trích dẫn trong phần phân tích vẫn để trống cho đến khi một caller gắn một câu. Mức lặp lại chỉ nằm trên dòng giữ lại và vẫn provisional. `channel` vẫn là lệnh mặc định. `break_down_channel` không phải công cụ MCP
- [ ] Mổ xẻ kênh: dạng tiêu đề, nhóm chủ đề, độ dài
- [ ] Trích dẫn trong phần phân tích (bước kiểm tra dùng chung đã có trên `main` sau #94; các câu này vẫn để trống cho đến khi một caller gắn một câu), và tên series
- [x] Trên main, sau 0.2.0: `unbox-channel video` đo hook, cấu trúc và nhịp độ của một video. Câu trích dẫn chỉ đến từ `selectQuotes`, trong mức trần của nguyên tắc 8. Trích dẫn trong phần phân tích vẫn để trống. Không có phong cách hình ảnh, không có MCP `teardown_video`, không có báo cáo HTML cho video. Tệp số đã lưu không chứa transcript và không chứa chữ trích dẫn
- [ ] Phong cách hình ảnh: nhịp dựng, loại cảnh quay, chữ trên màn hình, màu sắc, từ khung hình xem trước công khai
- [ ] Kiểm tra độ khác biệt của tiêu đề nháp, ý tưởng video tiếp theo, kênh của bạn cạnh kênh của họ
- [x] Trên main, sau 0.2.0: skill `channel-breakdown` và `video-teardown` (chỉ diễn đạt kết quả; không tạo ra con số), và plugin Claude Code cài chúng cùng máy chủ MCP
- [ ] Phần tóm tắt trong chat của agent, và các công cụ MCP còn lại
- [ ] Hiệu chỉnh trên thêm kênh thật, rồi phát hành 0.3

## Các công cụ có trước

vidIQ Outliers, 1of10, OutlierKit, NexLev, Subscribr và kirbah/mcp-youtube so sánh video với mức trung bình của kênh hoặc chấm điểm bằng AI. Unbox là mã nguồn mở, chạy cục bộ, công bố cách tính, và thêm phần "thay đổi để khác biệt". Chi tiết trong [docs/PRD.md](../PRD.md#12-prior-art-and-the-gap).

## Đóng góp

Bạn thấy một kết quả sai? Mở một [báo cáo kết quả sai](https://github.com/udify-hq/unbox-channel/issues/new?template=wrong-call.md). Các trường hợp sai đã xác nhận sẽ thành fixture kiểm thử, luôn là dữ liệu hư cấu.

Nơi tốt để bắt đầu là các kênh ví dụ hư cấu, câu chữ và bản dịch. Xem [CONTRIBUTING.md](../../CONTRIBUTING.md) và [AGENTS.md](../../AGENTS.md).

## Giấy phép

Apache-2.0. Không liên kết với YouTube hay Google.

---

Bản dịch này theo [README.md](../../README.md) tiếng Anh. Khi hai bản khác nhau, bản tiếng Anh là bản đúng.
