"""Bấm thử mọi nút của trang trong Chrome thật: python3 trang.py [địa chỉ] (mặc định http://localhost:8123/).
Cần: pip install playwright, và Google Chrome (đổi đường dẫn bằng biến CHROME nếu cần).
Các phần chạy cùng lúc, mỗi phần một cửa sổ riêng. Chỉ chạy vài phần: PHAN="nhanh link" python3 trang.py"""
import asyncio, base64, datetime, json, os, re, sys, tempfile, traceback
from playwright.async_api import async_playwright

URL = sys.argv[1] if len(sys.argv) > 1 else "http://localhost:8123/"
RA = os.path.join(os.path.dirname(os.path.abspath(__file__)), "file"); F = lambda t: os.path.join(RA, t)
CHEP = ["clipboard-read", "clipboard-write"]
BO = {"ten": "Thử", "ky": "20262", "nhom": [{"id": "tc", "ten": "Thể chất", "chon": 2}, {"id": "ct", "ten": "Chính trị", "chon": 1}], "mon": [
    {"ma": "IT2030", "thay": ["Thầy Riêng Một"]}, {"ma": "IT3040", "thay": ["Cô Riêng Hai"]}, {"ma": "IT3070", "thay": ["Thầy Riêng Ba"]}, {"ma": "IT3080", "thay": ["Cô Riêng Bốn"]}, {"ma": "IT3190"}, {"ma": "MI1131", "thay": ["Thầy Riêng Năm"]},
    {"ma": "PE2101", "nhom": "tc"}, {"ma": "PE2201", "nhom": "tc"}, {"ma": "PE2501", "nhom": "tc"}, {"ma": "SSH1141", "nhom": "ct"}, {"ma": "SSH1131", "nhom": "ct"}]}
LINK_FRC = "https://docs.google.com/spreadsheets/d/abcdefghijklmnopqrstuvwxyz0123456789/edit?gid=12#gid=12"
LINK_TRUONG = "https://husteduvn-my.sharepoint.com/:x:/g/personal/thu/abc?e=1"
DEM = "u => TRANG.xem.ds.map(u => ({ comp: u.comp, ma: u.lop[0].at(-1), chu: u.chu }))"
sai, loi_js, trinh_duyet = 0, [], None


class Trang:
    """Một cửa sổ, kèm các thao tác hay dùng. Kết quả gom lại in một lần để các phần không lẫn dòng."""
    def __init__(s, ten): s.ten, s.in_ra, s.g = ten, [f"-- {ten}"], None

    def ok(s, ten, dung, them=""):
        global sai
        sai += not dung; s.in_ra.append(("  đúng " if dung else "  SAI  ") + ten + (f"  [{them}]" if not dung and them != "" else ""))

    async def mo(s, url=URL, dau=None, chan=None, **k):
        c = await trinh_duyet.new_context(**{"viewport": {"width": 1440, "height": 1000}, "locale": "vi-VN", "timezone_id": "Asia/Saigon", "permissions": CHEP, **k})
        if chan: await c.route(*chan)
        g = s.g = await c.new_page(); g.set_default_timeout(20000); s.J = g.evaluate
        g.on("pageerror", lambda e: loi_js.append(f"{s.ten}: {e}")); g.on("console", lambda m: loi_js.append(f"{s.ten}: {m.text}") if m.type == "error" and "ERR_FAILED" not in m.text else None)
        # các cửa sổ dùng chung một bộ nhớ tạm, nên mỗi trang tự ghi lại mã nó vừa chép
        await g.add_init_script("const ghi = navigator.clipboard?.writeText.bind(navigator.clipboard); if (ghi) navigator.clipboard.writeText = async t => { await ghi(t); window.__chep = t; };")
        if dau: await g.add_init_script(dau)
        await g.goto(url); await g.wait_for_function("window.TRANG"); await g.wait_for_timeout(300); return g

    async def bam(s, *chon, cho=350):
        for c in chon: await s.g.click(c); await s.g.wait_for_timeout(cho)

    async def tha(s, *f):
        await s.g.set_input_files("#batdau .oFile" if await s.J("!TRANG.DL") else "#dNap .oFile", [x if x.startswith("/") else F(x) for x in f])
        await s.g.wait_for_function("![...document.querySelectorAll('.loi')].some(x => x.textContent.startsWith('Đang đọc'))", timeout=60000); await s.g.wait_for_timeout(700)

    async def dung_bo(s):
        await s.J("k => localStorage.setItem('xep-tkb:bo', JSON.stringify([k]))", BO); await s.J("document.querySelector('#bBo').click()"); await s.g.click('[data-dung="0"]')
        await s.g.wait_for_function("TRANG.kq"); await s.g.wait_for_timeout(400)

    async def du_phong(s): await s.g.wait_for_function("TRANG.xem.ds.every(u => TRANG.duPhong.has(u.comp))", timeout=30000)
    async def lop(s, k): return await s.J("k => { const u = TRANG.xem.ds.find(u => u.comp === k); return u && { ma: u.lop[0].at(-1), chu: u.chu, xong: u.xong }; }", k)
    async def tong(s): return await s.J("TRANG.kq.ok ? TRANG.kq.tong : 0")
    async def mo_the(s, k): await s.J("k => { document.querySelector(`#ds [data-comp='${k}']`).open = true; }", k); await s.g.wait_for_timeout(60)
    async def ghi_nho(s): return await s.J("window.__chep")
    async def chu(s, c): return await s.g.inner_text(c)


