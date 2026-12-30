"""Bấm thử mọi nút của trang trong Chrome thật: python3 trang.py [địa chỉ] (mặc định http://localhost:8123/).
Cần: pip install playwright, và Google Chrome (đổi đường dẫn bằng biến CHROME nếu cần).
Các phần chạy cùng lúc, mỗi phần một cửa sổ riêng. Chỉ chạy vài phần: PHAN="nhanh link" python3 trang.py"""
import asyncio, base64, csv, datetime, io, json, os, re, sys, tempfile, traceback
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
        for ten in ("click", "fill", "check", "uncheck", "select_option", "press", "focus"):
            async def boc(c, *a, _goc=getattr(g, ten), **k2): await s.toi(c); return await _goc(c, *a, **k2)
            setattr(g, ten, boc)
        await g.goto(url); await g.wait_for_function("window.TRANG"); await g.wait_for_timeout(300); return g

    # Gets to a control the way a student does: go to the step it lives in, open the menu, unfold its section or the row of its priority
    async def toi(s, c):
        if m := re.fullmatch(r"#(?:len|xuong|sua|bat|bo)-(t\d+)", c): await s.J("k => { const b = document.getElementById('dong-' + k); document.querySelector('#buoc [data-tab=uu]').click(); if (b?.getAttribute('aria-expanded') === 'false') b.click(); }", m[1])
        await s.g.locator(c).first.evaluate("""e => {
            const k = e.closest('#ben [data-khoi]')?.dataset.khoi, menu = document.querySelector('#menu'), d = e.closest('details');
            if (k && document.body.dataset.buoc !== k) document.querySelector(`#buoc [data-tab=${k}]`).click();
            if (e.closest('#menu') && !menu.matches(':popover-open')) document.querySelector('#bMenu').click();
            if (d && !d.open && !e.closest('summary')) d.open = true;
        }""")

    async def yen(s): await s.g.wait_for_timeout(30); await s.g.wait_for_function("!TRANG.dangTinh", timeout=60000)

    async def bam(s, *chon, cho=350):
        for c in chon: await s.g.click(c); await s.g.wait_for_timeout(cho)

    async def tha(s, *f):
        await s.g.set_input_files("#batdau .oFile" if await s.J("!TRANG.DL") else "#dNap .oFile", [x if x.startswith("/") else F(x) for x in f])
        await s.g.wait_for_function("![...document.querySelectorAll('.loi')].some(x => x.textContent.startsWith('Đang đọc'))", timeout=60000); await s.g.wait_for_timeout(700)

    async def dung_bo(s):
        await s.J("k => localStorage.setItem('xep-tkb:bo', JSON.stringify([k]))", BO); await s.J("document.querySelector('#bBo').click()"); await s.g.click('[data-dung="0"]')
        await s.g.wait_for_function("TRANG.kq"); await s.g.wait_for_timeout(400)

    async def du_phong(s): await s.g.wait_for_function("TRANG.xem.ds.every(u => u.xong || TRANG.duPhong.has(u.comp))", timeout=30000)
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
    await bam("#xuong-t1"); ok("đưa tiêu chí xuống", await J("TRANG.cd.tieuChi[0].id") == "t2"); await bam("#bHoan", "#bat-t4"); ok("tắt một tiêu chí", await J("!TRANG.cd.tieuChi[3].bat")); await bam("#bHoan", "#sua-t3"); await g.fill("#tc-den", "20h"); await bam("#nSua [data-xong]"); ok("sửa khung giờ, gõ kiểu 20h", "17:00–20:00" in await t.chu('#uutien [data-id="t3"]')); await bam("#bHoan")
    for loai, o, chu in [("qua", ("#tc-phut", "5"), "quá 5 tiếng"), ("lien", ("#tc-phut", "3"), "liền quá 3 tiếng"), ("cho", ("#tc-nguong", "15"), "15 chỗ"), ("nha", None, "tòa nhà"), ("buoi", None, "buổi đến trường")]:
        await bam("#bThemTC"); await g.select_option("#tcLoai", loai)
        if o: await g.fill(*o)
        await bam("#nSua [data-xong]", cho=700); ok(f"thêm tiêu chí có chữ \"{chu}\"", chu in await t.chu("#uutien li:last-child") and await tong() > 0, await t.chu("#uutien li:last-child")); await bam("#bHoan")
    # courses per day: both limits, only one limit, wrong numbers refused, hostile saved settings cleaned
    cuoi = "#uutien li:last-child"; mo_cuoi = lambda: J("'#sua-' + TRANG.cd.tieuChi.at(-1).id"); tc = lambda: J("(({ it, nhieu }) => [it, nhieu])(TRANG.cd.tieuChi.at(-1))")
    dem = "(() => { const t = TRANG.cd.tieuChi.at(-1), o = {}; for (const u of TRANG.xem.ds) for (const m of u.lop[0]) for (const b of TRANG.LOP[m].buoi) for (const w of dsTuan(b.tuan)) (o[w + '/' + b.d] ??= new Set()).add(u.hp); const l = Object.values(o).map(x => Math.max(0, t.it - x.size, t.nhieu ? x.size - t.nhieu : 0)); return [l.filter(Boolean).length, l.reduce((a, b) => a + b, 0)].join() === TRANG.xem.cs[t.id].join() ? '' : [l.filter(Boolean).length, l.reduce((a, b) => a + b, 0)] + ' / ' + TRANG.xem.cs[t.id]; })()"
    await bam("#bThemTC"); await g.select_option("#tcLoai", "somon"); await bam("#nSua [data-xong]", cho=900); ok("số môn mỗi ngày: 2 đến 3 môn, đếm lại đúng", "2 đến 3 môn" in await t.chu(cuoi) and await tc() == [2, 3] and await tong() > 0 and await J(dem) == "", (await t.chu(cuoi), await J(dem)))
    await bam(await mo_cuoi()); await g.fill("#tc-it", ""); await g.fill("#tc-nhieu", ""); await bam("#nSua [data-xong]"); a = await t.chu("#nSua .loi"); await g.fill("#tc-it", "4"); await g.fill("#tc-nhieu", "2"); await bam("#nSua [data-xong]"); b = await t.chu("#nSua .loi"); ok("số môn: trống cả hai ô, hoặc ít nhất lớn hơn nhiều nhất thì báo", "một ô" in a and "không lớn hơn" in b and await tc() == [2, 3], (a, b))
    await g.fill("#tc-it", ""); await bam("#nSua [data-xong]", cho=900); a = await t.chu(cuoi); c = await J(dem); await bam(await mo_cuoi()); ok("mở lại thì ô bỏ trống vẫn trống", [await g.input_value("#tc-it"), await g.input_value("#tc-nhieu")] == ["", "2"]); await g.fill("#tc-it", "3"); await g.fill("#tc-nhieu", ""); await bam("#nSua [data-xong]", cho=900); ok("số môn: chỉ đặt một mức", "nhiều nhất 2 môn" in a and "ít nhất 3 môn" in await t.chu(cuoi) and c == "" and await J(dem) == "", (a, c, await t.chu(cuoi), await J(dem)))
    x = await J("TRANG.xem.cs[TRANG.cd.tieuChi.at(-1).id][0]"); k = await J("TRANG.cd.tieuChi.at(-1).id"); await t.toi("#len-" + k); await J("k => { for (let i = 0; i < 20 && document.getElementById('len-' + k); i++) document.getElementById('len-' + k).click(); }", k); await g.wait_for_timeout(200); await t.yen(); ok("đưa số môn lên đầu thì số ngày ngoài mức không tăng", await J("TRANG.cd.tieuChi[0].loai") == "somon" and await J("TRANG.xem.cs[TRANG.cd.tieuChi[0].id][0]") <= x, (x, await J("TRANG.xem.cs[TRANG.cd.tieuChi[0].id]")))
    cu = await J("JSON.stringify(TRANG.cd)"); await J("""c => { c = JSON.parse(c); c.tieuChi = [{ id: "t91", loai: "somon", it: 99, nhieu: -5 }, { id: "t92", loai: "somon", it: 7, nhieu: 2.6 }, { id: "t93", loai: "somon", it: "<b>", nhieu: null }, { id: "t94", loai: "somon", it: 0, nhieu: 0 }]; localStorage.setItem("xep-tkb:cd:" + TRANG.ky, JSON.stringify({ cd: c })); }""", cu); await g.goto("about:blank"); await g.goto(URL); await g.wait_for_function("window.TRANG?.kq", timeout=60000); ok("số môn hỏng trong cài đặt đã lưu: tự sửa về mức dùng được", await J("TRANG.cd.tieuChi.map(t => [t.it, t.nhieu].join('-')).join()") == "12-0,3-3,2-3,2-3", await J("TRANG.cd.tieuChi.map(t => [t.it, t.nhieu].join('-')).join()"))
    await J("c => localStorage.setItem('xep-tkb:cd:' + TRANG.ky, JSON.stringify({ cd: JSON.parse(c) }))", cu); await g.goto("about:blank"); await g.goto(URL); await g.wait_for_function("window.TRANG?.kq?.ok"); await bam("#sua-" + await J("TRANG.cd.tieuChi[0].id"), "#nSua [data-bo]", cho=900); ok("bỏ tiêu chí số môn: về lại lịch như đầu", await tong() == T and await J("TRANG.cd.tieuChi.length") == 8, (await tong(), T))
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
    await g.fill("#oLinkDau", "https://example.com/abc"); await bam("#batdau .fLink button", cho=900); ok("link lạ thì nói rõ", "không phải Google Sheets" in await t.chu("#batdau .loi")); await g.fill("#oLinkDau", ""); await bam("#batdau .fLink button"); ok("bấm Lấy TKB khi ô còn trống: nhắc dán link", "Dán link" in await t.chu("#batdau .loi")); await g.fill("#oLinkDau", LINK_FRC); await g.click("#batdau .fLink button"); await g.wait_for_function("TRANG.DL"); await g.wait_for_timeout(400)
    ok("dán link FRC là có dữ liệu", await J("TRANG.ky") == "20262" and "gid=12" in tra["hoi"][0]); csv_lop = await J("JSON.stringify(TRANG.DL.lop)")
    g2 = Trang("so"); await g2.mo(); await g2.tha("frc.xlsx"); a, b = json.loads(csv_lop), json.loads(await g2.J("JSON.stringify(TRANG.DL.lop)")); bo = lambda l: sorted(json.dumps(x[:13], ensure_ascii=False) for x in l); ok("đọc từ link giống hệt đọc từ file Excel", bo(a) == bo(b), next(((x, y) for x, y in zip(bo(a), bo(b)) if x != y), "")); await g2.g.context.close()
    await t.dung_bo(); T = await t.tong(); dk = "Object.values(TRANG.LOP).reduce((s, c) => s + c.dk, 0)"; d0 = await J(dk); await bam("#nguon", "#bCapNhat", cho=900); ok("chưa có số mới thì nói chưa có", "Chưa có số nào mới hơn" in await t.chu("#tin")); await bam("#dNap [data-dong]")
    den_luot = "TRANG.nguon.frc.luc = TRANG.nguon.truong.luc = 0; document.dispatchEvent(new Event('visibilitychange'))"
    tra["sheet"] = open(F("frc-moi.csv"), encoding="utf-8").read(); await bam("#bNhanh"); await J(den_luot); await g.wait_for_selector("#nhanh .somoi"); ok("đang đăng ký nhanh thì chỉ báo có số mới, chưa đổi", await J(dk) == d0); await g.keyboard.press("n"); await g.wait_for_timeout(1200); ok("bấm N thì dùng số mới", await J(dk) > d0 and not await g.locator("#nhanh .somoi").count()); await g.keyboard.press("Escape")
    tra["sheet"] = open(F("frc.csv"), encoding="utf-8").read().replace('12/24/26 8:05', '12/25/26 9:05'); await g.wait_for_timeout(300); await J("document.querySelector('#tin').click()"); await J(den_luot); await g.wait_for_function("document.querySelector('#tin').textContent.includes('Có số mới')"); ok("trang chính tự đổi khi có số mới", True)
    tra["sheet"] = ""; await J(den_luot); await g.wait_for_function("document.querySelector('#nguon').textContent.includes('Chưa lấy được')"); ok("mất link: báo ở đầu trang, dữ liệu cũ vẫn dùng được", await t.tong() > 0); tra["sheet"] = open(F("frc-moi.csv"), encoding="utf-8").read()
    await bam("#nguon"); await g.fill("#oLink", LINK_TRUONG); await g.click("#dNap .fLink button"); await g.wait_for_function("document.querySelector('#dsNguon').textContent.includes('chưa cài tiện ích')"); ok("chưa có tiện ích thì chỉ cách cài", await g.is_visible("#caiTienIch"))
    b64 = lambda f: base64.b64encode(open(F(f), "rb").read()).decode(); await J("b => { window.__truong = { dau: 'a', b64: b, loi: true }; }", b64("truong-moi.xlsx")); await bam("#bCapNhat", cho=900); ok("chưa đăng nhập HUST thì nói cần đăng nhập", "đăng nhập HUST" in await t.chu("#dsNguon"), await t.chu("#dsNguon"))
    await J("window.__truong.loi = false"); await g.click("#bCapNhat"); await g.wait_for_function("Object.values(TRANG.LOP).every(c => c.nguon === 'truong')", timeout=40000); ok("tiện ích lấy file trường: số theo trường, thầy cô theo FRC", await J("Object.values(TRANG.LOP).some(c => c.gv)")); await g.wait_for_timeout(500)
    await bam("#bChia", "#bLinkMinh"); l = await t.ghi_nho(); ok("link chia sẻ không kèm link TKB", "sharepoint" not in l and "sharepoint" not in await J("s => { try { return atob(s.split('#c=')[1].replace(/-/g, '+').replace(/_/g, '/')); } catch { return ''; } }", l)); await bam("#dChia [data-dong]")
    await g.reload(); await g.wait_for_function("window.TRANG?.kq?.ok"); ok("tải lại trang vẫn nhớ link", await J("TRANG.nguon.frc.link") == LINK_FRC)
    # link chuyển sang kỳ mới
    tra["sheet"] = tra["sheet"].replace('"20262"', '"20271"'); await J(den_luot); await g.wait_for_function("document.querySelectorAll('#sKy option').length === 2"); ok("link có kỳ mới: thêm kỳ, không tự nhảy khỏi kỳ đang dùng", await J("TRANG.ky") == "20262")
    # bấm Lưu link đúng lúc trang đang tự hỏi: phải đợi rồi nhận, không được lờ đi
    await J("b => { window.__truong = { dau: 'a', b64: b }; }", b64("truong-moi.xlsx")); tra["cham"] = 4; await J(den_luot); await J("document.querySelector('#nguon').click()"); await g.fill("#oLink", LINK_TRUONG + "2"); await g.click("#dNap .fLink button"); await g.wait_for_timeout(300); dang = await J("TRANG.nguon.truong.link"); await g.wait_for_function("TRANG.nguon.truong.link.endsWith('e=12') && TRANG.nguon.truong.luc > 0"); ok("lưu link lúc trang đang tự hỏi thì đợi rồi nhận", dang == LINK_TRUONG); tra["cham"] = 0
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


