"""Thử tiện ích Chrome (tien-ich/) trên trang thật của mình và một máy chủ SharePoint giả, cả hai chạy trên máy này: python3 tien-ich.py
Tên miền được trỏ về máy này nên không có gì đi ra mạng."""
import asyncio, http.server, os, ssl, subprocess, sys, tempfile, threading, zipfile
from playwright.async_api import async_playwright

GOC = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); RA = os.path.join(GOC, "kiem-tra", "file"); TRANG = "https://flan2108.github.io/xep-tkb/"; CONG = 8444
LINK = "https://husteduvn-my.sharepoint.com/:x:/g/personal/thu/abc?e=XyZ"
sai, hoi, dau = 0, [], ["Thu, 24 Dec 2026 07:40:25 GMT"]


def ok(ten, dung, them=""):
    global sai
    sai += not dung; print(("  đúng " if dung else "  SAI  ") + ten + (f"  [{them}]" if not dung and them != "" else ""))


class May(http.server.SimpleHTTPRequestHandler):
    def __init__(s, *a, **k): super().__init__(*a, directory=GOC, **k)
    def log_message(s, *a): pass
    def do_HEAD(s): s.tra(False)
    def do_GET(s): s.tra(True)

    def tra(s, than):
        if s.headers["Host"].startswith("flan2108"):
            if not s.path.startswith("/xep-tkb/"): return s.send_error(404)
            s.path = s.path[8:]; return super().do_GET() if than else super().do_HEAD()
        if s.path == "/dang-nhap":                                        # như SharePoint sau khi đăng nhập HUST
            s.send_response(200); s.send_header("Set-Cookie", "FedAuth=thu; Path=/; Secure; HttpOnly; SameSite=None"); s.send_header("Content-Length", "2"); s.end_headers(); return s.wfile.write(b"ok") if than else None
        hoi.append((s.command, s.path))
        if "FedAuth=thu" not in (s.headers["Cookie"] or ""):
            s.send_response(302); s.send_header("Location", "https://login.microsoftonline.com/common/oauth2/authorize"); s.send_header("Content-Length", "0"); return s.end_headers()
        b = open(os.path.join(RA, "truong-moi.xlsx"), "rb").read(); s.send_response(200); s.send_header("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"); s.send_header("Last-Modified", dau[0]); s.send_header("Content-Length", str(len(b))); s.end_headers()
        if than: s.wfile.write(b)


async def main():
    tam = tempfile.mkdtemp(); khoa, giay = os.path.join(tam, "k.pem"), os.path.join(tam, "c.pem")
    subprocess.run(["openssl", "req", "-x509", "-newkey", "rsa:2048", "-nodes", "-days", "2", "-subj", "/CN=thu", "-keyout", khoa, "-out", giay], check=True, capture_output=True)
    may = http.server.ThreadingHTTPServer(("127.0.0.1", CONG), May); c = ssl.SSLContext(ssl.PROTOCOL_TLS_SERVER); c.load_cert_chain(giay, khoa); may.socket = c.wrap_socket(may.socket, server_side=True); threading.Thread(target=may.serve_forever, daemon=True).start()
    ti = os.path.join(tam, "xep-tkb-tien-ich"); z = zipfile.ZipFile(os.path.join(GOC, "tien-ich", "xep-tkb-tien-ich.zip")); z.extractall(ti)            # cài từ đúng file người dùng tải về
    ok("file zip giải nén ra là có manifest.json ngay, nội dung khớp mã nguồn", "manifest.json" in z.namelist() and all("/" not in f and z.read(f) == open(os.path.join(GOC, "tien-ich", f), "rb").read() for f in z.namelist()), z.namelist())
    async with async_playwright() as p:
        b = await p.chromium.launch_persistent_context(os.path.join(tam, "ho-so"), executable_path=os.environ.get("CHROME", "/usr/bin/google-chrome"), headless=False, ignore_https_errors=True, viewport={"width": 1440, "height": 900}, args=[
            "--headless=new", "--no-sandbox", "--no-proxy-server", "--ignore-certificate-errors", f"--disable-extensions-except={ti}", f"--load-extension={ti}",
            f"--host-resolver-rules=MAP flan2108.github.io:443 127.0.0.1:{CONG}, MAP husteduvn-my.sharepoint.com:443 127.0.0.1:{CONG}, MAP * ~NOTFOUND, EXCLUDE 127.0.0.1"])
        g = await b.new_page(); g.set_default_timeout(15000); await g.goto(TRANG); await g.wait_for_function("window.TRANG"); ok("trang nhận ra tiện ích", await g.evaluate("NGUON.coTienIch()") == "1.0")
        tt = "document.querySelector('#ttTruong').textContent"; await g.click("#batdau [data-nap]"); await g.fill("#lTruong", LINK); await g.click("#fTruong button"); await g.wait_for_function(tt + ".includes('Chưa lấy được')"); ok("chưa đăng nhập HUST: nói cần đăng nhập", "Chrome chưa đăng nhập" in await g.evaluate(tt), await g.evaluate(tt)); ok("đã có tiện ích thì không chỉ cách cài nữa", not await g.is_visible("#caiTienIch"))
        h = await b.new_page(); await h.goto("https://husteduvn-my.sharepoint.com/dang-nhap"); await h.close(); hoi.clear()
        await g.click("#bCapNhat"); await g.wait_for_function("TRANG.DL"); ok("đăng nhập rồi thì lấy được file", await g.evaluate("TRANG.ky === '20262' && TRANG.DL.lop.length > 100")); ok("chỉ hỏi đúng file trong link, kiểu chỉ đọc", hoi == [("HEAD", "/:x:/g/personal/thu/abc?download=1"), ("GET", "/:x:/g/personal/thu/abc?download=1")], hoi)
        hoi.clear(); lai = "TRANG.nguon.truong.luc = 0; document.dispatchEvent(new Event('visibilitychange'))"; await g.wait_for_timeout(500); await g.evaluate(lai); await g.wait_for_function("TRANG.nguon.truong.luc > 0"); ok("file chưa đổi thì không tải lại", [x[0] for x in hoi] == ["HEAD"], hoi)
        dau[0] = "Fri, 25 Dec 2026 01:00:00 GMT"; hoi.clear(); await g.wait_for_timeout(300); await g.evaluate(lai); await g.wait_for_function("TRANG.nguon.truong.luc > 0"); ok("file đổi thì tải bản mới", [x[0] for x in hoi] == ["HEAD", "GET"], hoi)
        hoi.clear(); la = await g.evaluate("""async () => { const thu = link => new Promise(x => { const id = 'thu' + Math.random(); addEventListener('message', e => { if (e.data?.xepTKB === 'dap' && e.data.id === id) x(e.data.ma || 'duoc'); }); postMessage({ xepTKB: 'hoi', id, viec: 'tai', link }, location.origin); });
            return [await thu('https://husteduvn-my.sharepoint.com/:x:/../_api/web'), await thu('https://example.com/:x:/a'), await thu('https://e.hust.edu.vn/dktc/'), await thu('https://husteduvn-my.sharepoint.com/personal/a/b')]; }"""); ok("link khác thì tiện ích từ chối", la == ["link"] * 4 and not hoi, (la, hoi))
        await b.close()
    may.shutdown()

asyncio.run(main()); print(f"5. Tiện ích Chrome: {'ổn' if not sai else f'{sai} chỗ sai'}"); sys.exit(1 if sai else 0)