async def thao_tac(t):
    g = await t.mo(accept_downloads=True); ok, bam, J, lop, tong = t.ok, t.bam, t.J, t.lop, t.tong
    await t.tha("frc.xlsx"); await t.dung_bo(); T = await tong(); n = await J("TRANG.xem.ds.length"); ok("bộ môn xếp được", T > 0, T)
    k = await J("TRANG.xem.ds.find(u => u.lop.length > 1)?.comp"); x = await lop(k); await t.du_phong(); await t.mo_the(k); await bam(f'#ds [data-comp="{k}"] [data-viec=het]', cho=900); y = await lop(k); ok("Hết chỗ: đổi sang lớp cùng giờ", y["ma"] != x["ma"] and y["chu"] == x["chu"], (k, x, y))
    k2 = await J("document.querySelector('#ds .lop').dataset.comp"); await t.mo_the(k2); await bam(f'#ds [data-comp="{k2}"] [data-viec=xong]', cho=700); ok("Đã đăng ký: chuyển xuống dưới", f"1/{n}" in await t.chu("#daXong")); await bam("#bHoan", "#bHoan"); ok("Hoàn tác hai lần về như đầu", await tong() == T and (await lop(k))["ma"] == x["ma"])
    await t.mo_the("IT3040 TN"); await bam('#ds [data-comp="IT3040 TN"] [data-viec=doi]'); await g.wait_for_function("document.querySelector('#tSua').textContent.startsWith('Lớp ít')", timeout=30000); await bam("#dsDoi button:not([disabled]) >> nth=0"); ok("Đổi lớp khác: ghim giờ vừa chọn", "IT3040 TN" in await J("Object.keys(TRANG.cd.khung)") and await tong() > 0); await bam("#bHoan")
    await g.select_option("#gv-IT3070", ""); await g.wait_for_timeout(400); ok("đổi thầy cô ngay trên danh sách", await J("!TRANG.cd.mon.find(m => m.ma === 'IT3070').thay.length") and await tong() > 0); await bam("#bHoan")
    await bam('[data-sua="IT3070"]'); await g.check('#nSua [name=uu][value="1"]'); await bam("#nSua [data-xong]"); ok("thầy cô chỉ ưu tiên: thêm tiêu chí", await J("TRANG.cd.tieuChi[0].loai") == "thay"); await bam("#bHoan")
    m0 = await J("TRANG.cd.mon.length"); await g.fill("#oTim", "giải tích 2"); await g.wait_for_timeout(100); ok("tìm môn theo tên, số thường", "MI1121" in await t.chu("#goi")); await g.fill("#oTim", "ktlt"); await g.wait_for_timeout(100); ok("tìm môn theo chữ viết tắt", "IT3040" in await t.chu("#goi"))
    await g.fill("#oTim", "MI1121, ph1110 em1170"); await g.keyboard.press("Enter"); await g.wait_for_timeout(1500); ok("dán nhiều mã cùng lúc", await J("TRANG.cd.mon.length") == m0 + 3); await bam('[data-sua="EM1170"]', "#nSua [data-bo]"); ok("bỏ một môn", await J("TRANG.cd.mon.length") == m0 + 2); await bam("#bHoan", "#bHoan"); ok("hoàn tác thêm và bỏ môn", await tong() == T)
    await bam("#xuong-t1"); ok("đưa tiêu chí xuống", await J("TRANG.cd.tieuChi[0].id") == "t2"); await bam("#bHoan", "#bat-t4"); ok("tắt một tiêu chí", await J("!TRANG.cd.tieuChi[3].bat")); await bam("#bHoan", '#uutien [data-id="t3"] [data-suatc]'); await g.fill("#tc-den", "20h"); await bam("#nSua [data-xong]"); ok("sửa khung giờ, gõ kiểu 20h", "17:00–20:00" in await t.chu('#uutien [data-id="t3"]')); await bam("#bHoan")
    for loai, o, chu in [("qua", ("#tc-phut", "5"), "quá 5 tiếng"), ("lien", ("#tc-phut", "3"), "liền quá 3 tiếng"), ("cho", ("#tc-nguong", "15"), "15 chỗ"), ("nha", None, "tòa nhà"), ("buoi", None, "buổi đến trường")]:
        await bam("#bThemTC"); await g.select_option("#tcLoai", loai)
        if o: await g.fill(*o)
        await bam("#nSua [data-xong]", cho=700); ok(f"thêm tiêu chí có chữ \"{chu}\"", chu in await t.chu("#uutien li:last-child") and await tong() > 0, await t.chu("#uutien li:last-child")); await bam("#bHoan")
    await bam('[data-nhom="tc"]'); await g.select_option("#nChon", "3"); await bam("#nSua [data-xong]", cho=800); ok("nhóm tự chọn: học cả 3 môn", not await J("TRANG.kq.ok") or await J("TRANG.xem.ds.filter(u => u.hp.startsWith('PE')).length") == 3); await bam("#bHoan")
    d, s, e = await J("(() => { const b = TRANG.xem.ds.find(u => u.hp === 'IT2030').buoi[0]; return [b.d, b.s, b.e]; })()"); h = lambda v: f"{v // 60:02d}{v % 60:02d}"; await g.click(f"#thuBan label:nth-child({d - 1})"); await g.fill("#banTu", h(s)); await g.fill("#banDen", h(e)); await bam("#bThemBan", cho=2500)
    ok("giờ bận trùng lớp duy nhất của thầy cô bắt buộc: báo lý do và cách gỡ", not await J("TRANG.kq.ok") and await g.locator("#sua button").count() > 0, await t.chu("#hong")); await bam("#sua button >> nth=0", cho=700); ok("bấm cách gỡ thì xếp được", await tong() > 0); await bam("#bHoan", "#bHoan")
    await bam("#bTo"); o = await g.locator('.cot[data-d="5"]').bounding_box(); await g.mouse.move(o["x"] + 30, o["y"] + 40); await g.mouse.down(); await g.mouse.move(o["x"] + 30, o["y"] + 200, steps=5); await g.mouse.up(); await g.wait_for_timeout(400); ok("tô giờ bận trên lịch", await J("TRANG.cd.ban.length") == 1); await bam("#bTo", "#bHoan")
    await bam("#dGhim summary"); m = (await lop("IT3040 TN"))["ma"]; await g.fill("#oMa", m); await bam("#fMa [value=ghim]"); ok("ghim lớp theo mã", m in await J("TRANG.cd.ghim") and (await lop("IT3040 TN"))["ma"] == m); await bam("#bHoan", "#dLoc summary"); await g.check("#boChuaMo"); await g.wait_for_timeout(500); ok("bỏ lớp chưa mở đăng ký", await J("!TRANG.kq.ok || TRANG.xem.ds.every(u => u.lop.flat().every(m => !TRANG.LOP[m].chuaMo))")); await bam("#bHoan")
    await bam("#bChep"); ok("chép hết mã", len((await t.ghi_nho()).split()) == await J("TRANG.xem.ds.reduce((s, u) => s + u.lop[0].length, 0)")); await bam("#bChia", "#bLinkBan"); link = await t.ghi_nho(); ok("chép link chia sẻ", "#c=" in link)
    async with g.expect_download() as tai: await g.click("#bLuuFile")
    luu = os.path.join(tempfile.mkdtemp(), "luu.json"); await (await tai.value).save_as(luu); await g.reload(); await g.wait_for_function("window.TRANG?.kq?.ok"); ok("tải lại trang vẫn còn nguyên", await tong() == T)
    await t.mo(viewport={"width": 390, "height": 844}, has_touch=True, is_mobile=True); await t.tha(luu); ok("máy khác: điện thoại mở file lưu", await t.J("TRANG.kq.tong") == T); ok("không tràn ngang trên điện thoại", await t.J("document.documentElement.scrollWidth <= innerWidth"))
    g = await t.mo(link); ok("mở link khi chưa có file: nói cần file kỳ nào", "20262" in await t.chu("#choLink")); await t.tha("frc.xlsx"); ok("thả file xong dùng luôn cài đặt trong link", await t.J("TRANG.kq.tong") == T and "#" not in g.url)


