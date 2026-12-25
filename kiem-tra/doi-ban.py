"""Đổi số bản ?v= trong index.html theo nội dung file, để trình duyệt không dùng lẫn file cũ với file mới, và gói lại tiện ích Chrome. Chạy trước mỗi lần đẩy lên."""
import glob, hashlib, os, re, zipfile
GOC = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); p = os.path.join(GOC, "index.html"); s = open(p, encoding="utf-8").read(); h = hashlib.sha256(re.sub(r"\?v=\w+", "?v=0", s).encode())
for f in sorted(glob.glob(os.path.join(GOC, "js", "*.js")) + glob.glob(os.path.join(GOC, "css", "*.css"))): h.update(open(f, "rb").read())
moi, n = re.subn(r"\?v=\w+", "?v=" + h.hexdigest()[:10], s); can = len(re.findall(r'(?:src|href)="(?:js|css)/', s)); assert n == can, f"index.html có {n} chỗ ghi ?v= mà gọi {can} file js, css"
# gói tiện ích Chrome để tải từ trang. File nằm ngay ở gốc zip, vì Windows giải nén đã tự tạo thư mục, lồng thêm một lớp là Chrome không thấy manifest.json; ngày cố định nên không sửa gì thì file zip không đổi
TI = os.path.join(GOC, "tien-ich")
with zipfile.ZipFile(os.path.join(TI, "xep-tkb-tien-ich.zip"), "w", zipfile.ZIP_DEFLATED) as z:
    for f in ("manifest.json", "nen.js", "cau-noi.js", "icon-128.png"): z.writestr(zipfile.ZipInfo(f, (2026, 1, 1, 0, 0, 0)), open(os.path.join(TI, f), "rb").read(), zipfile.ZIP_DEFLATED)
open(p, "w", encoding="utf-8").write(moi); print("bản", h.hexdigest()[:10], "(không đổi)" if moi == s else "")
