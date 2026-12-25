# Xếp TKB

Trang xếp thời khóa biểu cho sinh viên Đại học Bách khoa Hà Nội: https://flan2108.github.io/xep-tkb/

Thả file TKB của kỳ vào, chọn môn, thầy cô và giờ muốn tránh. Trang xét mọi cách ghép lớp, giữ những TKB tốt nhất theo thứ tự ưu tiên bạn đặt, rồi xếp danh sách lớp cần đăng ký trước.

## Dùng cho kỳ mới

1. Tải file TKB của kỳ mới (`.xlsx`): file của trường, file của FRC, hoặc cả hai. File FRC có thêm tên thầy cô.
2. Mở trang, thả file vào. Trang tự nhận ra kỳ mới, giữ lại thứ tự ưu tiên và giờ bận của kỳ trước.
3. Thêm môn, chọn thầy cô.

Không phải sửa gì trong mã nguồn khi sang kỳ mới, miễn là file vẫn có các cột: `Mã_lớp`, `Mã_lớp_kèm`, `Mã_HP`, `Tên_HP`, `Loại_lớp`, `Thứ`, `Thời_gian`, `Tuần`, `SLĐK`, `SL_Max`.

## Dữ liệu nằm ở đâu

- Trang chỉ gồm file tĩnh, không có máy chủ. File TKB được đọc và cất ngay trên trình duyệt của từng người.
- Cài đặt môn học, lớp đã đăng ký, lớp hết chỗ cũng nằm trên máy của từng người. Muốn mang sang máy khác thì dùng nút **Chia sẻ**.
- Repo này không chứa dữ liệu lớp học.

## Các file

| File | Việc |
|---|---|
| `index.html`, `css/trang.css` | Giao diện |
| `js/app.js` | Thao tác trên trang |
| `js/giai.js` | Ghép lớp và tìm TKB tốt nhất |
| `js/du-lieu.js` | Đọc file `.xlsx`, ghép file trường với file FRC |
| `js/tho.js` | Chạy phần tính ở nền để trang không bị đứng |
| `js/mau.js` | Bộ môn có sẵn cho từng kỳ |
| `sw.js` | Giữ một bản trên máy để mở được khi mất mạng |
| `kiem-tra/` | Bộ kiểm tra, chạy bằng `bash kiem-tra/chay.sh`, dùng dữ liệu giả tự tạo |
| `CLAUDE.md` | Quy tắc tính và ghi chú cho lần sửa sau |

Phông chữ Be Vietnam Pro dùng theo giấy phép OFL (`font/OFL.txt`).