async def nhanh(t):
    g = await t.mo(); ok, bam, J = t.ok, t.bam, t.J
    await t.tha("frc.xlsx"); await t.dung_bo(); await t.du_phong(); n = await J("TRANG.xem.ds.length")
    # lớp dự phòng ghi trên trang phải đúng với kết quả khi bấm Hết chỗ
    lech = []
    for u in await J(DEM):
        dp = await J("k => TRANG.duPhong.get(k)[0]", u["comp"]); await t.mo_the(u["comp"]); await g.click(f'#ds [data-comp="{u["comp"]}"] [data-viec=het]'); await g.wait_for_function("m => !TRANG.kq?.ok || !TRANG.xem.ds.some(u => u.lop.flat().includes(m))", arg=u["ma"]); sau = {x["comp"]: x for x in await J(DEM)} if await J("TRANG.kq.ok") else None
        if (dp is None) != (sau is None) or dp and (sau.get(dp["comp"], {}).get("ma") != dp["ma"]): lech.append((u, dp, sau and sau.get(u["comp"])))
        await bam("#bHoan", cho=100); await t.du_phong()
    ok("lớp dự phòng ghi sẵn khớp với khi bấm Hết chỗ", not lech, lech[:2])
    so = lambda: g.inner_text("#nhanh .so"); await bam("#bNhanh"); ok("mở màn hình nhanh: mã đầu đã được chép", await t.ghi_nho() == await so())
    await bam("#nhanh [data-v=gio]"); await g.fill("#nGio", (datetime.datetime.now(datetime.timezone.utc) + datetime.timedelta(hours=33)).astimezone(datetime.timezone(datetime.timedelta(hours=7))).strftime("%Y-%m-%dT%H:%M")); await g.keyboard.press("Enter"); await g.wait_for_timeout(400); dem = await t.chu("#nhanh .dem"); ok("đếm ngược tới giờ mở", re.search(r"1 ngày 0[89]:\d\d:\d\d", dem), dem)
    thu_tu = []; a = await so()
    for phim in ["Enter", "x", "s", "z", "c"]:
        dp = await J("document.querySelector('#nhanh .dp .ma')?.textContent"); await g.keyboard.press(phim); await g.wait_for_timeout(900); b = await so()
        if phim == "x": ok("X: sang đúng lớp dự phòng đang ghi", b == dp, (dp, b))
        if phim == "z": ok("Z: hoàn tác", b != a)
        ok(f"phím {phim}: mã trên màn hình là mã vừa chép", await t.ghi_nho() == b, (await t.ghi_nho(), b)); a = b
    for _ in range(n + 3):
        if not await g.locator("#nhanh .so").count(): break
        thu_tu.append((await so(), await t.chu("#nhanh h2"), await t.chu("#nhanh .giua p >> nth=0"))); await g.keyboard.press("Enter"); await g.wait_for_timeout(350)
    ok("tích hết thì sang bước gửi", await g.locator("#nhanh [data-kq]").count() == n, thu_tu)
    x = await J("TRANG.xem.ds.find(u => u.hp.startsWith('PE')).lop[0].at(-1)"); await bam(f'#nhanh [data-kq]:has-text("{x}")'); await g.keyboard.press("Enter"); await g.wait_for_timeout(1200); ok("báo một lớp hết chỗ: các lớp kia thành đã đăng ký, lớp này có mã thay", await J("TRANG.xem.ds.filter(u => u.xong).length") == n - 1 and x in await J("TRANG.cd.hetCho") and await so() != x and await t.ghi_nho() == await so())
    await g.keyboard.press("Enter"); await g.wait_for_timeout(500); await g.keyboard.press("Enter"); await g.wait_for_timeout(700); ok("đăng ký đủ thì nói đã đủ", f"đủ {n} lớp" in await t.chu("#nhanh main"), await t.chu("#nhanh main")); await g.keyboard.press("Escape"); await g.wait_for_timeout(300); ok("Esc về trang chính, mọi lớp nằm ở phần đã đăng ký", not await g.is_visible("#nhanh") and f"{n}/{n}" in await t.chu("#daXong"))
    ok("về trang chính vẫn bấm được", not await J("document.querySelector('main').inert")); await g.reload(); await g.wait_for_function("window.TRANG?.kq?.ok"); ok("tải lại trang vẫn nhớ lớp đã đăng ký", await J("TRANG.xem.ds.every(u => u.xong)"))


