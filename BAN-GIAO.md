# Bàn giao phần đang làm dở (25/12/2026)

File này chỉ để chuyển việc sang phiên Claude khác. Đọc `CLAUDE.md` và `README.md` trước, rồi đọc file này. Làm xong phần dở thì xóa file này, chuyển những gì đã chốt vào `CLAUDE.md`, rồi mới đẩy lên `main`.

## Đang ở đâu

- `main` là trang thật, commit `d03333d`, số bản `6d4183ff88`. Mọi thứ trên đó đã xong và đã kiểm tra: màn hình đăng ký nhanh, lớp dự phòng, link tự cập nhật (trường mỗi phút, FRC mười phút), tiện ích Chrome, nút Đặt lại từng mục, kéo và ẩn cột, Lọc lớp liệt kê mọi chương trình của kỳ.
- Nhánh `claude/project-thread-xdjmbf` = `main` + một commit dở (`d63e748`, bộ giải nhận lớp đang chờ chỗ) + file này. Đẩy lên nhánh này không đổi trang thật.
- Bắt đầu: `git fetch origin claude/project-thread-xdjmbf && git checkout claude/project-thread-xdjmbf`.
- Đoạn giao việc có nhắc "Lọc lớp hiện đủ mọi chương trình": việc này xong rồi, đã có trên trang thật và kiểm tra lại đúng. Chỉ còn việc "Lớp đã đăng ký và lớp chờ chỗ" ở dưới.
- Tên hàm và chú thích trong mã từ đầu tới giờ viết bằng tiếng Việt, kể cả phần dở này. Chủ trang dặn viết tiếng Anh thì áp dụng cho phần mới, đừng tự dịch phần cũ khi chưa hỏi.

## Cách làm việc chủ trang muốn

- Trước khi tạo, sửa, đăng hay xóa gì thì hỏi rõ rồi đề xuất cách làm, đợi chủ trang duyệt. Mỗi lần hỏi nhiều nhất 4 câu, mỗi câu 2-3 lựa chọn, có khuyên chọn cái nào và lý do ngắn. Chỉ được tự sửa lỗi chính tả và lỗi nhỏ.
- Duyệt rồi thì làm một mạch tới khi xong, chỉ dừng khi thiếu thông tin mới. Thiếu gì thì nói ngay, nói đúng thứ cần.
- Không bịa số, tính năng, trích dẫn. Chưa chạy thử thì nói là chưa. Số tự ước tính phải ghi là ước tính.
- Trả lời bằng tiếng Việt tự nhiên, từ thường, không sáo. Chữ trên trang cũng vậy. Sửa mã thì chỉ đưa phần đã đổi.
- Sửa giao diện nên chụp màn hình ở cỡ 1920 điểm (Chrome trên Windows) để tự xem trước khi đưa lên.

## Việc dở: lớp đã đăng ký xong và lớp đang chờ chỗ

Chủ trang đã duyệt nguyên văn đoạn dưới và bảo xong thì đưa lên trang luôn. Lý do: lớp đăng ký xong thường đã đầy, lại có lớp phải chờ người khác hủy, trong khi trang bỏ hết lớp đầy nên không xếp được TKB. Đợt đăng ký đang mở đóng lúc 14:00 ngày 26/12/2026, đợt sau mở 16:00 ngày 01/01/2027, nên làm phần này trước.

> **Lớp đã đăng ký xong.** Cột Đăng ký có nút **Nhập lớp đã đăng ký**. Bạn dán mã lớp, hoặc chép nguyên bảng lớp đã đăng ký bên trang của trường rồi dán vào, trang tự lọc ra mã. Các lớp này được giữ trong mọi TKB dù đã đầy, môn nào còn thiếu thì trang tự thêm.
>
> **Lớp đang chờ người hủy.** Bạn chọn một trong hai cách: Cả môn: trong nút **⋯** của môn, tích ô **Xếp cả lớp đã hết chỗ**. Đúng một lớp: gõ mã ở mục Ghim hoặc loại lớp rồi bấm **Chờ chỗ**.
>
> Trang xếp TKB như thường, ghi rõ lớp nào "đang chờ chỗ", để riêng khỏi lớp đăng ký được ngay, kèm lớp thay thế nếu chờ không được. Khi số mới cho thấy lớp có chỗ lại, trang báo ngay trên đầu kèm nút chép mã.
>
> Sĩ số trên web lấy từ file của trường, file này cập nhật theo đợt nên có thể báo muộn. Lúc chờ, bạn vẫn nên nhìn số ngay trên trang đăng ký.

