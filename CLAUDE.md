# Xếp TKB: ghi chú cho Claude

Trang tĩnh xếp thời khóa biểu Đại học Bách khoa Hà Nội, chạy ở https://flan2108.github.io/xep-tkb/ từ nhánh `main`, thư mục gốc. Đẩy lên `main` là trang tự đổi sau một hai phút. Các file và cách dùng xem ở `README.md`.

## Chủ trang đã chốt
- Dùng cho mọi kỳ, cho chủ trang và bạn bè có link. Mỗi người tự chọn môn, lựa chọn nằm trên máy người đó.
- Dữ liệu lớp chỉ vào trang bằng cách thả file bằng tay. Không cho trang tự tải file ở đâu về.
- Mục tiêu là đặt được lịch đúng ý: môn, nhóm tự chọn, thầy cô, giờ bận, thứ tự ưu tiên đều chỉnh được ngay trên trang.

Repo này công khai. Không đưa vào đây file TKB, sĩ số, link file nội bộ của trường hay lựa chọn đăng ký của ai.

## Quy tắc tính
- Hai buổi trùng khi cùng thứ, giờ giao nhau và có ít nhất một tuần chung. Lớp nhiều buổi phải tính đủ mọi buổi, buổi online tính như buổi thường.
- Lớp LT phải đi với đúng một lớp BT hoặc TH có `Mã_lớp_kèm` trỏ về nó. LT+BT đứng riêng. Môn có loại đứng riêng khác (TN, ĐA, TT...) thì học thêm một lớp mỗi loại, trừ khi người dùng bỏ phần đó.
- Các lớp cùng môn, cùng loại, trùng thứ, giờ và tuần gộp thành một phương án (cặp LT và BT thì so cả cặp). Lớp còn nhiều chỗ nhất đứng đầu, lớp còn lại hiện ở "Hết thì lấy". Chỗ của phương án là tổng chỗ các lớp trong đó. Chỗ của lớp LT là tổng chỗ các lớp BT của nó, vì trường không ghi sĩ số lớp LT.
- Tiêu chí so từ điển: tiêu chí trên luôn thắng tiêu chí dưới. Chỉ số tính riêng cho từng tuần và thứ rồi cộng cả kỳ. Tiêu chí có nhiều chỉ số thì tối ưu lần lượt.
- 8 tiêu chí gốc: (1) số buổi vào học 06:45; (2) số ngày học T7, CN; (3) khung 17:00-19:00, số ngày rồi số phút; (4) khung 15:00-17:00, tương tự; (5) số ngày phải đi học; (6) số ngày có lớp tan đúng 11:45 và lớp vào đúng 12:30, hiểu theo nghĩa đen; (7) T2 và T6: số ngày học, số phút học, số phút chờ từ lúc tan tới 18:00; (8) số phút trống giữa hai lớp liền nhau trong cùng buổi sáng hoặc cùng buổi chiều.
- Thầy cô bắt buộc chỉ xét ở lớp chính, lớp TN chọn tự do. Người có lớp LT+BT thì không tính lớp LT của người đó.
- Các TKB tốt ngang nhau gom theo khung giờ, xếp từ dễ đến khó đăng ký: so môn còn ít chỗ nhất trước. Danh sách đăng ký để lớp còn ít chỗ nhất trên cùng.
- Lớp trường chưa mở đăng ký vẫn xếp như lớp thường và hiện ghi chú của trường. Người dùng tự bỏ được ở "Lọc lớp".
- Lớp ghim không còn dùng được thì bỏ qua và báo ngay trên trang, không im lặng đổi.
- Quá nhiều tổ hợp thì trả về TKB tốt nhất tìm được với `chac: false`, và trang phải nói rõ là chưa chắc tốt nhất.

## Chỗ file của trường khác file FRC (thấy trong file thật kỳ 20262)
- Trường không có cột Giảng_viên, Khóa, Lớp_đầy. FRC không có cột "Chú ý".
- Trường ghi "Huỷ lớp", "ĐA", "ĐATN". FRC ghi "Hủy lớp", "DA", "DATN".
- Trường cắt cột Tuần ở 30 ký tự, để lại dấu phẩy cuối. Trang nhận ra và bù bằng tuần trong file FRC.
- Cả hai có đoạn tuần ngược như "39-30", hiểu là "29-30". Cách sửa này đã khớp với mọi lớp khi so hai file.
- Trường ghi ELITECH cho cả lớp tài năng, Việt Nhật, PFIEV, Việt Pháp, còn FRC tách riêng, nên có FRC thì lấy chương trình theo FRC.
- FRC ghi giờ cập nhật riêng cho từng lớp. Khi ghép, xét từng lớp, bên nào mới hơn thì lấy lịch, phòng, trạng thái, sĩ số theo bên đó.
- Giờ số của file trường là giờ lưu file, nhưng không muộn hơn ngày ghi ở dòng tiêu đề, vì mở ra bấm lưu lại sẽ làm giờ lưu mới lên.

## Khi sửa trang
1. `bash kiem-tra/chay.sh` phải kết thúc bằng "TẤT CẢ ĐỀU ĐÚNG" (khoảng một phút, tự tạo dữ liệu giả). Có file TKB thật thì đưa thêm: `bash kiem-tra/chay.sh frc.xlsx`. Sửa `js/giai.js` thì nhất định phải chạy.
2. `python3 kiem-tra/doi-ban.py` để đổi số bản, nếu không trình duyệt có thể dùng lẫn file cũ với file mới.
3. Commit, đẩy lên `main`, đợi trang đổi bản rồi chạy `python3 kiem-tra/trang.py https://flan2108.github.io/xep-tkb/`.

Đổi dạng cài đặt lưu trên máy người dùng thì sửa cả `sachCD` trong `js/app.js`: cài đặt cũ, link cũ và file lưu cũ vẫn phải mở được. Mọi thứ lấy từ file hay link phải qua `sachCD`, `sachFile` và `esc` trước khi hiện ra.

## Sang kỳ mới
Thường không phải sửa mã. Trang báo thiếu cột nghĩa là trường đổi tên cột, khi đó thêm tên mới vào `COT` trong `js/du-lieu.js`. Muốn có bộ môn sẵn cho kỳ đó thì thêm một mục vào `js/mau.js`.