async def link(t):
    tra = {"sheet": open(F("frc.csv"), encoding="utf-8").read(), "hoi": []}
    async def google(r):
        tra["hoi"].append(r.request.url); await asyncio.sleep(tra.get("cham", 0))
        await (r.fulfill(status=200, content_type="text/csv; charset=utf-8", body=tra["sheet"], headers={"access-control-allow-origin": "*"}) if tra["sheet"] else r.abort())
    # đóng giả tiện ích Chrome: trả lời đúng kiểu tien-ich/cau-noi.js, chỉ khi window.__tienIch được bật
    gia = "window.__truong = null; addEventListener('message', e => { const m = e.data; if (m?.xepTKB !== 'hoi' || !window.__truong) return; (window.__hoi ??= []).push(m.viec); const kq = { chao: { ban: '1.0' }, xem: { dau: window.__truong.dau }, tai: window.__truong }[m.viec]; postMessage(window.__truong.loi && m.viec !== 'chao' ? { xepTKB: 'dap', id: m.id, loi: 'Chrome chưa đăng nhập tài khoản HUST', ma: 'dang-nhap' } : { xepTKB: 'dap', id: m.id, kq }, location.origin); });"
    g = await t.mo(dau=gia, chan=("https://docs.google.com/**", google)); ok, bam, J = t.ok, t.bam, t.J
    await bam("#batdau [data-nap]"); await g.fill("#lFRC", "https://example.com/abc"); await bam("#fFRC button", cho=900); ok("link lạ thì nói rõ", "không phải Google Sheets" in await t.chu("#ttFRC")); await g.fill("#lFRC", LINK_FRC); await g.click("#fFRC button"); await g.wait_for_function("TRANG.DL"); await g.wait_for_timeout(400)
    ok("dán link FRC là có dữ liệu", await J("TRANG.ky") == "20262" and "gid=12" in tra["hoi"][0]); csv_lop = await J("JSON.stringify(TRANG.DL.lop)")
    g2 = Trang("so"); await g2.mo(); await g2.tha("frc.xlsx"); a, b = json.loads(csv_lop), json.loads(await g2.J("JSON.stringify(TRANG.DL.lop)")); bo = lambda l: sorted(json.dumps(x[:13], ensure_ascii=False) for x in l); ok("đọc từ link giống hệt đọc từ file Excel", bo(a) == bo(b), next(((x, y) for x, y in zip(bo(a), bo(b)) if x != y), "")); await g2.g.context.close()
    await t.dung_bo(); T = await t.tong(); dk = "Object.values(TRANG.LOP).reduce((s, c) => s + c.dk, 0)"; d0 = await J(dk); await bam("#nguon", "#bCapNhat", cho=900); ok("chưa có số mới thì nói chưa có", "Chưa có số nào mới hơn" in await t.chu("#tin")); await bam("#dNap [data-dong]")
    den_luot = "TRANG.nguon.frc.luc = TRANG.nguon.truong.luc = 0; document.dispatchEvent(new Event('visibilitychange'))"
    tra["sheet"] = open(F("frc-moi.csv"), encoding="utf-8").read(); await bam("#bNhanh"); await J(den_luot); await g.wait_for_selector("#nhanh .somoi"); ok("đang đăng ký nhanh thì chỉ báo có số mới, chưa đổi", await J(dk) == d0); await g.keyboard.press("n"); await g.wait_for_timeout(1200); ok("bấm N thì dùng số mới", await J(dk) > d0 and not await g.locator("#nhanh .somoi").count()); await g.keyboard.press("Escape")
    tra["sheet"] = open(F("frc.csv"), encoding="utf-8").read().replace('12/24/26 8:05', '12/25/26 9:05'); await g.wait_for_timeout(300); await J("document.querySelector('#tin').click()"); await J(den_luot); await g.wait_for_function("document.querySelector('#tin').textContent.includes('Có số mới')"); ok("trang chính tự đổi khi có số mới", True)
    tra["sheet"] = ""; await J(den_luot); await g.wait_for_function("document.querySelector('#nguon').textContent.includes('Chưa lấy được')"); ok("mất link: báo ở đầu trang, dữ liệu cũ vẫn dùng được", await t.tong() > 0); tra["sheet"] = open(F("frc-moi.csv"), encoding="utf-8").read()
    await bam("#nguon"); await g.fill("#lTruong", LINK_TRUONG); await g.click("#fTruong button"); await g.wait_for_function("document.querySelector('#ttTruong').textContent.includes('chưa cài tiện ích')"); ok("chưa có tiện ích thì chỉ cách cài", await g.is_visible("#caiTienIch"))
    b64 = lambda f: base64.b64encode(open(F(f), "rb").read()).decode(); await J("b => { window.__truong = { dau: 'a', b64: b, loi: true }; }", b64("truong-moi.xlsx")); await bam("#bCapNhat", cho=900); ok("chưa đăng nhập HUST thì nói cần đăng nhập", "đăng nhập HUST" in await t.chu("#ttTruong"), await t.chu("#ttTruong"))
    await J("window.__truong.loi = false"); await g.click("#bCapNhat"); await g.wait_for_function("Object.values(TRANG.LOP).every(c => c.nguon === 'truong')", timeout=40000); ok("tiện ích lấy file trường: số theo trường, thầy cô theo FRC", await J("Object.values(TRANG.LOP).some(c => c.gv)")); await g.wait_for_timeout(500)
    await bam("#bChia", "#bLinkMinh"); l = await t.ghi_nho(); ok("link chia sẻ không kèm link TKB", "sharepoint" not in l and "sharepoint" not in await J("s => { try { return atob(s.split('#c=')[1].replace(/-/g, '+').replace(/_/g, '/')); } catch { return ''; } }", l)); await bam("#dChia [data-dong]")
    await g.reload(); await g.wait_for_function("window.TRANG?.kq?.ok"); ok("tải lại trang vẫn nhớ link", await J("TRANG.nguon.frc.link") == LINK_FRC)
    # link chuyển sang kỳ mới
    tra["sheet"] = tra["sheet"].replace('"20262"', '"20271"'); await J(den_luot); await g.wait_for_function("document.querySelectorAll('#sKy option').length === 2"); ok("link có kỳ mới: thêm kỳ, không tự nhảy khỏi kỳ đang dùng", await J("TRANG.ky") == "20262")
    # bấm Lưu link đúng lúc trang đang tự hỏi: phải đợi rồi nhận, không được lờ đi
    await J("b => { window.__truong = { dau: 'a', b64: b }; }", b64("truong-moi.xlsx")); tra["cham"] = 1.2; await J(den_luot); await J("document.querySelector('#nguon').click()"); await g.fill("#lTruong", LINK_TRUONG + "2"); await g.click("#fTruong button"); await g.wait_for_timeout(300); dang = await J("TRANG.nguon.truong.link"); await g.wait_for_function("TRANG.nguon.truong.link.endsWith('e=12') && TRANG.nguon.truong.luc > 0"); ok("lưu link lúc trang đang tự hỏi thì đợi rồi nhận", dang == LINK_TRUONG); tra["cham"] = 0
    # nhịp hỏi, cho đồng hồ của trang chạy nhanh: trường mỗi phút, FRC mười phút, trang bị che thì thôi
    n = Trang("nhịp"); h = await n.mo(dau=gia, chan=("https://docs.google.com/**", google)); await n.J("l => localStorage.setItem('xep-tkb:nguon', JSON.stringify({ frc: { link: l[0] }, truong: { link: l[1] } }))", [LINK_FRC, LINK_TRUONG])
    await h.add_init_script("window.__truong = " + json.dumps({"dau": "a", "b64": b64("truong-moi.xlsx")})); await h.clock.install(); await h.reload(); await h.wait_for_function("window.TRANG?.nguon.truong.luc && TRANG.nguon.truong.dau === 'a'", timeout=40000)
    async def troi(phut):
        a, b = len(tra["hoi"]), await n.J("__hoi.filter(x => x === 'xem').length")
        for _ in range(phut * 12): await h.clock.run_for(5000)
        await h.wait_for_timeout(200); return await n.J("__hoi.filter(x => x === 'xem').length") - b, len(tra["hoi"]) - a
    r = await troi(11); ok("mười một phút: hỏi trường 10 lần, FRC 1 lần", r in [(10, 1), (11, 1)], r); ok("file trường không đổi thì không tải lại", await n.J("__hoi.filter(x => x === 'tai').length") == 1)
    await n.J("Object.defineProperty(document, 'visibilityState', { value: 'hidden', configurable: true })"); r = await troi(3); ok("trang bị che thì không hỏi", r == (0, 0), r)
    a = await n.J("__hoi.length"); await n.J("delete document.visibilityState; document.dispatchEvent(new Event('visibilitychange'))"); await h.wait_for_timeout(500); ok("mở lại trang thì hỏi ngay", await n.J("__hoi.length") > a); await h.context.close()


