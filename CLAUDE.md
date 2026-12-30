# Xếp TKB: ghi chú cho Claude

Trang tĩnh xếp thời khóa biểu Đại học Bách khoa Hà Nội, chạy ở https://flan2108.github.io/xep-tkb/ từ nhánh `main`, thư mục gốc. Đẩy lên `main` là trang tự đổi sau một hai phút. Các file và cách dùng xem ở `README.md`.

## Chủ trang đã chốt
- Dùng cho mọi kỳ, cho chủ trang và bạn bè có link. Mỗi người tự chọn môn, lựa chọn nằm trên máy người đó.
- Dữ liệu lớp vào trang bằng link TKB người dùng tự dán (12/2026), hoặc thả file bằng tay. Link chỉ nằm trên máy người dùng: không ghi sẵn vào mã, không đưa vào link chia sẻ hay file lưu.
- Hỏi link của trường mỗi phút một lần, link FRC mười phút một lần, chỉ khi trang đang hiện trên màn hình (`CACH_HOI` trong `js/app.js`).
- File của trường lấy qua tiện ích Chrome trong `tien-ich/`, bằng tài khoản HUST đang đăng nhập trên Chrome của người dùng.
- Giao diện: nền tối, nhấn màu cam. Cột trái đi theo ba bước Chọn môn, Ưu tiên, Đăng ký, mỗi lúc hiện một bước (`data-buoc` trên `body`), lịch tuần luôn nằm bên phải. Dùng trên máy tính là chính.
- Người mới phải tự dùng được. Mỗi bước chỉ có một nút cam (`button.chinh`) là việc nên làm tiếp. Thứ ít dùng thì gấp lại, hoặc để trong nút ⋯ ở góc phải (xuất lịch, chia sẻ, dữ liệu, cách dùng). Bấm vào lớp trên lịch thì ra thẻ của lớp đó. Không xếp được lịch thì nói rõ từng môn vướng ở đâu, kèm nút gỡ. Thêm chức năng mới thì giữ các điều này.
- Thông báo quan trọng phải nổi bật, không để chữ xám lẫn vào các dòng khác. Ô đỏ (`baodo`): không còn đường lui hoặc phải làm ngay, như hết chỗ là không còn lớp nào thay, chưa chép được mã, chưa xếp được lịch. Ô vàng (`baovang`): cần xem lại, như ghi chú của trường, lớp ghim bị bỏ qua. Thông báo của một lớp nằm ngay dưới mã lớp (`baoLop` trong `js/app.js`), thấy được cả khi dòng đang gấp. Không dùng hai màu này cho thứ khác.
- Mục nào cũng có nút "Đặt lại" (`DAT_LAI` trong `js/app.js`), chỉ hiện khi mục đó khác lúc đầu: đưa riêng mục đó về như lúc mới mở trang, luôn hoàn tác được. "Môn học" hỏi bỏ hết môn hay giữ môn và chỉ bỏ thầy cô với nhóm. "Thứ tự đăng ký" bỏ hết dấu đã tích, đã đăng ký và hết chỗ. Thêm mục mới thì thêm nút này.
- Lớp đăng ký được rồi thì nhập ở nút "Nhập lớp đã đăng ký": dán mã, hoặc dán nguyên bảng của trường (`docMaDK` trong `js/du-lieu.js`). Lớp đầy mà đang chờ người hủy thì có hai cách: ô "Xếp cả lớp đã hết chỗ" trong nút ⋯ của môn (`mon.cho`), hoặc nút "Chờ chỗ" ở mục "Ghim, loại hoặc chờ một lớp" (`cd.cho`).
- Hai cột kéo được độ rộng và ẩn được từng cột (`COT` trong `js/app.js`), nhớ trên máy người dùng, không theo link hay file lưu. Màn hình hẹp hơn 1000px thì mỗi lúc một bước, lịch là bước thứ tư.
- Không có bộ môn mẫu trong repo. Bộ môn lưu trên máy từng người.
- Mục tiêu là đặt được lịch đúng ý: môn, nhóm tự chọn, thầy cô, giờ bận, thứ tự ưu tiên đều chỉnh được ngay trên trang.

**Trang đăng ký học phần của trường (e.hust.edu.vn/dktc):** trường cấm tải lại liên tục, mở nhiều tab và nhờ công cụ hay bên thứ ba can thiệp, vi phạm bị kỷ luật. Không mở trang đó bằng công cụ tự động, không viết gì đọc hay bấm trên trang đó, kể cả trong tiện ích. Trang này chỉ chép mã vào bộ nhớ tạm, người dùng tự dán và tự bấm.

Repo này công khai. Không đưa vào đây file TKB, sĩ số, link file nội bộ của trường hay lựa chọn đăng ký của ai.