# Classes already registered and classes the student waits for. The FRC link answers with `sheet(...)`, so the test decides how many seats each class has and when the numbers were taken
DONG = list(csv.reader(open(F("frc.csv"), encoding="utf-8"))) if os.path.exists(F("frc.csv")) else [[]]


def sheet(cho={}, luc="12/24/26 8:05", tt={}):
    h, ra = DONG[0], io.StringIO(); dk, mx, tg, i_tt = h.index("SLĐK"), h.index("SL_Max"), h.index("Tgian_Update"), h.index("Trạng_thái"); w = csv.writer(ra, quoting=csv.QUOTE_ALL); w.writerow(h)
    for r in DONG[1:]:
        r = r[:]; r[tg] = luc
        if r[2] in cho: r[dk] = str(int(r[mx]) - cho[r[2]])
        if r[2] in tt: r[i_tt] = tt[r[2]]
        w.writerow(r)
    return ra.getvalue()


async def cho_cho(t):
    tra = {"s": sheet()}
    async def google(r): await r.fulfill(status=200, content_type="text/csv; charset=utf-8", body=tra["s"], headers={"access-control-allow-origin": "*"})
    g = await t.mo(chan=("https://docs.google.com/**", google)); ok, bam, J = t.ok, t.bam, t.J
    async def so_moi(cho, gio, xong="document.querySelector('#tin').textContent.includes('Có số mới')"):
        tra["s"] = sheet(cho, f"12/25/26 {gio}"); await J("document.querySelector('#tin').click()"); await J("TRANG.nguon.frc.luc = 0; document.dispatchEvent(new Event('visibilitychange'))"); await g.wait_for_function(xong); await g.wait_for_timeout(500)
    cd = lambda k: J(f"TRANG.cd.{k}"); chua = lambda: J("[...document.querySelectorAll('#ds .lop')].map(x => x.dataset.comp)"); doi = lambda: J("[...document.querySelectorAll('#dsCho .lop')].map(x => x.dataset.comp || x.querySelector('.ma').textContent)")
    await g.fill("#oLinkDau", LINK_FRC); await g.click("#batdau .fLink button"); await g.wait_for_function("TRANG.DL"); await g.wait_for_timeout(400)

    # paste the school's table: the courses are not added yet and every class is already full
    L = {r[2]: r for r in DONG[1:]}; h = DONG[0]; i_loai, i_hp, i_kem, i_tt = h.index("Loại_lớp"), h.index("Mã_HP"), h.index("Mã_lớp_kèm"), h.index("Trạng_thái"); lay = lambda hp, loai: [m for m, r in L.items() if r[i_hp] == hp and r[i_loai] == loai and not r[i_tt].startswith("Hủy")]
    A = lay("IT2030", "LT+BT")[0]; i_thu = h.index("Thứ"); khac = lambda m: L[m][i_thu] != L[A][i_thu]; lt, bt = next((x, y) for x in lay("SSH1141", "LT") for y in [[m for m, r in L.items() if r[i_kem] == x and m != x]] if khac(x) and khac(y[0])); D, E = lay("IT3190", "LT+BT")[0], lay("EM1170", "LT+BT"); day = {m: 0 for m in [A, D, bt[0], *E]}
    await so_moi(day, "9:00", "Math.max(...TRANG.DL.lop.map(c => c[13])) > new Date(2026, 11, 25).getTime()"); ok("chưa có môn nào vẫn nhập được lớp đã đăng ký", await g.is_visible("[data-khoi=mon] [data-nhapdk]")); await bam("[data-khoi=mon] [data-nhapdk]")
    await g.fill("#dkMa", f"STT\tMã HP\tTên HP\tMã lớp\tMã lớp kèm\tKỳ\tTrạng thái\n1\tIT2030\tTechnical Writing\t{A}\t{A}\t20262\tThành công\tHủy\n2\tSSH1141\tLịch sử Đảng\t{bt[0]}\t{lt}\t20262\tThành công\tHủy\n3\tIT3190\tHọc máy\t{D}\t{D}\t20262\tĐã chọn\tHủy\n4\tEM1170\tPháp luật\t{E[0]}\t{E[0]}\t20262\tYêu cầu hủy\tHủy\n5\tXX\t999999\tThành công")
    x = await t.chu("#dkXem"); ok("dán bảng của trường: nhận đúng lớp đã đăng ký thành công", "Nhận ra 2 lớp" in x and A in x and bt[0] in x and "Giữ 2 lớp này" in await t.chu("#nSua"), x); ok("lớp mới chọn hoặc đang xin hủy thì bỏ qua và nói lý do", "mới chọn, chưa gửi đăng ký" in x and "đang yêu cầu hủy" in x and "999999" in x and "20262: 999999" in x, x)
    await bam("#nSua [data-xong]", cho=900); ok("nhập xong: tự thêm môn, giữ lớp dù đã đầy", await cd("mon.map(m => m.ma).join()") == "IT2030,SSH1141" and (await t.lop("IT2030")) == {**(await t.lop("IT2030")), "ma": A, "xong": True} and (await t.lop("SSH1141"))["ma"] == bt[0] and not await chua() and "Đã đăng ký xong" in await t.chu("#dangky")); ok("lớp LT đi kèm cũng được giữ", lt in await cd("daDK"))
    await bam("#bNhap"); await g.fill("#dkMa", lt); x = await t.chu("#dkXem"); ok("chỉ dán mã lớp LT: đòi mã BT nếu có nhiều lớp BT", ("dán thêm mã lớp BT hoặc TH" in x) == (len(bt) > 1), x); await bam("#dSua [data-dong]"); await bam("#bHoan"); ok("hoàn tác được cả lần nhập", await cd("mon.length") == 0 and not await cd("daDK.length"))

    # the student's own set, two of its lecturers have a single class, both full
    await t.dung_bo(); await t.du_phong() if await J("TRANG.kq.ok") else None; B = lay("IT3070", "LT+BT")[0]; ten = "Technical Writing and Presentation"; await so_moi({A: 0, B: 0}, "9:05"); ok("lớp phải học đã đầy hết thì chưa xếp được", not await J("TRANG.kq.ok")); await g.wait_for_function("document.querySelector('#dangTim').textContent === ''", timeout=40000); await J("document.querySelectorAll('.sua details').forEach(d => d.open = true)"); x = await t.chu("#hong"); ok("có hai lối ra: xếp cả lớp đã đầy, nhập lớp đã đăng ký", f"Xếp cả lớp đã hết chỗ của {ten}, Nguyên lý hệ điều hành" in x and "Nhập lớp đã đăng ký" in x, x)
    await g.click(f"#sua button:has-text('Xếp cả lớp đã hết chỗ của {ten}, ')"); await g.wait_for_function("TRANG.kq.ok"); await t.du_phong(); ok("xếp được, lớp đầy nằm riêng ở Đang chờ chỗ", sorted(await doi()) == ["IT2030", "IT3070"] and not {"IT2030", "IT3070"} & set(await chua()) and "Đang chờ chỗ" in await t.chu("#dsCho"), (await doi(), await chua(), await t.chu("#dsCho"))); ok("ô lịch của lớp đang chờ có ghi chờ chỗ", await J("[...document.querySelectorAll('.o.cho2')].map(x => x.dataset.o).sort().join()") == "IT2030,IT3070" and await J("[...document.querySelectorAll('.o.cho2')].every(x => x.textContent.includes('chờ chỗ'))"))
    await bam("#bChep"); x = await t.ghi_nho(); ok("chép hết mã thì không kèm lớp đang chờ", A not in x and B not in x and len(x.split()) >= 9, x)
    # giving up the wait lands exactly on the backup shown
    dp = await J("TRANG.duPhong.get('IT2030')[0]"); await J("document.querySelector(`#dsCho [data-comp='IT2030']`).open = true"); await g.wait_for_timeout(100); x = await t.chu("#dsCho"); ok("lớp đang chờ có ghi lớp thay thế", "Chờ không được thì lấy" in x and x.index("Chờ không được") < x.index(dp["ma"]), x)
    await bam("#dsCho [data-comp='IT2030'] [data-viec=thoi]", cho=900); ok("thôi chờ thì ra đúng lớp thay thế đang ghi", (await t.lop(dp["comp"]))["ma"] == dp["ma"] and "Thôi chờ lớp " + A in await t.chu("#tin"), (dp, await t.lop("IT2030"))); await bam("#bHoan", cho=900); ok("hoàn tác thì chờ lại", (await t.lop("IT2030"))["ma"] == A)
    # a seat comes back
    await so_moi({A: 1, B: 0}, "9:35", "document.querySelector('#luuy .cocho')"); x = await t.chu("#luuy"); ok("có chỗ lại thì báo trên đầu trang", f"Lớp bạn chờ đang có chỗ: {A}" in x and "còn 1" in x and "09:35 ngày 25/12" in x, x); ok("lớp có chỗ lại sang danh sách đăng ký được", "IT2030" in await chua() and await doi() == ["IT3070"]); await bam("#luuy [data-chep]"); ok("bấm Chép mã thì chép đúng mã đó", await t.ghi_nho() == A)
    await bam("#luuy .cocho button:has-text('Vẫn hết chỗ')", cho=700); ok("bấm Vẫn hết chỗ: hết báo, về lại Đang chờ chỗ", not await g.locator("#luuy .cocho").count() and "IT2030" in await doi() and (await t.lop("IT2030"))["ma"] == A); await g.reload(); await g.wait_for_function("window.TRANG?.kq?.ok"); ok("tải lại trang vẫn nhớ", "IT2030" in await doi() and not await g.locator("#luuy .cocho").count())
    await so_moi({A: 1, B: 0}, "9:55", "document.querySelector('#luuy .cocho')"); ok("số mới hơn vẫn ghi còn chỗ thì báo lại", A in await t.chu("#luuy"))

    # fast screen: waiting classes never hold up the others
    await t.du_phong(); await bam("#bNhanh"); to = lambda: t.chu("#nhanh .so"); ok("đăng ký nhanh: lớp chờ vừa có chỗ lại đứng đầu", await to() == A and "Vẫn hết chỗ" in await t.chu("#nhanh .phim")); ok("lớp đang chờ nằm riêng ở cuối", (await t.chu("#nhanh aside")).split("Đang chờ chỗ")[1].count(B) == 1)
    await g.keyboard.press("x"); await g.wait_for_timeout(900); ok("bấm X: chờ tiếp lớp đó, sang lớp sau, đã chép mã", await to() != A and await t.ghi_nho() == await to() and (await t.lop("IT2030"))["ma"] == A and A in (await t.chu("#nhanh aside")).split("Đang chờ chỗ")[1])
    await so_moi({A: 0, B: 2}, "10:05", "document.querySelector('#nhanh .somoi')"); x = await t.chu("#nhanh .somoi"); ok("đang đăng ký nhanh: báo lớp chờ có chỗ, chưa đổi gì", f"Lớp bạn chờ có chỗ lại: {B}" in x and A not in x and B in (await t.chu("#nhanh aside")).split("Đang chờ chỗ")[1], x); await g.keyboard.press("n"); await g.wait_for_timeout(1200); ok("bấm N: lớp đó sang danh sách đăng ký được", B not in (await t.chu("#nhanh aside")).split("Đang chờ chỗ")[1])
    n = await J("document.querySelectorAll('#nhanh aside h3.muccho ~ ol li li').length"); ok("còn một lớp đang chờ", n == 1, n)
    for _ in range(20):
        if await g.locator("#nhanh .gui h2").count(): break
        await g.keyboard.press("Enter"); await g.wait_for_timeout(420)
    ok("tích hết lớp còn chỗ thì sang bước gửi", "Giờ thì gửi đăng ký" in await t.chu("#nhanh main") and A not in await t.chu("#nhanh main ul")); await bam(f"#nhanh [data-kq='IT3070']"); ok("lớp đang chờ mà trường báo hết thì chờ tiếp", "chờ tiếp 1 lớp" in await t.chu("#nhanh .phim"), await t.chu("#nhanh .phim")); await g.keyboard.press("Enter"); await g.wait_for_timeout(1200)
    ok("gửi xong chỉ còn các lớp đang chờ", await J("TRANG.xem.ds.filter(u => !u.xong).map(u => u.comp).sort().join()") == "IT2030,IT3070" and not await cd("hetCho.length") and "Các lớp còn chỗ xong rồi" in await t.chu("#nhanh main"), await t.chu("#nhanh main")); await g.keyboard.press("Escape"); await g.wait_for_timeout(300); ok("trang chính ghi chỉ còn lớp đang chờ", await t.chu("#hDK") == "Chỉ còn lớp đang chờ" and not await g.is_visible("#bChep"))
    await so_moi({A: 3, B: 0}, "10:35", "document.querySelector('#luuy .cocho')"); await bam("#luuy .cocho button:has-text('Đã đăng ký')", cho=800); ok("đăng ký được lớp đang chờ: giữ lớp, hết báo", (await t.lop("IT2030"))["xong"] and not await g.locator("#luuy .cocho").count() and await doi() == ["IT3070"])

    # one class by its code, also when another class of that course is already registered
    await J("document.querySelector('#dGhim').open = true"); giu = (await t.lop("IT3040"))["ma"]; i_ghi = h.index("Ghi_chú"); X, C = (next(m for m in lay("IT3040", "LT+BT") if m != giu and L[m][h.index("Mã_QL")] == "CT CHUẨN" and ("Tài năng" in L[m][i_ghi]) == tn) for tn in (True, False))
    await g.fill("#oMa", X); await bam("#fMa [value=cho]", cho=900); ok("chờ lớp đã bị lọc bỏ thì báo rõ là tạm bỏ qua", f"Lớp đang chờ {X}" in await t.chu("#luuy") and "bị phần Lọc lớp bỏ ra, nên tạm bỏ qua" in await t.chu("#luuy") and X not in await doi(), await t.chu("#luuy")); await bam("#luuy button:has-text('Thôi chờ')", cho=700)
    await g.fill("#oMa", C); await bam("#fMa [value=cho]", cho=900); ok("chờ một lớp khi đã giữ lớp khác cùng môn: TKB không đổi", (await t.lop("IT3040"))["ma"] == giu and C in await doi() and f"Đang giữ lớp {giu}" in await t.chu("#dsCho"), await t.chu("#dsCho")); ok("có dấu ở mục Ghim hoặc loại lớp", f"Chờ {C}" in await t.chu("#dau") and "chờ 1 lớp" in await t.chu("#tGhim")); await bam(f"#dau button:has-text('Chờ {C}')", cho=700); ok("bấm vào dấu thì thôi chờ", not await cd("cho.length") and C not in await doi())
    # course level tick box in the course dialog
    await bam('[data-sua="IT3190"]'); await g.check("#nSua [name=cho]"); await bam("#nSua [data-xong]", cho=700); ok("ô Xếp cả lớp đã hết chỗ trong nút của môn", await cd("mon.find(m => m.ma === 'IT3190').cho.join()") == "chinh"); await bam('[data-sua="IT3190"]'); ok("mở lại thì ô vẫn tích", await g.is_checked("#nSua [name=cho]")); await g.uncheck("#nSua [name=cho]"); await bam("#nSua [data-xong]", cho=700); ok("bỏ tích thì chỉ xếp lớp còn chỗ", await cd("mon.find(m => m.ma === 'IT3190').cho.length") == 0)
    # what others get to see
    await bam("#bChia", "#bLinkBan"); l = await t.ghi_nho(); b = Trang("bạn"); q = await b.mo(l, chan=("https://docs.google.com/**", google)); await b.tha("frc.xlsx"); await q.wait_for_function("TRANG.cd.mon.length"); ok("link cho bạn bè không kèm lớp đã đăng ký và lớp đang chờ", await b.J("!TRANG.cd.daDK.length && !TRANG.cd.cho.length && !Object.keys(TRANG.cd.vanHet).length && TRANG.cd.mon.every(m => !m.cho.length)")); await q.context.close(); await bam("#dChia [data-dong]")