async def tuy_chon(t):
    g = await t.mo(accept_downloads=True); ok, bam, J = t.ok, t.bam, t.J; await t.tha("frc.xlsx"); await t.dung_bo(); T = await t.tong()
    # bảng buổi nghỉ
    await bam('[data-nghi="6.1"]', cho=900); ok("bấm ô nghỉ chiều T6: không còn lớp chiều T6", not await J("TRANG.kq.ok") or not await J("TRANG.xem.ds.some(u => u.buoi.some(b => b.d === 6 && b.s < 1060 && b.e > 720))")); ok("ô hiện chữ nghỉ", await t.chu('[data-nghi="6.1"]') == "nghỉ"); await bam('[data-nghi="6.1"]', cho=700); ok("bấm lại thì bỏ nghỉ", await J("TRANG.cd.ban.length") == 0 and await t.tong() == T)
    await bam('[data-cot="7"]'); ok("bấm tên thứ: nghỉ cả ngày", await J("[0, 1, 2].every(i => document.querySelector(`[data-nghi='7.${i}']`).getAttribute('aria-pressed') === 'true')")); await bam('[data-hang="2"]', cho=700); ok("bấm Tối: nghỉ tối T2 tới T6", await J("TRANG.cd.ban.length") >= 5); await bam("#bHoan", "#bHoan"); ok("hoàn tác bảng nghỉ", await J("TRANG.cd.ban.length") == 0)
    # học chung với bạn
    b = await J("(() => { const u = TRANG.xem.ds.find(u => u.lop.length > 1); return { comp: u.comp, ma: u.lop[1].at(-1), cu: u.lop[0].at(-1) }; })()"); await bam("#dBan summary", "#bThemBanBe"); await g.fill("#bbTen", "An <b>"); await g.fill("#bbMa", f"Môn A {b['ma']}, 999999"); await bam("#nSua [data-xong]", cho=900); ok("thêm bạn: chuyển sang lớp của bạn", (await t.lop(b["comp"]))["ma"] == b["ma"] and await J("TRANG.cd.tieuChi[0].loai") == "chung", await t.lop(b["comp"])); ok("ghi tên bạn cạnh lớp", "chung với An <b>" in await t.chu("#ds")); await bam("#bHoan"); ok("bỏ bạn thì về như cũ", await t.tong() == T and not await J("TRANG.cd.banBe.length"))
    # bộ môn
    await bam("#bBo"); await g.fill("#tenBo", "Bộ 2"); await bam("#fBo button", '[data-dong] >> visible=true', '[data-sua="IT3190"]', "#nSua [data-bo]", "#bBo"); ok("lưu bộ môn", "Bộ 2" in await t.chu("#nSua")); await bam('[data-dung="0"]', cho=900); ok("dùng lại bộ môn", await J("TRANG.cd.mon.length") == 11 and await t.tong() == T); await bam("#bBo", '[data-xoabo="0"]'); ok("xóa bộ phải bấm hai lần", len(await J("JSON.parse(localStorage['xep-tkb:bo'])")) == 2); await bam('[data-xoabo="0"]'); ok("đã xóa", len(await J("JSON.parse(localStorage['xep-tkb:bo'])")) == 1); await bam('[data-dong] >> visible=true')
    # đưa sang Google Calendar: tự trải lịch ra rồi so với tuần, thứ, giờ của từng lớp
    await bam("#bXuat"); await g.fill("#xNgay", "2027-01-27")
    async with g.expect_download() as tai: await g.click("#nSua [data-xong]")
    p = os.path.join(tempfile.mkdtemp(), "l.ics"); await (await tai.value).save_as(p); tho = open(p, "rb").read(); ics = tho.decode().replace("\r\n ", ""); D = datetime.datetime; co = set()
    for v in ics.split("BEGIN:VEVENT")[1:]:
        a, z = [D.strptime(re.search(k + r";TZID=Asia/Ho_Chi_Minh:(\w+)", v)[1], "%Y%m%dT%H%M%S") for k in ("DTSTART", "DTEND")]; bo = set(re.findall(r"EXDATE;TZID=Asia/Ho_Chi_Minh:(\w+)", v)); c = re.search(r"COUNT=(\d+)", v); ma = re.search(r"Mã lớp (\w+)", v)[1]
        for i in range(int(c[1]) if c else 1):
            x = a + datetime.timedelta(days=7 * i)
            if x.strftime("%Y%m%dT%H%M%S") not in bo: co.add((ma, x, x + (z - a)))
    B = await J("TRANG.xem.ds.flatMap(u => u.lop[0].flatMap(m => TRANG.LOP[m].buoi.map(b => [m, b.d, b.s, b.e, b.tuan])))"); w = lambda s: [i for q in s.split(",") for i in range(int(q.split("-")[0]), int(q.split("-")[-1]) + 1)]; w0 = min(min(w(b[4])) for b in B); goc = D(2027, 1, 25)
    can = {(m, goc + datetime.timedelta(days=7 * (i - w0) + d - 2, minutes=s), goc + datetime.timedelta(days=7 * (i - w0) + d - 2, minutes=e)) for m, d, s, e, tu in B for i in w(tu)}; ok("file lịch đúng từng buổi", co == can and len(co) > 50, (len(co), len(can))); ok("file lịch đúng chuẩn dòng", all(len(x) <= 75 for x in tho.split(b"\r\n")) and tho.endswith(b"END:VCALENDAR\r\n"))
    # cài đặt lưu từ bản trước, chưa có các mục mới
    cu = await J("(() => { const c = JSON.parse(JSON.stringify(TRANG.cd)); for (const k of ['banBe', 'daTich']) delete c[k]; c.daDK = TRANG.xem.ds[0].lop[0]; return c; })()"); await J("c => { localStorage.setItem('xep-tkb:cd:20262', JSON.stringify({ cd: c })); for (const k of ['bo', 'cot', 'nguon']) localStorage.removeItem('xep-tkb:' + k); }", cu); await g.goto("about:blank"); await g.goto(URL); await g.wait_for_function("window.TRANG?.kq?.ok"); ok("cài đặt của bản cũ vẫn mở được", await J("TRANG.cd.mon.length") == 11 and await J("TRANG.xem.ds.filter(u => u.xong).length") == 1)