## Quy tắc tính
- Hai buổi trùng khi cùng thứ, giờ giao nhau và có ít nhất một tuần chung. Lớp nhiều buổi phải tính đủ mọi buổi, buổi online tính như buổi thường.
- Lớp LT phải đi với đúng một lớp BT hoặc TH có `Mã_lớp_kèm` trỏ về nó. LT+BT đứng riêng. Môn có loại đứng riêng khác (TN, ĐA, TT...) thì học thêm một lớp mỗi loại, trừ khi người dùng bỏ phần đó.
- Các lớp cùng môn, cùng loại, trùng thứ, giờ và tuần gộp thành một phương án (cặp LT và BT thì so cả cặp). Lớp còn nhiều chỗ nhất đứng đầu, lớp còn lại hiện ở "Hết thì lấy". Chỗ của phương án là tổng chỗ các lớp trong đó. Chỗ của lớp LT là tổng chỗ các lớp BT của nó, vì trường không ghi sĩ số lớp LT.
- Tiêu chí so từ điển: tiêu chí trên luôn thắng tiêu chí dưới. Chỉ số tính riêng cho từng tuần và thứ rồi cộng cả kỳ. Tiêu chí có nhiều chỉ số thì tối ưu lần lượt.
- 8 tiêu chí gốc: (1) số buổi vào học 06:45; (2) số ngày học T7, CN; (3) khung 17:00-19:00, số ngày rồi số phút; (4) khung 15:00-17:00, tương tự; (5) số ngày phải đi học; (6) số ngày có lớp tan đúng 11:45 và lớp vào đúng 12:30, hiểu theo nghĩa đen; (7) T2 và T6: số ngày học, số phút học, số phút chờ từ lúc tan tới 18:00; (8) số phút trống giữa hai lớp liền nhau trong cùng buổi sáng hoặc cùng buổi chiều.
- Tiêu chí tự thêm, mặc định không có: "Chắc chỗ" (số lớp còn ít hơn ngưỡng, tính theo tổng chỗ của phương án); "Ít buổi đến trường" (sáng tính tới 12:00, sau đó là chiều); "Học chung với bạn" (số lớp không trùng lớp của bạn, trong những môn bạn đó cũng học); "Ít đổi tòa nhà" (số lần hai lớp liền nhau ở hai tòa khác nhau); "Không học liền quá N tiếng" (số ngày vượt, rồi tổng số phút vượt); "Số môn mỗi ngày" (ngày có lớp mà ít hơn mức thấp hoặc nhiều hơn mức cao là ngoài mức: số ngày, rồi tổng số môn lệch; để trống mức nào thì không xét mức đó; một môn có hai lớp trong ngày là một môn).
- "Liền nhau" là cách nhau không quá 30 phút (`LIEN`). Tòa nhà là phần trước dấu gạch đầu tiên của tên phòng, "SVD1/2/3" là một chỗ. Phòng trống hoặc online thì không tính là đổi tòa.
- Lớp dự phòng: giả sử lớp đang chọn hết chỗ, giữ nguyên các lớp đã tích và đã đăng ký rồi tính lại. Chuỗi dài tối đa 3 lớp. Hết lớp của thầy cô bắt buộc thì mới bỏ yêu cầu thầy cô của riêng môn đó và phải nói rõ. Bấm "Hết chỗ" phải ra đúng lớp dự phòng đang ghi. Người đã chọn trước đó nằm ở `thayCu`, bỏ dấu hết chỗ thì trả lại.
- Trong một phần của môn, thứ tự giữ là: lớp đã đăng ký, lớp ghim, lớp đang chờ, giờ đã chọn (`khung`). Chờ nhiều lớp của cùng một phần thì có một lớp trong đó là được. Lớp đã đăng ký không xét gì nữa. Lớp đang chờ chỉ được bỏ qua số chỗ, vẫn phải qua Lọc lớp, giờ bận và dấu hết chỗ.
- "Đang chờ chỗ" là lớp chưa đăng ký, đã đầy theo số hiện có, và người dùng cho chờ. Lớp này nằm riêng, không có trong "Chép hết mã", không giữ chân bước gửi ở màn hình đăng ký nhanh. Gửi rồi mà trường báo hết thì quay lại chờ tiếp, không thành "hết chỗ".
- "Thôi chờ" cũng phải ra đúng lớp dự phòng đang ghi. Lớp dự phòng luôn là lớp còn chỗ (`thoiCho`).
- "Vẫn hết chỗ" (`vanHet`) nhớ sĩ số và giờ của số lúc bấm. Trang coi lớp là đầy cho tới khi file có số khác hoặc giờ mới hơn.
- Bảng buổi nghỉ là giờ bận: sáng tới 12:00, chiều 12:00 đến 17:40, tối từ 17:50.
- Thầy cô bắt buộc chỉ xét ở lớp chính, lớp TN chọn tự do. Người có lớp LT+BT thì không tính lớp LT của người đó.
- Các TKB tốt ngang nhau gom theo khung giờ, xếp từ dễ đến khó đăng ký: so môn còn ít chỗ nhất trước. Danh sách đăng ký: lớp còn từ 5 chỗ trở xuống lên đầu, rồi tới lớp ước tính đầy sớm nhất, chưa đủ số liệu thì theo số chỗ còn. Các lớp cùng môn đứng cạnh nhau, TN trước lớp chính vì trang của trường bắt tích TN trước.
- Lớp trường chưa mở đăng ký vẫn xếp như lớp thường và hiện ghi chú của trường. Người dùng tự bỏ được ở "Lọc lớp".
- "Lọc lớp" luôn liệt kê mọi chương trình có trong dữ liệu của kỳ, kể cả chương trình không có lớp nào của môn đã thêm. Mặc định chỉ tích CT CHUẨN.
- Tốc độ đầy lớp (`js/nhip.js`) suy từ các lần sĩ số đổi, luôn phải ghi là ước tính.
- Đang ở màn hình đăng ký nhanh mà có số mới thì chỉ báo, đợi người dùng bấm N mới đổi.
- Lớp ghim không còn dùng được thì bỏ qua và báo ngay trên trang, không im lặng đổi.
- Quá nhiều tổ hợp thì trả về TKB tốt nhất tìm được với `chac: false`, và trang phải nói rõ là chưa chắc tốt nhất.