async def noi_bat(t):
    tra = {"s": sheet()}
    async def google(r): await r.fulfill(status=200, content_type="text/csv; charset=utf-8", body=tra["s"], headers={"access-control-allow-origin": "*"})
    g = await t.mo(viewport={"width": 1920, "height": 850}, chan=("https://docs.google.com/**", google)); ok, bam, J = t.ok, t.bam, t.J
    async def so_moi(cho, gio, tt={}):
        tra["s"] = sheet(cho, f"12/25/26 {gio}", tt); await J("TRANG.nguon.frc.luc = 0; document.dispatchEvent(new Event('visibilitychange'))"); await g.wait_for_function("gio => document.querySelector('#nguon').textContent.includes(gio)", arg=gio.zfill(5)); await t.yen(); await t.du_phong()
    # the notices one can see inside c, with their size and how well they stand out from their own background
    BAO = """c => [...document.querySelectorAll(c)].filter(e => e.checkVisibility()).map(e => { const s = getComputedStyle(e), sang = m => { const [r, g, b] = m.match(/[\\d.]+/g).map(x => (x /= 255) <= .04045 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4); return .2126 * r + .7152 * g + .0722 * b + .05; }, a = sang(s.color), b = sang(s.backgroundColor); return { comp: e.closest('[data-comp]')?.dataset.comp, chu: e.textContent.replace(/\\s+/g, ' '), co: parseFloat(s.fontSize), tuong: Math.max(a, b) / Math.min(a, b), nen: s.backgroundColor }; })"""
    bao = lambda c: J(BAO, c); chu = lambda l: [x["chu"] for x in l]; HET, CHUA = "Hết chỗ là không còn lớp nào thay", "Chưa chép được mã này, bấm C để chép"
    await g.fill("#oLinkDau", LINK_FRC); await g.click("#batdau .fLink button"); await g.wait_for_function("TRANG.DL"); await g.wait_for_timeout(400); await t.dung_bo(); await t.du_phong()

    # two courses are down to one class that still has seats
    ds = {x["comp"]: x["ma"] for x in await J(DEM)}; A, B, C = "IT3070", "IT3190", "IT3080"; day = {m: 0 for m, hp in await J("Object.values(TRANG.LOP).filter(c => c.loai !== 'LT').map(c => [c.ma, c.hp])") if hp in (A, B) and m not in ds.values()}; await so_moi(day, "9:00"); await bam("#buoc [data-tab=dk]")
    can = await J("TRANG.xem.ds.filter(u => !TRANG.duPhong.get(u.comp)[0]?.ma).map(u => u.comp).sort()"); await J("document.querySelectorAll('#ds .lop').forEach(d => d.open = false)"); x = await bao("#ds .baodo"); ok("hết là không có lớp thay thì có ô đỏ, thấy ngay khi dòng còn gấp", can == [A, B] and sorted(y["comp"] for y in x) == can and set(chu(x)) == {HET}, (can, x))
    ok("lớp có lớp thay thì không có ô đỏ nào", not await bao(f"#ds .lop:not([data-comp='{A}'],[data-comp='{B}']) .baodo")); sai_the, sai_nhanh = [], []
    for k in ds:
        await g.click(f'[data-o="{k}"]'); x = chu(await bao("#theLop .baodo")); dp = await J("document.querySelector('#theLop .dp').textContent"); await g.keyboard.press("Escape")
        if x != ([HET] if k in can else []) or ("Hết thì lấy" in dp) == (k in can): sai_the.append((k, x, dp))
    ok("thẻ của lớp trên lịch cũng báo đúng như vậy", not sai_the, sai_the); await bam("#bNhanh")
    for k in ds:
        await g.click(f'#nhanh aside [data-hien="{k}"]'); await g.wait_for_timeout(60); x = await bao("#nhanh main .baodo"); y = chu(await bao(f"#nhanh aside [data-dp='{k}'] .baodo"))
        if chu(x) != ([HET] if k in can else []) or y != chu(x) or any(z["co"] < 17 for z in x): sai_nhanh.append((k, x, y))
    ok("đăng ký nhanh: chỉ lớp không có lớp thay mới có ô đỏ, chữ từ 17px", not sai_nhanh, sai_nhanh); await g.keyboard.press("Escape"); await g.wait_for_timeout(300)
    x = await J("""async () => { const loi = new Set(), t0 = performance.now(); document.querySelector('[data-nghi="7.0"]').click(); while (performance.now() - t0 < 1500) { if (!TRANG.dangTinh) for (const e of document.querySelectorAll('[data-gon="0"]')) if (e.textContent && !TRANG.duPhong.has(e.dataset.dp)) loi.add(e.dataset.dp); await new Promise(requestAnimationFrame); } return [...loi]; }"""); await t.du_phong(); ok("có lịch mới thì tính xong lớp thay mới báo đỏ", not x and sorted(y["comp"] for y in await bao("#ds .baodo")) == can, x); await bam("#bHoan", cho=700); await t.du_phong()

    # what the school says about a class, and a browser that refuses to copy
    tt = {ds[C]: "Kết thúc ĐK", ds[A]: "Đang xếp TKB"}; await so_moi(day, "9:20", tt); x = await bao("#ds .baovang"); ok("ghi chú của trường thành ô vàng ngay trên dòng của lớp", {y["comp"]: y["chu"].split(",")[0] for y in x} == {C: "Trường ghi: Kết thúc ĐK", A: "Trường ghi: Đang xếp TKB"}, x)
    await g.click(f'[data-o="{C}"]'); x = chu(await bao("#theLop .baovang")); ok("thẻ của lớp có ghi chú đó, và chỉ ghi một lần", len(x) == 1 and "Kết thúc ĐK" in x[0] and (await J("document.querySelector('#theLop').textContent")).count("Trường ghi") == 1, x); await g.keyboard.press("Escape")
    mau = await bao("#ds .baodo, #ds .baovang"); await J("navigator.clipboard.__cu = navigator.clipboard.writeText, void (navigator.clipboard.writeText = () => Promise.reject(new Error('x')))"); await bam("#bNhanh"); await g.click(f'#nhanh aside [data-hien="{A}"]'); await g.wait_for_timeout(200); x = await bao("#nhanh main .bao > *, #nhanh main .bao .baodo"); x = [y for y in x if y["nen"] != "rgba(0, 0, 0, 0)"]; mau += x
    ok("đăng ký nhanh: không chép được thì báo đỏ trên cùng, rồi tới lớp thay và ghi chú của trường", [y["chu"].split(",")[0] for y in x] == [CHUA.split(",")[0], HET, "Trường ghi: Đang xếp TKB"], x); ok("chữ thông báo tương phản đủ rõ với nền", all(y["tuong"] >= 4.5 and y["co"] >= 14 for y in mau), mau); khuat = []
    for w, h in [(1920, 950), (1366, 650), (1100, 720), (1093, 500), (1024, 600), (960, 950), (768, 700), (683, 650), (390, 800)]:
        await g.set_viewport_size({"width": w, "height": h}); await g.wait_for_timeout(80); x = await J("[...document.querySelectorAll('#nhanh .phim button, #nhanh .so, #nhanh .baodo, #nhanh .baovang')].filter(b => { const r = b.getBoundingClientRect(); return r.right > innerWidth || b.matches('.phim button, .so') && (r.bottom > innerHeight || r.top < 0); }).map(b => b.textContent)")
        if x or await J("document.documentElement.scrollWidth > innerWidth"): khuat.append((w, h, x))
    ok("ba thông báo cùng lúc, cửa sổ cỡ nào cũng vẫn thấy mã và đủ các nút", not khuat, khuat); await g.set_viewport_size({"width": 1920, "height": 850}); await J("void (navigator.clipboard.writeText = navigator.clipboard.__cu)"); await g.keyboard.press("c"); await g.wait_for_timeout(300); ok("bấm C chép được thì hết báo", CHUA not in chu(await bao("#nhanh main .baodo")) and await t.ghi_nho() == ds[A]); await g.keyboard.press("Escape"); await g.wait_for_timeout(300)

    # a registered class the school then cancelled, and a full class nobody can stand in for
    await t.mo_the(B); await bam(f"#ds [data-comp='{B}'] [data-viec=xong]", cho=600); await g.fill("#oMa", ds[A]); await bam("#fMa [value=cho]", cho=600); await so_moi({**day, ds[A]: 0}, "9:40", {ds[B]: "Hủy lớp"}); await bam("#buoc [data-tab=dk]"); x = await bao("#daXong .baodo"); ok("lớp đã đăng ký mà trường hủy thì báo đỏ", chu(x) == ["Trường ghi: Hủy lớp"], x); await g.click(f'[data-o="{B}"]'); x = chu(await bao("#theLop .baodo")); ok("thẻ của lớp đó cũng báo", x == ["Trường ghi: Hủy lớp"], x); await g.keyboard.press("Escape")
    x = await bao("#dsCho .baodo"); ok("lớp đang chờ mà không có lớp thay thì cũng báo đỏ", chu(x) == ["Không chờ được là không còn lớp nào thay"] and x[0]["comp"] == A, x)
    await J("[0, 1].forEach(i => document.querySelector(`[data-hang='${i}']`).click())"); await g.wait_for_function("TRANG.kq && !TRANG.kq.ok"); await g.set_viewport_size({"width": 390, "height": 844}); await g.wait_for_timeout(300); x = await bao("#luuy .baodo"); ok("chưa xếp được lịch thì báo đỏ trên đầu trang", len(x) == 1 and "Chưa xếp được lịch nào." in x[0]["chu"], x)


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
    cu = await J("(() => { const c = JSON.parse(JSON.stringify(TRANG.cd)); for (const k of ['banBe', 'daTich', 'cho', 'vanHet']) delete c[k]; for (const m of c.mon) delete m.cho; c.daDK = TRANG.xem.ds[0].lop[0]; return c; })()"); await J("c => { localStorage.setItem('xep-tkb:cd:20262', JSON.stringify({ cd: c })); for (const k of ['bo', 'cot', 'nguon']) localStorage.removeItem('xep-tkb:' + k); }", cu); await g.goto("about:blank"); await g.goto(URL); await g.wait_for_function("window.TRANG?.kq?.ok"); ok("cài đặt của bản cũ vẫn mở được", await J("TRANG.cd.mon.length") == 11 and await J("TRANG.xem.ds.filter(u => u.xong).length") == 1)


