"""Đổi số bản ?v= trong index.html theo nội dung file, để trình duyệt không dùng lẫn file cũ với file mới. Chạy trước mỗi lần đẩy lên."""
import glob, hashlib, os, re
GOC = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); p = os.path.join(GOC, "index.html"); s = open(p, encoding="utf-8").read(); h = hashlib.sha256(re.sub(r"\?v=\w+", "?v=0", s).encode())
for f in sorted(glob.glob(os.path.join(GOC, "js", "*.js")) + glob.glob(os.path.join(GOC, "css", "*.css"))): h.update(open(f, "rb").read())
moi, n = re.subn(r"\?v=\w+", "?v=" + h.hexdigest()[:10], s); can = len(re.findall(r'(?:src|href)="(?:js|css)/', s)); assert n == can, f"index.html có {n} chỗ ghi ?v= mà gọi {can} file js, css"
open(p, "w", encoding="utf-8").write(moi); print("bản", h.hexdigest()[:10], "(không đổi)" if moi == s else "")