## Chỗ file của trường khác file FRC (thấy trong file thật kỳ 20262)
- Trường không có cột Giảng_viên, Khóa, Lớp_đầy. FRC không có cột "Chú ý".
- Trường ghi "Huỷ lớp", "ĐA", "ĐATN". FRC ghi "Hủy lớp", "DA", "DATN".
- Trường cắt cột Tuần ở 30 ký tự, để lại dấu phẩy cuối. Trang nhận ra và bù bằng tuần trong file FRC.
- Cả hai có đoạn tuần ngược như "39-30", hiểu là "29-30". Cách sửa này đã khớp với mọi lớp khi so hai file.
- Trường ghi ELITECH cho cả lớp tài năng, Việt Nhật, PFIEV, Việt Pháp, còn FRC tách riêng. Ngược lại FRC ghi CT CHUẨN cho cả lớp KSCSDT. Nên bên nào ghi khác CT CHUẨN thì lấy bên đó, cả hai cùng khác thì lấy theo FRC.
- FRC ghi giờ cập nhật riêng cho từng lớp. Khi ghép, xét từng lớp, bên nào mới hơn thì lấy lịch, phòng, trạng thái, sĩ số theo bên đó.
- Link FRC đọc dạng CSV của Google (`gviz`): các dòng tiêu đề bị dồn vào tên cột, ngày ghi kiểu tháng/ngày/năm, vài dòng có ngày rỗng thành "1/1/70". So với file Excel cùng lúc thì khớp cả 9.750 lớp.
- Link SharePoint thêm `?download=1` thì trả về file, có `Last-Modified` và `ETag` để biết file có đổi không. File không ghi ngày của từng tuần học, nên muốn xuất lịch người dùng phải tự điền thứ Hai của tuần đầu.
- Giờ số của file trường là giờ lưu file, nhưng không muộn hơn ngày ghi ở dòng tiêu đề, vì mở ra bấm lưu lại sẽ làm giờ lưu mới lên.

## Khi sửa trang
1. `bash kiem-tra/chay.sh` phải kết thúc bằng "TẤT CẢ ĐỀU ĐÚNG" (khoảng một phút rưỡi, tự tạo dữ liệu giả). Sửa một phần giao diện thì chạy riêng phần đó cho nhanh: `PHAN="nhanh link" python3 kiem-tra/trang.py`. Có file TKB thật thì đưa thêm: `bash kiem-tra/chay.sh frc.xlsx`. Sửa `js/giai.js` thì nhất định phải chạy.
2. `python3 kiem-tra/doi-ban.py` để đổi số bản và gói lại tiện ích, nếu không trình duyệt có thể dùng lẫn file cũ với file mới. Sửa tiện ích thì tăng `version` trong `tien-ich/manifest.json`, và người dùng phải tải lại tiện ích.
3. Commit, đẩy lên `main`, đợi trang đổi bản rồi chạy `python3 kiem-tra/trang.py https://flan2108.github.io/xep-tkb/`.

Bấm gì thì cột trái đổi ngay, còn lịch cũ vẫn nằm trên màn hình tới khi tính xong (`tinh` trong `js/app.js`), nên trong lúc đó bấm vào lịch cũ vẫn phải chạy được. Đặt tên class mới thì tìm xem chỗ khác đã dùng tên đó chưa, `moi` và `hep` từng bị trùng làm hỏng giao diện.

Đổi dạng cài đặt lưu trên máy người dùng thì sửa cả `sachCD` trong `js/app.js`: cài đặt cũ, link cũ và file lưu cũ vẫn phải mở được. Mọi thứ lấy từ file hay link phải qua `sachCD`, `sachFile` và `esc` trước khi hiện ra.

## Sang kỳ mới
Thường không phải sửa mã. Trang báo thiếu cột nghĩa là trường đổi tên cột, khi đó thêm tên mới vào `COT` trong `js/du-lieu.js`.