async def sap_cot(t):
    g = await t.mo(viewport={"width": 1600, "height": 900}); ok, bam, J = t.ok, t.bam, t.J; await t.tha("frc.xlsx"); await t.dung_bo(); T = await t.tong(); await t.du_phong()
    # cài đặt viết theo một kiểu để so: bỏ id và ô thứ để trống, vì hoàn tác thì trang đọc lại cài đặt từ đầu
    DANG = "JSON.stringify(TRANG.cd, (k, v) => k === 'id' || (k === 'thu' && !v.length) ? undefined : v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).sort()) : v)"; goc = await J(DANG)
    # nút Đặt lại của từng mục: làm khác đi, bấm Đặt lại thì mục đó về như đầu, hoàn tác thì trả lại
    mo = lambda: J("[...document.querySelectorAll('[data-datlai]:not([hidden])')].map(b => b.dataset.datlai).join()"); dl = lambda k: f"[data-datlai={k}]"; loai = "TRANG.cd.tieuChi.map(t => t.loai).join()"; con = lambda x: J(f"(() => {{ const c = TRANG.cd; return {x}; }})()")
    GOC8 = "som,nghi,tranh,tranh,itngay,trua,nhe,trong"; ok("mục nào chưa chỉnh thì không có nút Đặt lại", await mo() == "mon", await mo())
    await bam("#xuong-t1", "#bat-t4", "#bThemTC"); await g.select_option("#tcLoai", "cho"); await bam("#nSua [data-xong]", cho=600); ok("chỉnh rồi thì nút hiện ra", await mo() == "mon,uu", await mo()); truoc = await J(DANG)
    await bam(dl("uu"), cho=600); ok("Đặt lại thứ tự ưu tiên: đúng 8 tiêu chí gốc", await J(loai) == GOC8 and await con("c.tieuChi.every(t => t.bat) && new Set(c.tieuChi.map(t => t.id)).size === 8") and await t.tong() == T, await J(loai)); ok("đặt lại rồi thì nút ẩn đi, vẫn ở bước Ưu tiên", await J("document.body.dataset.buoc") == "uu" and await mo() == "mon", await mo()); await bam("#bHoan"); ok("hoàn tác thì về như vừa chỉnh", await J(DANG) == truoc); await bam(dl("uu"))
    await bam('[data-nghi="6.1"]', '[data-hang="2"]', cho=500); await bam(dl("ban"), cho=600); ok("Đặt lại buổi nghỉ và giờ bận", await con("c.ban.length") == 0 and await t.tong() == T)
    await bam("#dBan summary", "#bThemBanBe"); await g.fill("#bbTen", "An"); await g.fill("#bbMa", "178808"); await bam("#nSua [data-xong]", cho=600); await bam("#xuong-" + await con("c.tieuChi[0].id"), dl("uu"), cho=500); ok("Đặt lại ưu tiên mà đang có bạn: vẫn giữ Học chung với bạn ở đầu", await J(loai) == "chung," + GOC8); await bam(dl("banbe"), cho=600); ok("Đặt lại học chung: bỏ hết bạn và tiêu chí đi kèm", await con("c.banBe.length") == 0 and await J(loai) == GOC8)
    await bam("#dLoc summary"); await g.check("#boChuaMo"); await g.fill("#boGhi", "abc"); await g.press("#boGhi", "Tab"); await g.wait_for_timeout(500); await bam(dl("loc"), cho=600); ok("Đặt lại lọc lớp", await con("[c.ql.join(), c.boChuaMo, c.boGhi.join(), c.boKhoa.length].join('|')") == "CT CHUẨN|false|tài năng|0")
    m = (await t.lop("IT3040 TN"))["ma"]; await bam("#dGhim summary"); await g.fill("#oMa", m); await bam("#fMa [value=ghim]"); await t.du_phong(); k = await J("document.querySelector('#ds .lop').dataset.comp"); await t.mo_the(k); await bam(f'#ds [data-comp="{k}"] [data-viec=het]', cho=900); ok("ghim và dấu hết chỗ đều có", await con("c.ghim.length && c.hetCho.length") == 1); await bam(dl("ghim"), cho=600); ok("Đặt lại ghim: bỏ ghim và dấu hết chỗ", await con("c.ghim.length + c.hetCho.length + Object.keys(c.khung).length") == 0 and await t.tong() == T)
    await t.du_phong(); await bam("#bNhanh"); await g.keyboard.press("Enter"); await g.wait_for_timeout(700); await g.keyboard.press("x"); await g.wait_for_timeout(900); await g.keyboard.press("Escape"); await g.wait_for_timeout(300); k = await J("document.querySelector('#ds .lop:not(.tich)').dataset.comp"); await t.mo_the(k); await bam(f'#ds [data-comp="{k}"] [data-viec=xong]', cho=700); a = await con("[c.daTich.length > 0, c.hetCho.length, c.daDK.length > 0].join()"); await bam(dl("dk"), cho=700); ok("tập đăng ký xong bấm Đặt lại: hết dấu, TKB về như đầu", a == "true,1,true" and await con("c.daTich.length + c.hetCho.length + c.daDK.length") == 0 and await t.tong() == T, a)
    nay = await J(DANG); ok("đặt lại hết thì cài đặt giống hệt lúc đầu", nay == goc, [(k, v, json.loads(goc).get(k)) for k, v in json.loads(nay).items() if v != json.loads(goc).get(k)])
    await bam(dl("mon"), "#nSua [data-giu]", cho=1500); ok("Đặt lại môn, giữ môn: đủ 11 môn, ai dạy cũng được, không còn nhóm", await con("c.mon.length === 11 && !c.nhom.length && c.mon.every(m => !m.thay.length && !m.nhom && !m.bo.length)")); await bam("#bHoan", cho=700); await bam(dl("mon"), "#nSua [data-het]", cho=600); ok("Đặt lại môn, bỏ hết: trống như mới, bộ đã lưu vẫn còn", await con("c.mon.length") == 0 and await g.is_visible("#trong [data-bo-mon]") and await mo() == "", await mo()); await bam("#tin button", cho=900); ok("hoàn tác ngay trên lời báo", await J(DANG) == goc and await t.tong() == T)
    # kéo vạch giữa hai cột, ẩn bớt một cột
    r = lambda o: J("o => Math.round(document.querySelector(o).getBoundingClientRect().width)", o); hien = g.is_visible
    async def keo(dx):
        b = await g.locator(".vach").bounding_box(); x, y = b["x"] + 3, b["y"] + 120; await g.mouse.move(x, y); await g.mouse.down(); await g.mouse.move(x + dx, y, steps=6); await g.mouse.up(); await g.wait_for_timeout(150)
    kin = lambda: J("(() => { const m = document.querySelector('#hai'); return Math.abs([...m.children].reduce((s, x) => s + x.offsetWidth, 0) - m.clientWidth) <= 1 && m.scrollWidth <= m.clientWidth; })()"); chu = lambda: J("[...document.querySelectorAll('.o')].filter(o => o.clientWidth > 60 && [...o.children].some(x => /:\\d\\d/.test(x.textContent) && x.scrollWidth > x.clientWidth + 1)).map(o => o.textContent)")
    async def lai(): await g.reload(); await g.wait_for_function("window.TRANG?.kq?.ok"); await g.wait_for_timeout(300)
    ok("độ rộng gốc", await r("#ben") == 400 and await kin(), await r("#ben")); await keo(110); ok("kéo vạch: cột đổi đúng bằng quãng kéo", await r("#ben") == 510 and await kin(), await r("#ben")); ok("lịch vẽ lại theo độ rộng mới, giờ học không bị cắt", not await chu(), await chu())
    await keo(1500); ok("kéo quá tay: lịch không hẹp dưới 520", abs(await r("#lich") - 520) <= 14 and await kin(), await r("#lich")); ok("lịch hẹp nhất: giờ học vẫn không bị cắt", not await chu(), await chu()); await keo(-1500); ok("kéo quá tay: cột trái không hẹp dưới 340", await r("#ben") == 340); await lai(); ok("tải lại trang vẫn nhớ độ rộng", await r("#ben") == 340)
    await g.focus(".vach"); await g.keyboard.press("ArrowRight"); ok("chỉnh bằng phím mũi tên", await r("#ben") == 360); b = await g.locator(".vach").bounding_box(); await g.mouse.dblclick(b["x"] + 3, b["y"] + 120); await g.wait_for_timeout(200); ok("bấm đúp vạch thì về độ rộng gốc", await r("#ben") == 400)
    l0 = await r("#lich"); await g.hover(".vach"); await bam("[data-an=ben]"); ok("ẩn cột trái: lịch rộng ra, còn dải để mở lại", not await hien("#ben") and await r("#lich") > l0 + 300 and await hien("[data-hien=ben]") and await kin()); await lai(); ok("tải lại trang vẫn nhớ cột đang ẩn", not await hien("#ben")); await bam("[data-hien=ben]"); ok("bấm dải thì cột hiện lại", await hien("#ben") and await r("#lich") == l0); await g.hover(".vach"); await bam("[data-an=ben]"); await bam("#buoc [data-tab=dk]"); ok("cột trái đang ẩn, bấm một bước thì cột mở ra đúng bước đó", await hien("#ben") and await hien("#dangky"))
    await g.hover(".vach"); await bam("[data-an=lich]"); ok("ẩn lịch: cột trái lấp đầy", not await hien("#lich") and await kin() and await r("#ben") > 1500, await r("#ben")); await J("[0, 1].forEach(i => document.querySelector(`[data-hang='${i}']`).click())"); await g.wait_for_timeout(2500); ok("lịch đang ẩn mà không xếp được: lời giải thích vẫn hiện", not await J("TRANG.kq.ok") and await hien("#hong")); await bam("#bHoan", "#bHoan", cho=900); ok("xếp lại được thì lịch lại ẩn như cũ", await J("TRANG.kq.ok") and not await hien("#lich") and await hien("#ben"))
    await J("(() => { const k = 'xep-tkb:cd:20262', s = JSON.parse(localStorage[k]); s.cd.daDK = ['999999']; localStorage[k] = JSON.stringify(s); })()"); await lai(); ok("ẩn cột nào thì dòng lưu ý vẫn hiện", await hien("#luuy") and "999999" in await t.chu("#luuy")); await bam("#luuy button", cho=600); ok("bấm ngay trên lưu ý vẫn được", not await hien("#luuy"))
    await g.set_viewport_size({"width": 900, "height": 800}); await g.wait_for_timeout(400); ok("cửa sổ hẹp: bỏ qua phần ẩn cột, mỗi lúc một bước", await hien("#dangky") and not await hien("#lich") and not await g.locator(".dai:visible, .vach:visible").count()); await bam("#buoc [data-tab=lich]"); ok("cửa sổ hẹp: lịch là một bước riêng", await hien("#lich") and not await hien("#ben"))
    # widths and hidden columns saved by the three-column version
    await g.set_viewport_size({"width": 1600, "height": 900})
    for ten, cu, w in [("ẩn cột môn từ bản trước nữa", 0, 400), ("ẩn hai cột", {"an": ["tc", "li"], "w": {"tc": 320, "dk": 500}}, 400), ("cột môn đã kéo rộng", {"an": [], "w": {"tc": 452}}, 452), ("cài đặt hỏng", {"an": "<b>", "w": "x"}, 400)]: await J("c => localStorage.setItem('xep-tkb:cot', JSON.stringify(c))", cu); await lai(); ok(f"mở bản cũ, {ten}: đủ hai cột", await hien("#ben") and await hien("#lich") and await r("#ben") == w, await r("#ben"))


