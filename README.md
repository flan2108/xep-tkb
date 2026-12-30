# Xếp TKB

Trang xếp thời khóa biểu cho sinh viên Đại học Bách khoa Hà Nội: https://flan2108.github.io/xep-tkb/

Dán link hoặc thả file TKB của kỳ, chọn môn, thầy cô và giờ muốn tránh. Trang xét mọi cách ghép lớp, giữ những TKB tốt nhất theo thứ tự ưu tiên bạn đặt, rồi xếp danh sách lớp cần đăng ký trước.

Trang đi theo ba bước **Chọn môn**, **Ưu tiên**, **Đăng ký** ở cột bên trái, lịch luôn nằm bên phải. Bấm vào một lớp trên lịch để xem mã, số chỗ và đổi lớp.

Đến giờ đăng ký thì bấm **Bắt đầu đăng ký** ở bước 3: trang chép sẵn từng mã lớp, bạn dán vào trang của trường và tích. Lớp nào hết chỗ thì đã có lớp dự phòng tính từ trước, không có lớp nào thay được thì có ô đỏ báo sẵn. Trang không động gì tới trang đăng ký của trường.

| Phím ở màn hình đăng ký nhanh | Việc |
|---|---|
| Enter | Đã tích lớp này, chép mã tiếp theo |
| X | Hết chỗ, chép mã lớp thay thế. Lớp bạn đang chờ mà vẫn hết thì chờ tiếp và sang lớp sau |
| S | Để sau |
| C | Chép lại |
| Z | Hoàn tác |
| Esc | Về trang chính |

## Lớp đã đăng ký và lớp đang chờ chỗ

- **Đã đăng ký được:** bấm **Nhập lớp đã đăng ký** ở bước Chọn môn hoặc bước Đăng ký rồi dán mã, hoặc dán nguyên bảng lớp chép từ trang của trường. Trang giữ các lớp đó trong mọi TKB dù đã đầy, môn nào còn thiếu thì tự thêm.
- **Chờ người hủy, lớp nào của môn cũng được:** bấm **⋯** ở môn đó, tích **Xếp cả lớp đã hết chỗ**.
- **Chờ đúng một lớp:** sang bước Ưu tiên, mở **Ghim, loại hoặc chờ một lớp**, gõ mã rồi bấm **Chờ chỗ**.

Lớp đang chờ nằm riêng ở mục **Đang chờ chỗ**, kèm lớp thay thế nếu chờ không được. Khi số mới cho thấy lớp có chỗ lại, trang báo ngay trên đầu kèm nút chép mã. Số trên trang lấy từ file TKB nên có thể muộn hơn trang đăng ký của trường.

## Đặt lại và sắp màn hình

- Mục nào đã chỉnh thì có nút **Đặt lại**, đưa riêng mục đó về như lúc mới mở trang. Bấm nhầm thì bấm **Hoàn tác**.
- Kéo vạch giữa hai cột để chỉnh độ rộng, bấm đúp vào vạch thì về như cũ. Hai mũi tên trên vạch ẩn bớt một cột, bấm vào dải hẹp ở chỗ đó thì cột hiện lại. Trang nhớ cách sắp này trên máy bạn.

## Dùng cho kỳ mới

1. Mở trang, dán link TKB của kỳ mới hoặc thả file `.xlsx`: của trường, của FRC, hoặc cả hai. File FRC có thêm tên thầy cô.
2. Trang tự nhận ra kỳ mới, giữ lại thứ tự ưu tiên và giờ bận của kỳ trước.
3. Thêm môn, chọn thầy cô. Hay học theo một khung thì lưu lại ở **Bộ môn đã lưu**.

Không phải sửa gì trong mã nguồn khi sang kỳ mới, miễn là file vẫn có các cột: `Mã_lớp`, `Mã_lớp_kèm`, `Mã_HP`, `Tên_HP`, `Loại_lớp`, `Thứ`, `Thời_gian`, `Tuần`, `SLĐK`, `SL_Max`.

## Link TKB tự cập nhật

- **FRC (Google Sheets):** trang tự đọc, mười phút xem lại một lần.
- **Trường (SharePoint):** phải đăng nhập tài khoản HUST mới xem được, nên cần cài tiện ích Chrome nhỏ trong `tien-ich/`. Trang có nút tải và chỉ cách cài. Tiện ích chỉ đọc đúng file trong link, và không có quyền gì trên trang đăng ký học phần. Trang hỏi mỗi phút một lần xem file có đổi không, có đổi mới tải về.
- Trang chỉ hỏi khi đang hiện trên màn hình. Muốn hỏi ngay thì bấm vào dòng giờ sĩ số ở góc phải, rồi bấm **Cập nhật ngay**.
- Không có link vẫn dùng được như cũ bằng cách thả file.

## Dữ liệu nằm ở đâu

- Trang chỉ gồm file tĩnh, không có máy chủ. File TKB được đọc và cất ngay trên trình duyệt của từng người.
- Cài đặt môn học, link TKB, bộ môn đã lưu, lớp đã đăng ký, lớp đang chờ, lớp hết chỗ cũng nằm trên máy của từng người. Muốn mang sang máy khác thì bấm **⋯** ở góc phải, chọn **Chia sẻ hoặc lưu ra file**.
- Repo này không chứa dữ liệu lớp học.

## Các file

| File | Việc |
|---|---|
| `index.html`, `css/trang.css` | Giao diện |
| `js/app.js` | Thao tác trên trang |
| `js/nhanh.js` | Màn hình đăng ký nhanh |
| `js/giai.js` | Ghép lớp và tìm TKB tốt nhất |
| `js/du-lieu.js` | Đọc file `.xlsx` và CSV, ghép file trường với file FRC |
| `js/nguon.js` | Lấy TKB từ link |
| `js/nhip.js` | Đoán lớp nào đầy nhanh |
| `js/lich-ics.js` | Tạo file lịch cho Google Calendar |
| `js/tho.js` | Chạy phần tính ở nền để trang không bị đứng |
| `tien-ich/` | Tiện ích Chrome lấy file của trường. File `.zip` do `doi-ban.py` gói |
| `sw.js` | Giữ một bản trên máy để mở được khi mất mạng |
| `kiem-tra/` | Bộ kiểm tra, chạy bằng `bash kiem-tra/chay.sh`, dùng dữ liệu giả tự tạo |
| `CLAUDE.md` | Quy tắc tính và ghi chú cho lần sửa sau |

Phông chữ Be Vietnam Pro dùng theo giấy phép OFL (`font/OFL.txt`).