async def loai_file(t):
    f = await t.mo(); ok, J = t.ok, t.J; loi = lambda: t.chu("#batdau .loi")
    for ten, file, chu in [("file không phải Excel", "gia-xlsx.xlsx", "không phải file .xlsx"), ("file .xls đời cũ", "doi-cu.xlsx", ".xls đời cũ"), ("Excel nhưng không phải TKB", "khong-phai-tkb.xlsx", "Mã_lớp"), ("thiếu cột thì nói thiếu cột nào", "thieu-cot.xlsx", "Thời_gian")]: await t.tha(file); ok(ten, chu in await loi(), await loi())
    await t.tha("truong-cu.xlsx"); await t.dung_bo(); ok("chỉ có file trường: nói cần file FRC để có tên thầy cô", "không ghi tên thầy cô" in await t.chu("#hong")); ok("nhận ra lớp hủy ghi kiểu của trường", await J("Object.values(TRANG.LOP).some(c => c.huy)"))
    await t.tha("frc.xlsx"); T = await t.tong(); ok("thêm FRC mới hơn: số theo FRC, đủ thầy cô", T > 0 and await J("Object.values(TRANG.LOP).every(c => c.nguon === 'frc')")); await t.tha("truong-moi.xlsx"); ok("file trường mới hơn: số theo trường, thầy cô vẫn theo FRC", await J("Object.values(TRANG.LOP).every(c => c.nguon === 'truong') && Object.values(TRANG.LOP).some(c => c.gv)")); ok("tuần bị file trường cắt cụt được bù từ FRC", await J("TRANG.DL.lop.every(c => c[12].every(b => !b[5]))"))
    await t.tha("truong-cu.xlsx"); ok("thả lại file cũ hơn thì giữ bản đang có", "cũ hơn bản đang có" in await t.chu("#tin"), await t.chu("#tin"))
    await t.tha("ky-sau.xlsx"); ok("file kỳ mới: tạo kỳ mới, giữ ưu tiên, chưa có môn", await J("TRANG.ky === '20271' && !TRANG.cd.mon.length && TRANG.cd.tieuChi.length === 8 && document.querySelectorAll('#sKy option').length === 2")); await f.fill("#oTim", "IT3040 IT3070 MI1131 PE2101"); await f.keyboard.press("Enter"); await f.wait_for_timeout(1200); ok("kỳ mới (tuần 2 đến 21) xếp được", await J("TRANG.kq.ok")); await f.select_option("#sKy", "20262"); await f.wait_for_timeout(600); ok("quay lại kỳ cũ vẫn còn môn", await J("TRANG.cd.mon.length") == 11)
    x = "<img src=x onerror=window.__xau=1>"; xau = os.path.join(tempfile.mkdtemp(), "xau.json")
    json.dump({"xepTKB": 1, "ky": "20262", "cd": {"mon": [{"ma": "IT3040", "thay": [x], "uu": 1}], "nhom": [{"id": x, "ten": x, "chon": x}], "ban": [{"d": x, "s": 1, "e": 2}], "ghim": [x], "daTich": [x], "banBe": [{"ten": x, "ma": [x, "100001"]}, x], "tieuChi": [{"loai": "tranh", "tu": x, "den": 5, "id": x}, {"loai": "lien", "phut": x, "id": "z"}], "khung": {"IT3040 " + x: "x"}}, "file": [{"ky": "20262", "loai": "frc", "luc": 9e12, "mon": {"IT3040": [x, x]}, "lop": [["1" + x, "", "IT3040", "LT+BT", x, x, x, x, "CT CHUẨN", x, 1, 50, [[2, 405, 500, "25-30" + x, x]], 9e12]]}]}, open(xau, "w"))
    q = await t.mo(); await t.tha(xau); await t.J("document.querySelectorAll('details').forEach(d => d.open = true)"); await q.click('[data-sua="IT3040"]'); await q.wait_for_timeout(500); await t.J("document.querySelectorAll('dialog').forEach(d => d.close())"); await t.J("document.querySelector('#bNhanh').click()"); await q.wait_for_timeout(500); ok("file người khác gửi có cài mã lạ thì không chạy", not await t.J("window.__xau || document.images.length"))