# The three steps, the class card and the menu, as a first-time student meets them
async def ba_buoc(t):
    g = await t.mo(viewport={"width": 1366, "height": 768}); ok, bam, J = t.ok, t.bam, t.J; hien = g.is_visible
    buoc = lambda: J("[document.body.dataset.buoc, [...document.querySelectorAll('#buoc [aria-current=step]')].map(b => b.dataset.tab).join(), [...document.querySelectorAll('#ben > section')].filter(x => x.offsetWidth).map(x => x.dataset.khoi).join()].join('|')"); la = lambda k: f"{k}|{k}|{k}"
    cam = lambda: J("[...document.querySelectorAll('body > header, #ben, #lich, #batdau')].flatMap(x => [...x.querySelectorAll('button.chinh')]).filter(b => b.checkVisibility()).map(b => b.textContent.trim()).join('|')")
    ok("mở lần đầu: một ô dán link, một nút", await g.locator("#batdau input[type=url]:visible").count() == 1 and await cam() == "Lấy TKB" and not await hien("main") and not await hien("#buoc"), await cam())
    await t.tha("frc.xlsx"); ok("có TKB: đứng ở bước 1, lịch mẫu chỉ chỗ lịch sẽ hiện", await buoc() == la("mon") and "sẽ hiện ở đây" in await t.chu("#trong") and not await hien("#bTiepUu"), await buoc())
    await g.fill("#oTim", "it3040"); await g.wait_for_timeout(100); await g.keyboard.press("Enter"); await g.wait_for_function("TRANG.kq?.ok"); await g.wait_for_timeout(300); ok("thêm môn đầu tiên là có lịch ngay", await hien("#luoi") and not await hien("#trong") and await cam() == "Tiếp: chọn ưu tiên", await cam())
    await bam("#bTiepUu"); ok("bấm Tiếp sang bước 2", await buoc() == la("uu") and await cam() == "Tiếp: đăng ký", (await buoc(), await cam())); await bam("#bTiepDK"); ok("bấm Tiếp sang bước 3", await buoc() == la("dk"), await buoc()); ok("bước 3 chỉ có một nút cam", await cam() == "Bắt đầu đăng ký", await cam())
    await g.reload(); await g.wait_for_function("window.TRANG?.kq?.ok"); await g.wait_for_timeout(300); ok("tải lại trang vẫn ở bước đang xem", await buoc() == la("dk")); await J("localStorage.setItem('xep-tkb:buoc', '\"<b>\"')"); await g.reload(); await g.wait_for_function("window.TRANG?.kq?.ok"); ok("bước đã lưu bị hỏng thì về bước 1", await buoc() == la("mon"), await buoc())
    # the card of every class stays inside the window and says the same as the list
    await t.dung_bo(); await t.du_phong(); lech = []
    for k in await J("[...new Set([...document.querySelectorAll('[data-o]')].map(o => o.dataset.o))]"):
        await g.click(f'[data-o="{k}"]'); await g.wait_for_timeout(60); x = await J("""k => { const p = document.querySelector('#theLop'), r = p.getBoundingClientRect(), o = document.querySelector(`[data-o="${k}"]`).getBoundingClientRect(), u = TRANG.xem.ds.find(u => u.comp === k); return p.matches(':popover-open') && r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight && (r.left >= o.right || r.right <= o.left) && p.textContent.includes(u.lop[0].at(-1)) && p.scrollHeight <= p.clientHeight + 1; }""", k)
        if not x: lech.append(k)
        await g.keyboard.press("Escape")
    ok("bấm lớp nào trên lịch cũng hiện thẻ, nằm gọn cạnh lớp đó", not lech, lech); ok("bấm Esc thì thẻ đóng", not await hien("#theLop"))
    k = await J("document.querySelector('[data-o]').dataset.o"); m = (await t.lop(k))["ma"]; await g.click(f'[data-o="{k}"]'); await g.click(f"#theLop [data-chep='{m}'] >> nth=0"); await g.wait_for_timeout(100); ok("bấm mã trên thẻ thì chép, thẻ vẫn mở", await t.ghi_nho() == m and await hien("#theLop"))
    await bam("#theLop [data-viec=het]", cho=900); ok("báo Hết chỗ ngay trên thẻ: đổi lớp, thẻ đóng", (await t.lop(k) or {}).get("ma") != m and not await hien("#theLop")); await bam("#bHoan", cho=900); await t.du_phong(); await g.click(f'[data-o="{k}"]'); await bam("#theLop [data-viec=xong]", cho=900); ok("báo Đã đăng ký ngay trên thẻ", (await t.lop(k))["xong"] and "✓" in await t.chu(f'[data-o="{k}"]')); await g.click(f'[data-o="{k}"]'); await bam("#theLop [data-viec=boxong]", cho=900); ok("bỏ dấu ngay trên thẻ", not (await t.lop(k))["xong"])
    await g.click(f'[data-o="{k}"]'); await bam("#theLop [data-viec=doi]"); ok("Đổi lớp khác trên thẻ: mở bảng chọn, thẻ đóng", await hien("#dsDoi") and not await hien("#theLop")); await bam("#dSua [data-dong]")
    # menu
    await g.click("#bMenu"); ok("nút ⋯ mở danh mục", await hien("#bXuat") and await hien("#bChia") and await hien("#bDung")); await g.keyboard.press("Escape"); ok("Esc đóng danh mục", not await hien("#bXuat")); await bam("#bDung"); ok("mở Cách dùng thì danh mục đóng", await hien("#dDung") and not await hien("#bXuat")); await bam("#dDung [data-dong]"); await bam("#menu [data-nap]"); ok("mở Dữ liệu TKB từ danh mục", await hien("#dNap") and "FRC" in await t.chu("#dsKho")); await bam("#dNap [data-dong]")
    # priorities: the row opens and closes, its buttons work, the numbers follow
    await bam("#buoc [data-tab=uu]", "#dong-t2"); ok("bấm một dòng ưu tiên thì hiện nút của dòng đó", await hien("#len-t2") and await hien("#bat-t2")); await bam("#dong-t5"); ok("mở dòng khác thì dòng trước đóng", await hien("#bat-t5") and not await g.locator("#bat-t2").count()); await bam("#len-t5"); ok("đưa lên một bậc, dòng vẫn mở", await J("TRANG.cd.tieuChi[3].id") == "t5" and await hien("#len-t5")); await bam("#dong-t5"); ok("bấm lại thì đóng", not await g.locator("#len-t5").count()); await bam("#bHoan")
    # nothing usable: one line per course with the exact reason, the first five ways out and the rest folded
    await J("[0, 1].forEach(i => document.querySelector(`[data-hang='${i}']`).click())"); await g.wait_for_function("TRANG.kq && !TRANG.kq.ok"); await g.wait_for_function("document.querySelector('#dangTim')?.textContent !== 'Đang tìm cách gỡ…'", timeout=60000); x = await t.chu("#hong"); ok("không xếp được: mỗi môn một dòng, nói đúng lý do", await g.locator("#hong .lydo li").count() >= 5 and "rơi vào giờ bận" in x and "đã hết chỗ" not in x, x); ok("bỏ từng buổi không đủ thì gợi ý bỏ hết buổi nghỉ", "Bỏ hết buổi nghỉ và giờ bận" in x, x)
    await bam("#buoc [data-tab=dk]"); ok("bước 3 lúc chưa có lịch: không còn nút chép hay bắt đầu", "Chưa có lịch" in await t.chu("#hDK") and not await hien("#bChep") and not await hien("#bNhanh")); await bam("#sua button >> nth=0", cho=1200); ok("bấm gợi ý thì xếp được lại", await J("TRANG.kq.ok") and await J("TRANG.cd.ban.length") == 0)
    d, b0, e0 = await J("(() => { const b = TRANG.xem.ds.find(u => u.hp === 'IT2030').buoi[0]; return [b.d, b.s, b.e]; })()"); await bam(f'[data-nghi="{d}.0"]', cho=300); await g.wait_for_function("TRANG.kq && !TRANG.kq.ok"); await g.wait_for_function("document.querySelector('#dangTim')?.textContent === ''", timeout=60000); n = await J("[document.querySelectorAll('#sua > button').length, document.querySelectorAll('#sua details button').length]"); x = await J("document.querySelector('#hong').textContent"); ok("có nhiều cách gỡ thì chỉ hiện năm cách, còn lại gấp gọn", n[0] <= 5 and (n[0] == 5 or not n[1]), n); ok("gọi tên buổi nghỉ thay vì ghi giờ", f"Bỏ nghỉ sáng T{d}" in x and "00:00" not in x, x); await bam("#bHoan", cho=900)
    # a change shows right away, and the old timetable can still be used while the new one is being worked out
    await J("document.querySelector('#buoc [data-tab=uu]').click()"); ok("bấm một buổi thì ô đổi ngay, không đợi tính xong", await J("(() => { document.querySelector('[data-nghi=\"7.0\"]').click(); return document.querySelector('[data-nghi=\"7.0\"]').getAttribute('aria-pressed') + document.querySelector('#bHoan').disabled; })()") == "truefalse"); await g.wait_for_timeout(900); await bam("#bHoan", cho=900)
    n0 = len(loi_js); x = await J("""async () => { document.querySelector('[data-sua="IT3040"]').click(); document.querySelector('#nSua [data-bo]').click(); const r = [document.querySelectorAll('#dsMon .mon').length, !!document.querySelector('[data-o="IT3040"]')]; document.querySelector('[data-an=ben]').click(); document.querySelector('[data-hien=ben]').click(); document.querySelector('[data-o="IT3040"]').click(); r.push(document.querySelector('#theLop').matches(':popover-open')); dispatchEvent(new Event('resize')); await new Promise(x => setTimeout(x, 1500)); r.push(!!document.querySelector('[data-o="IT3040"]')); return r.join(); }"""); ok("vừa bỏ môn mà bấm ngay vào lịch cũ: thẻ vẫn mở, không lỗi, tính xong thì môn đó mất", x == "10,true,true,false" and len(loi_js) == n0, (x, loi_js[n0:])); await bam("#bHoan", cho=900)
    # one thing at a time on a narrow window, nothing sticks out sideways at any width
    tran = []
    for w, h in [(1920, 1080), (1366, 768), (1240, 720), (1100, 700), (1000, 700), (999, 700), (700, 800), (600, 800), (390, 844), (340, 640)]:
        await g.set_viewport_size({"width": w, "height": h}); await g.wait_for_timeout(200)
        for k in ["mon", "uu", "dk", "lich"]:
            if k == "lich" and w >= 1000: continue
            await J("k => document.querySelector(`#buoc [data-tab=${k}]`).click()", k); await J("document.querySelectorAll('#ben details').forEach(d => d.open = true)"); await g.wait_for_timeout(60)
            x = await J("""() => { const r = [], W = document.documentElement.clientWidth; if (document.documentElement.scrollWidth > W) r.push('trang rộng hơn cửa sổ ' + document.documentElement.scrollWidth); for (const e of document.querySelectorAll('header *, #ben *, #lich *')) { if (!e.offsetWidth || e.closest('.canh, .o, select, svg')) continue; const b = e.getBoundingClientRect(); if (b.right > W + 1 || b.left < -1) r.push('lòi ra: ' + e.tagName + ' ' + (e.id || e.className) + ' ' + Math.round(b.right)); else if (e.matches('button, h1, h2, h3, b, label') && e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== 'inline') r.push('chữ bị tràn: ' + e.textContent.slice(0, 30)); } const n = document.querySelectorAll('#ben > section').length && [...document.querySelectorAll('#ben > section, #lich')].filter(x => x.offsetWidth).length; if (n !== (innerWidth >= 1000 ? 2 : 1)) r.push('hiện ' + n + ' phần'); for (const e of document.querySelectorAll('.o span:not(:last-child)')) if (e.scrollWidth > e.clientWidth) r.push('dòng giữa ô bị cắt: ' + e.textContent); for (const e of document.querySelectorAll('.o:not(.doc)')) if (e.scrollHeight > e.clientHeight + 1) r.push('chữ cao hơn ô: ' + e.textContent); return [...new Set(r)].slice(0, 4); }""")
            if x: tran.append((w, k, x))
    ok("mọi bề rộng từ 340 tới 1920: không tràn ngang, không chữ nào bị cắt", not tran, tran[:4])
    await g.set_viewport_size({"width": 390, "height": 844}); await J("document.querySelector('#buoc [data-tab=uu]').click()"); await bam(f'[data-nghi="{d}.0"]', cho=900); x = await J("(() => { const a = document.querySelector('#tin').getBoundingClientRect(), b = document.querySelector('[data-khoi=uu] .chan').getBoundingClientRect(); return a.bottom <= b.top && a.left >= 0 && a.right <= innerWidth; })()"); ok("màn hình hẹp: lời báo không che nút dưới cùng", x); ok("màn hình hẹp: báo chưa xếp được và chỉ tới lý do", "Chưa xếp được lịch nào" in await t.chu("#luuy")); await bam("#luuy button:has-text('Xem lý do')"); ok("bấm Xem lý do thì sang bước Lịch", await hien("#hong") and "Chưa xếp được lịch nào" not in (await t.chu("#luuy") if await hien("#luuy") else "")); await bam("#bHoan", cho=900)
    await g.set_viewport_size({"width": 1366, "height": 768}); await g.wait_for_timeout(300); ok("đang ở bước Lịch mà cửa sổ rộng ra thì về bước 1", await buoc() == la("mon"), await buoc())
    # the fast screen next to the school's page: whatever the window size, every action button is in sight without scrolling
    await J("document.querySelector('#bNhanh').click()"); khuat = []
    for w, h in [(1920, 950), (1366, 650), (1100, 720), (1093, 500), (1024, 600), (960, 950), (768, 700), (683, 650), (390, 800)]:
        await g.set_viewport_size({"width": w, "height": h}); await g.wait_for_timeout(80); x = await J("[...document.querySelectorAll('#nhanh .phim button, #nhanh .so')].filter(b => { const r = b.getBoundingClientRect(); return r.bottom > innerHeight || r.right > innerWidth || r.top < 0; }).map(b => b.textContent)")
        if x: khuat.append((w, h, x))
    ok("đăng ký nhanh ở mọi cỡ cửa sổ: mã và đủ các nút nằm trong màn hình", not khuat, khuat); await g.set_viewport_size({"width": 683, "height": 650}); ok("cửa sổ nửa màn hình vẫn ghi phím tắt", await hien("#nhanh .phim kbd >> nth=0")); await g.keyboard.press("Escape"); await g.set_viewport_size({"width": 1366, "height": 768})