### Đã làm trên nhánh này: bộ giải

- `js/giai.js`, `taoPhuongAn`: nhận `cd.cho` (mảng mã lớp chờ đích danh) và `mon.cho` (mảng tên phần được xếp cả lớp đã hết chỗ, ví dụ `["chinh", "TN"]`, cùng kiểu với `mon.bo`). Lớp đang chờ thì không xét số chỗ, nhưng vẫn phải qua Lọc lớp, giờ bận và dấu hết chỗ. Trong một cặp LT và BT, chờ lớp BT thì không xét số chỗ của lớp LT.
- Thứ tự giữ cứng trong một phần: đã đăng ký, rồi ghim, rồi đang chờ, rồi giờ đã chọn (`khung`). Chờ nhiều lớp của cùng một phần thì có một lớp trong đó là được. Mã chờ không dùng được thì báo trong `bao` với `loai: "cho"`.
- Chỗ của phương án không bao giờ âm. Môn trong nhóm tự chọn có lớp chờ đích danh thì bắt buộc học.
- `thoiCho(LOP, cd, comp)`: thôi chờ ở một phần, môn thuộc nhóm tự chọn thì cả nhóm thôi xếp lớp đã đầy. `duPhong` gọi hàm này trước mỗi bước, để lớp dự phòng luôn là lớp còn chỗ.
- Sửa kèm: phần đã bỏ (`mon.bo`) mà có lớp đã đăng ký, ghim hoặc đang chờ thì vẫn phải có trong TKB (`compMon` trong `giai`). Trước đó lớp TN đã đăng ký của phần đã bỏ bị rơi mất.
- `kiem-tra/tinh.mjs` và `kiem-tra/vet-can.py` đã sinh và duyệt thêm các trường hợp trên.

Kết quả chạy: vét cạn bằng Python khớp hết trên hai file thật (200 cài đặt mỗi file). Trên file giả, mục 2 của `tinh.mjs` báo lệch 1 ("lệch thứ hạng: 5 2"), nên file giả chưa chạy tới phần vét cạn. Đã dò: đây là lỗi của bài kiểm tra, không phải của bộ giải. Ở một mức chỗ, lượt giải lại với `toiDa: 1` trả về `chac: false` (dừng vì thấy hai TKB ngang nhau khi chưa chứng minh xong), mà bài kiểm tra vẫn coi là câu trả lời chắc chắn. Cách sửa: trong vòng lặp của mục 2, gặp `x.chac === false` thì bỏ qua bộ môn đó, hoặc giải lại với `toiDa` lớn hơn. Nên xem luôn: chỗ `gon: true` (thử từng lớp ở "Đổi lớp khác", cách gỡ khi không xếp được) cũng dùng `toiDa: 1` nên có thể ra chỉ số chưa phải tốt nhất ở bộ môn nặng.

### Còn phải làm: giao diện

Chưa có dòng nào trong `app.js`, `nhanh.js`, `index.html`, `css/trang.css`. Thiết kế đã nghĩ kỹ, nên giữ:

1. **Cài đặt.** Thêm `cho: []` và `vanHet: {}` vào `CD_GOC`, thêm `cho: []` cho mỗi môn (kể cả trong `themMon`). `sachCD` phải lọc cả ba, cài đặt cũ và link cũ không có thì coi như trống. `vanHet` là mã lớp → SLĐK lúc người dùng bấm "Vẫn hết chỗ": file còn ghi đúng số đó thì coi lớp là đầy, file ghi số khác thì tự bỏ. Làm một hàm dựng `LOP` dùng chung ở mọi chỗ gọi `dungLop` trong `app.js`, hàm này đặt `con = 0` cho lớp nằm trong `vanHet`.
2. **Thế nào là đang chờ.** `dangCho(u)` = chưa đăng ký và lớp chính có `con <= 0`. Lớp như vậy chỉ lọt vào TKB khi người dùng cho chờ.
3. **Cột Đăng ký.** Lớp đăng ký được ngay ở "Thứ tự đăng ký" như cũ. Dưới đó là mục "Đang chờ chỗ" với nhãn "đang chờ chỗ", sĩ số theo file kèm giờ của số, dòng "Chờ không được thì lấy …", nút Đã đăng ký, Thôi chờ, Đổi lớp khác. "Chép hết mã" chỉ chép lớp đăng ký được ngay. Trên lịch, ô của lớp đang chờ phải nhìn khác (viền đứt) và có chữ. Mô tả từng TKB (`moTaTKB`) nói có mấy lớp chờ, không ghi "còn 0".
4. **Thôi chờ / Hết chỗ.** Dùng chung `hetChoLop`: gọi `thoiCho`, lớp nào file còn ghi có chỗ thì thêm vào `hetCho`, nhận người khác dạy thì nhớ `thayCu` như hiện nay. Kết quả phải trùng với lớp dự phòng đang ghi, vì đó là luật trong `CLAUDE.md`.
5. **Đang giữ một lớp mà chờ lớp khác cùng môn.** Lớp đã đăng ký luôn thắng. Mã đang chờ không nằm trong TKB thì vẫn hiện một dòng ở mục "Đang chờ chỗ" kèm "đang giữ lớp …", và vẫn được báo khi có chỗ. Bấm Đã đăng ký ở dòng đó thì bỏ dấu lớp cũ của phần đó trước rồi mới thêm.
6. **Đánh dấu đã đăng ký.** Làm một hàm chung: bỏ dấu cũ của phần đó, thêm mã và lớp LT đi kèm, xóa mã chờ của phần đó. Dùng cho nút Đã đăng ký, `xongDot` trong `nhanh.js` và hộp nhập.
7. **Hộp "Nhập lớp đã đăng ký".** Ô dán chữ, xem trước ngay bên dưới, nút "Giữ N lớp". Nút mở hộp phải bấm được cả khi chưa thêm môn nào và khi chưa xếp được TKB, vì lúc đó cột Đăng ký bị ẩn. Mã lấy bằng `maTrong` (5-7 chữ số, nên mã sinh viên không lọt), chỉ nhận mã có trong `DL.lop`, mã lạ thì nói ra. Trạng thái của một mã là chữ trạng thái đầu tiên đứng sau nó trước mã kế tiếp (so sau khi `boDau`): "Đã chọn", "Chưa chọn", "Yêu cầu hủy" thì bỏ qua và nói lý do. Đừng bắt chữ "Hủy" đứng một mình, vì bảng "Danh sách đăng ký" ở Bước 2 của trường có nút Hủy ở mọi dòng. Bảng ở Bước 1 có cột "Lớp đi kèm", nên mã kế tiếp là lớp đi kèm của mã này thì lấy trạng thái của mã đó. Dán hai lớp của cùng một phần thì lấy lớp sau. Lớp đang đánh dấu mà không có trong phần dán thì để một ô tích "Bỏ dấu các lớp này", mặc định không tích.
8. **Ghim hoặc loại lớp.** Thêm nút "Chờ chỗ": bỏ dấu hết chỗ, bỏ ghim và `khung` của phần đó, thêm mã vào `cho`. Gõ mã lớp LT có lớp con thì đổi thành các lớp con. Ghim lớp khác của phần đó thì thôi chờ. Hiện thẻ "Chờ 178xxx ✕" như các thẻ ghim.
9. **Báo có chỗ lại.** Ở `#luuy`, đứng đầu và nổi hơn: mã, môn, giờ, còn mấy chỗ, số lúc mấy giờ, nút chép mã và nút "Vẫn hết chỗ" (ghi `vanHet`). Mã chờ đích danh thì suy thẳng từ dữ liệu. Môn xếp cả lớp đã đầy thì báo lớp vừa từ hết thành còn giữa hai lần có số (so trên `kq.pa` cũ), nhớ theo kỳ trong `kho`. Đang ở màn hình đăng ký nhanh thì ghi trong dòng báo số mới, kèm nút chép.
10. **Lưu ý và cách gỡ.** Lớp ghim bị bỏ qua vì đã đầy thì thêm nút "Chờ chỗ". Lớp chờ không dùng được thì báo kèm nút "Thôi chờ". Lúc không xếp được TKB, thêm cách gỡ "Xếp cả lớp đã hết chỗ của <môn>" và "Thôi chờ lớp <mã>".
11. **Màn hình đăng ký nhanh.** Lớp chờ xếp cuối, có mục riêng ở cột phải. Tích hết lớp đăng ký được ngay thì sang bước gửi luôn, không đợi lớp chờ. Ở lớp chờ, phím X là "Thôi chờ, chép lớp thay thế". Lớp chờ mà trường báo hết chỗ sau khi gửi thì quay lại chờ tiếp, không thành "hết chỗ".
12. **Đặt lại.** Mục Ghim xóa cả mã đang chờ, mục Môn học (giữ môn) tắt ô xếp cả lớp đã đầy. Mục Thứ tự đăng ký giữ đúng như đã duyệt: bỏ dấu đã tích, đã đăng ký và hết chỗ.
13. Bỏ môn (`boMon`) thì xóa mã chờ của môn đó. Lưu bộ môn và link cho bạn bè thì bỏ hết phần chờ. `moDoi` bỏ mã chờ của phần đang đổi.
14. Thêm vào `README.md` và `CLAUDE.md`: cách nhập lớp đã đăng ký, hai cách chờ chỗ, và các luật tính ở trên.