PHAN = {"thaotac": (thao_tac, "Thao tác chính"), "nhanh": (nhanh, "Đăng ký nhanh và lớp dự phòng"), "link": (link, "Link tự cập nhật"), "tuychon": (tuy_chon, "Buổi nghỉ, bạn bè, bộ môn, lịch"), "file": (loai_file, "Các loại file")}


async def main():
    global trinh_duyet, sai
    async with async_playwright() as p:
        proxy = {"proxy": {"server": os.environ["HTTPS_PROXY"]}} if URL.startswith("https") and os.environ.get("HTTPS_PROXY") else {}
        trinh_duyet = await p.chromium.launch(executable_path=os.environ.get("CHROME", "/usr/bin/google-chrome"), args=["--no-sandbox"], **proxy)
        async def chay(k):
            global sai
            f, ten = PHAN[k]; t = Trang(ten)
            try: await f(t)
            except Exception as e: sai += 1; dong = [x.lineno for x in traceback.extract_tb(e.__traceback__) if x.filename == __file__]; t.in_ra.append(f"  SAI  dừng giữa chừng ở dòng {dong}: {str(e)[:400]}")
            print("\n".join(t.in_ra), flush=True)
        await asyncio.gather(*[chay(k) for k in os.environ.get("PHAN", " ".join(PHAN)).split()])
        sai += bool(loi_js); print("  đúng không có lỗi JavaScript" if not loi_js else f"  SAI  lỗi JavaScript {loi_js[:3]}"); await trinh_duyet.close()

asyncio.run(main()); print(f"4. Trang: {'ổn' if not sai else f'{sai} chỗ sai'}"); sys.exit(1 if sai else 0)