async def loai_file(t):
    f = await t.mo(); ok, J = t.ok, t.J; loi = lambda: t.chu("#batdau .loi")
    for ten, file, chu in [("file không phải Excel", "gia-xlsx.xlsx", "không phải file .xlsx"), ("file .xls đời cũ", "doi-cu.xlsx", ".xls đời cũ"), ("Excel nhưng không phải TKB", "khong-phai-tkb.xlsx", "Mã_lớp"), ("thiếu cột thì nói thiếu cột nào", "thieu-cot.xlsx", "Thời_gian")]: await t.tha(file); ok(ten, chu in await loi(), await loi())
    # a file dropped anywhere on the start page, and the picker by keyboard alone
    KEO = """([b, ten]) => { const d = new DataTransfer(); d.items.add(new File([Uint8Array.from(atob(b), c => c.charCodeAt(0))], ten)); const o = document.querySelector('#batdau:not([hidden]) h2') || document.querySelector('#lich'); for (const v of ['dragover', 'drop']) o.dispatchEvent(new DragEvent(v, { bubbles: true, cancelable: true, dataTransfer: d })); }"""; goi = lambda ten: [base64.b64encode(open(F(ten), "rb").read()).decode(), ten]
    k = await t.mo(); await k.focus("#batdau .fLink button"); await k.keyboard.press("Tab"); ok("bấm Tab tới được chỗ chọn file", await t.J("document.activeElement.matches('#batdau .oFile')")); await t.J(KEO, goi("frc.xlsx")); await k.wait_for_function("TRANG.DL", timeout=30000); await k.wait_for_timeout(300); ok("kéo thả file vào giữa trang mở đầu", await k.is_visible("#oTim") and not await t.J("document.body.classList.contains('keoFile')")); await t.J(KEO, goi("truong-moi.xlsx")); await k.wait_for_function("document.querySelector('#tin').textContent.startsWith('Đã nạp file trường')", timeout=30000); await k.wait_for_timeout(300); a = await k.is_visible("#dNap"); await t.bam("#menu [data-nap]"); x = await t.chu("#dsKho"); ok("đang dùng mà thả thêm file thì ghép luôn, xong thì hộp dữ liệu tự đóng", not a and "FRC" in x and "trường" in x, (a, x)); t.g, t.J = f, f.evaluate
    await t.tha("truong-cu.xlsx"); await t.dung_bo(); ok("chỉ có file trường: nói cần file FRC để có tên thầy cô", "không ghi tên thầy cô" in await t.chu("#hong")); ok("nhận ra lớp hủy ghi kiểu của trường", await J("Object.values(TRANG.LOP).some(c => c.huy)"))
    await t.tha("frc.xlsx"); T = await t.tong(); ok("thêm FRC mới hơn: số theo FRC, đủ thầy cô", T > 0 and await J("Object.values(TRANG.LOP).every(c => c.nguon === 'frc')")); await t.tha("truong-moi.xlsx"); ok("file trường mới hơn: số theo trường, thầy cô vẫn theo FRC", await J("Object.values(TRANG.LOP).every(c => c.nguon === 'truong') && Object.values(TRANG.LOP).some(c => c.gv)")); ok("tuần bị file trường cắt cụt được bù từ FRC", await J("TRANG.DL.lop.every(c => c[12].every(b => !b[5]))"))
    ct = lambda: J("Object.fromEntries([...document.querySelectorAll('#locQL label')].map(l => [l.querySelector('input').value, [l.querySelector('input').checked, l.querySelector('small').textContent]]))"); c = await ct(); ok("lọc lớp: đủ mọi chương trình của kỳ, chỉ tích CT CHUẨN", set(c) == {"CT CHUẨN", "ELITECH", "CTDT TÀI NĂNG", "SIE", "KSCSDT"} and [k for k, v in c.items() if v[0]] == ["CT CHUẨN"] and c["SIE"][1] == "0 lớp" and c["CT CHUẨN"][1] != "0 lớp", c)
    await J("document.querySelector('#dLoc').open = true"); await f.check('#locQL [value="SIE"]'); await f.wait_for_timeout(500); ok("tích thêm một chương trình", await J("TRANG.cd.ql.join()") == "CT CHUẨN,SIE"); await f.fill("#oTim", "EE2012Q"); await f.wait_for_timeout(100); ok("môn của chương trình đã tích thì hiện số lớp", "1 lớp" in await t.chu("#goi")); await f.keyboard.press("Escape")
    for q in ("ELITECH", "CTDT TÀI NĂNG", "KSCSDT"): await f.check(f'#locQL [value="{q}"]'); await f.wait_for_timeout(500)
    ok("tích hết là mọi chương trình", await J("!TRANG.cd.ql.length") and "mọi chương trình" in await t.chu("#tLoc")); await t.bam('[data-datlai="loc"]'); ok("đặt lại thì chỉ còn CT CHUẨN", [k for k, v in (await ct()).items() if v[0]] == ["CT CHUẨN"])
    await t.tha("truong-cu.xlsx"); ok("thả lại file cũ hơn thì giữ bản đang có", "cũ hơn bản đang có" in await t.chu("#tin"), await t.chu("#tin"))
    await t.tha("ky-sau.xlsx"); ok("file kỳ mới: tạo kỳ mới, giữ ưu tiên, chưa có môn", await J("TRANG.ky === '20271' && !TRANG.cd.mon.length && TRANG.cd.tieuChi.length === 8 && document.querySelectorAll('#sKy option').length === 2")); await f.fill("#oTim", "IT3040 IT3070 MI1131 PE2101"); await f.keyboard.press("Enter"); await f.wait_for_timeout(1200); ok("kỳ mới (tuần 2 đến 21) xếp được", await J("TRANG.kq.ok")); await f.select_option("#sKy", "20262"); await f.wait_for_timeout(600); ok("quay lại kỳ cũ vẫn còn môn", await J("TRANG.cd.mon.length") == 11)
    x = "<img src=x onerror=window.__xau=1>"; xau = os.path.join(tempfile.mkdtemp(), "xau.json")
    json.dump({"xepTKB": 1, "ky": "20262", "cd": {"mon": [{"ma": "IT3040", "thay": [x], "uu": 1, "cho": [x, "chinh"]}], "cho": [x, "1" + x], "vanHet": {"100007": x, x: "1/1/1"}, "nhom": [{"id": x, "ten": x, "chon": x}], "ban": [{"d": x, "s": 1, "e": 2}], "ghim": [x], "daTich": [x], "banBe": [{"ten": x, "ma": [x, "100001"]}, x], "tieuChi": [{"loai": "tranh", "tu": x, "den": 5, "id": x}, {"loai": "lien", "phut": x, "id": "z"}], "khung": {"IT3040 " + x: "x"}}, "file": [{"ky": "20262", "loai": "frc", "luc": 9e12, "mon": {"IT3040": [x, x]}, "lop": [["1" + x, "", "IT3040", "LT+BT", x, x, x, x, "CT CHUẨN", x, 1, 50, [[2, 405, 500, "25-30" + x, x]], 9e12]]}]}, open(xau, "w"))
    q = await t.mo(); await t.tha(xau); await t.J("document.querySelectorAll('details').forEach(d => d.open = true)"); await q.click('[data-sua="IT3040"]'); await q.wait_for_timeout(500); await t.J("document.querySelectorAll('dialog').forEach(d => d.close())"); await t.J("document.querySelector('#bNhanh').click()"); await q.wait_for_timeout(500); ok("file người khác gửi có cài mã lạ thì không chạy", not await t.J("window.__xau || document.images.length"))


PHAN = {"thaotac": (thao_tac, "Thao tác chính"), "nhanh": (nhanh, "Đăng ký nhanh và lớp dự phòng"), "link": (link, "Link tự cập nhật"), "cho": (cho_cho, "Lớp đã đăng ký và lớp chờ chỗ"), "noibat": (noi_bat, "Thông báo quan trọng phải nổi bật"), "sapcot": (sap_cot, "Đặt lại và sắp cột"), "buoc": (ba_buoc, "Ba bước, thẻ lớp, mọi bề rộng"), "tuychon": (tuy_chon, "Buổi nghỉ, bạn bè, bộ môn, lịch"), "file": (loai_file, "Các loại file")}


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