### Kiểm tra cần thêm ở `kiem-tra/trang.py`

Lớp đã đăng ký mà đầy vẫn nằm trong TKB. Dán cả bảng kiểu của trường (có dòng "Đã chọn", "Yêu cầu hủy", nút "Hủy", môn chưa thêm, mã lạ). Môn chỉ còn lớp đầy: chưa xếp được, bấm cách gỡ thì xếp được và ghi "đang chờ chỗ". Chờ đích danh một lớp. Thôi chờ ra đúng lớp dự phòng đang ghi. Có số mới thì hiện lời báo kèm nút chép, bấm "Vẫn hết chỗ" thì lời báo mất cho tới khi số đổi. Màn hình nhanh bỏ qua lớp chờ. Cài đặt cũ vẫn mở được, chữ lạ trong `cho` và `vanHet` không chạy thành mã.

## Đã đề xuất nhưng chưa được duyệt, đừng làm khi chưa hỏi

- Cửa sổ nhỏ luôn nổi trên trang của trường cho màn hình đăng ký nhanh.
- Lấy giờ lưu file làm giờ của số khi file trường tải qua link (hiện không cho muộn hơn ngày ghi ở dòng tiêu đề).

## Kinh nghiệm khi làm

- Kiểm tra trang chia phần chạy cùng lúc cho nhanh: mở máy chủ `python3 -m http.server 8123`, rồi chạy vài lệnh `PHAN="file sapcot" python3 kiem-tra/trang.py` song song. Máy không có Chrome thì đặt biến `CHROME` trỏ tới Chromium. Phần nào sai thì sửa rồi chạy lại phần đó, trước khi đưa lên mới chạy hết `kiem-tra/chay.sh`.
- Sửa `js/giai.js` thì bắt buộc chạy hết, và nên chạy thêm với file TKB thật. File thật phải xin chủ trang, để ngoài thư mục repo.
- Trước khi đẩy lên `main` phải chạy `python3 kiem-tra/doi-ban.py`. Đẩy xong đợi khoảng nửa phút tới hai phút cho trang đổi bản, rồi chạy `trang.py` với địa chỉ trang thật.
- Hoàn tác đọc lại cài đặt qua `sachCD`, nên trường nào quên thêm vào `sachCD` sẽ mất sau khi hoàn tác.
- Repo công khai: không ghi mã lớp hay môn của ai vào đây, kể cả trong ví dụ và lời commit.
