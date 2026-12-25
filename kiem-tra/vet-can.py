"""Kiểm tra độc lập với js/giai.js: tự đọc file .xlsx, tự lọc, tự ghép lớp, duyệt MỌI tổ hợp rồi so với kết quả của trang.
Chạy sau tinh.mjs: python3 vet-can.py <file.xlsx>"""
import itertools, json, os, re, sys, warnings
from collections import defaultdict
import openpyxl

warnings.filterwarnings("ignore", module="openpyxl")
RA = os.path.join(os.path.dirname(os.path.abspath(__file__)), "file"); TEP = sys.argv[1] if len(sys.argv) > 1 else os.path.join(RA, "frc.xlsx")
def doc(p):                                                                  # mỗi dòng thành một dict toàn chữ, "NULL" coi như trống
    for ws in openpyxl.load_workbook(p, read_only=True).worksheets:
        cot, r = None, []
        for h in ws.iter_rows(values_only=True):
            v = ["" if x is None or str(x) == "NULL" else re.sub(r"^(-?\d+)\.0+$", r"\1", str(x).strip()) for x in h]
            if cot is None:
                t = [x.replace(" ", "_") for x in v]
                if "Mã_lớp" in t and "Mã_HP" in t: cot = t
            elif any(v): r.append(dict(zip(cot, v + [""] * (len(cot) - len(v)))))
        if cot: return r
D = doc(TEP); BO = json.load(open(os.path.join(RA, "bo-nho.json"), encoding="utf-8"))
for o in D: o.setdefault("Khóa", ""); o.setdefault("Giảng_viên", "")
ph = lambda t: int(t[:2]) * 60 + int(t[2:])
def tuan(t):
    s = set()
    for p in t.replace(" ", "").split(","):
        if "-" in p:
            a, b = map(int, p.split("-")); a = b - 1 if a > b else a; s |= set(range(a, b + 1))
        elif p: s.add(int(p))
    return frozenset(s)
L = {}
for o in D:
    c = L.setdefault(o["Mã_lớp"], dict(ma=o["Mã_lớp"], kem=o["Mã_lớp_kèm"], hp=o["Mã_HP"], loai=("Đ" + o["Loại_lớp"][1:] if o["Loại_lớp"].startswith("DA") else o["Loại_lớp"]), ghi=o["Ghi_chú"], tt=o["Trạng_thái"], khoa=[k.strip() for k in o["Khóa"].split(",") if k.strip()], ql=o["Mã_QL"], gv=[g.strip() for g in o["Giảng_viên"].split(",") if g.strip()], con=int(o["SL_Max"] or 0) - int(o["SLĐK"] or 0), b=[]))
    if o["Thời_gian"] and o["Thứ"]:
        a, b = o["Thời_gian"].split("-"); x = (int(o["Thứ"]), ph(a), ph(b), tuan(o["Tuần"]))
        if x not in c["b"]: c["b"].append(x)
CON = defaultdict(list)
for c in L.values():
    if c["kem"] and c["kem"] != c["ma"]: CON[c["kem"]].append(c)
for m, l in CON.items():
    if m in L: L[m]["con"] = sum(max(0, c["con"]) for c in l if c["tt"] != "Hủy lớp")
MON = defaultdict(list)
for c in L.values(): MON[c["hp"]].append(c)
trung = lambda A, B: any(x[0] == y[0] and x[1] < y[2] and y[1] < x[2] and x[3] & y[3] for x in A for y in B)
def chi_so(buoi, tc, lech):
    ng = defaultdict(list)
    for d, s, e, w in buoi:
        for t in w: ng[(t, d)].append((s, e))
    for l in ng.values(): l.sort()
    r = []
    for t in tc:
        if not t["bat"]: continue
        k = t["loai"]; thu = t.get("thu") or range(2, 9)
        if k == "som": r.append(sum(s <= t["gio"] for l in ng.values() for s, e in l))
        elif k == "nghi": r.append(sum(d in t["thu"] for _, d in ng))
        elif k == "tranh":
            p = [sum(max(0, min(e, t["den"]) - max(s, t["tu"])) for s, e in l) for (_, d), l in ng.items() if d in thu]; r += [sum(x > 0 for x in p), sum(p)]
        elif k == "itngay": r.append(len(ng))
        elif k == "trua": r.append(sum(any(e == t["tan"] for s, e in l) and any(s == t["vao"] for s, e in l) for l in ng.values()))
        elif k == "nhe":
            q = [l for (_, d), l in ng.items() if d in t["thu"]]; r += [len(q), sum(e - s for l in q for s, e in l), sum(max(0, t["moc"] - max(e for s, e in l)) for l in q)]
        elif k == "trong": r.append(sum(b[0] - a[1] for l in ng.values() for a, b in zip(l, l[1:]) if (a[0] < 720) == (b[0] < 720)))
        elif k == "qua": r.append(sum(sum(e - s for s, e in l) > t["phut"] for l in ng.values()))
        elif k == "thay": r.append(lech)
    return r
def phuong_an(cd):
    het, dk = set(cd["hetCho"]), set(cd["daDK"]); cominh = lambda c: c["tt"] != "Hủy lớp" and (not cd["ql"] or c["ql"] in cd["ql"]) and not (cd["boKhoa"] and c["khoa"] and all(k in cd["boKhoa"] for k in c["khoa"])) and not (cd["boChuaMo"] and c["tt"] == "Kết thúc ĐK") and not any(g.lower() in c["ghi"].lower() for g in cd["boGhi"])
    dung = lambda c: c["ma"] in dk or (c["ma"] not in het and c["con"] > 0 and cominh(c) and not any(x["d"] == b[0] and b[1] < x["e"] and x["s"] < b[2] for b in c["b"] for x in cd["ban"]))
    coThay = any(t["loai"] == "thay" and t["bat"] for t in cd["tieuChi"]); r = {}; phan = {}
    for m in cd["mon"]:
        ds = MON[m["ma"]]; P = defaultdict(list); co = set()
        for c in ds:
            rieng = not c["kem"] or c["kem"] == c["ma"]
            if c["loai"] == "LT" and rieng and c["ma"] in CON: continue
            p = "chinh" if c["loai"] in ("LT", "LT+BT") or not rieng else c["loai"]
            if cominh(c): co.add(p)
            if rieng: P[p].append((c,))
            elif c["kem"] in L: P[p].append((L[c["kem"]], c))
        phan[m["ma"]] = co; dau = "chinh" if "chinh" in co else (min(co) if co else None)
        lb = {g for c in ds if c["loai"] == "LT+BT" for g in c["gv"]}
        for p, l in P.items():
            k = m["ma"] if p == "chinh" else m["ma"] + " " + p
            l = [x for x in l if (x[-1]["ma"] in dk or all(dung(c) for c in x)) and not (len(x) > 1 and trung(x[0]["b"], x[1]["b"]))]
            if not l: continue
            chu = lambda x: tuple(tuple(sorted((b[0], b[1], b[2], tuple(sorted(b[3]))) for b in c["b"])) for c in x)
            khoa = False
            for tap in (cd["daDK"], cd["ghim"]):
                ma = [z for z in tap if any(z == c["ma"] for x in P[p] for c in x)]
                if ma and not khoa:
                    q = [x for x in l if all(any(c["ma"] == z for c in x) for z in ma)]
                    if q: l = q; khoa = True
            if p in m["bo"] and not khoa: continue
            if k in cd["khung"] and not khoa:
                kieu, gio = cd["khung"][k].split("|")[1:]; f = lambda x: ("LT, " + x[1]["loai"] if len(x) > 1 else x[0]["loai"]) == kieu and "/".join("+".join(sorted(f"{b[0]}.{b[1]}.{b[2]}.{T[(c['ma'], b)]}" for b in c["b"])) for c in x) == gio
                q = [x for x in l if f(x)]
                if q: l = q; khoa = True
            dt = lambda x: any(g in m["thay"] and (len(x) == 1 or g not in lb) for g in x[0]["gv"])
            if m["thay"] and p == dau and not m["uu"] and not khoa: l = [x for x in l if dt(x)]
            if not l: continue
            gop = defaultdict(list)
            for x in l: gop[(len(x), x[0]["loai"], x[-1]["loai"], chu(x), 1 if m["thay"] and p == dau and m["uu"] and coThay and not dt(x) else 0)].append(x)
            r[k] = [(sum((c["b"] for c in v[0]), []), key[4], "/".join(sorted("+".join(c["ma"] for c in x) for x in v)), bool(khoa)) for key, v in gop.items()]
    return r, phan
T = {}
for o in D:
    if o["Thời_gian"] and o["Thứ"]:
        a, b = o["Thời_gian"].split("-"); q = []
        for p in o["Tuần"].replace(" ", "").split(","):
            if "-" in p:
                x, y = map(int, p.split("-")); p = f"{y-1}-{y}" if x > y else p
            q.append(p)
        T.setdefault((o["Mã_lớp"], (int(o["Thứ"]), ph(a), ph(b), tuan(o["Tuần"]))), ",".join(q))
sai = 0; boqua = 0; tongTH = 0
for i, x in enumerate(BO):
    cd, kq = x["cd"], x["kq"]; pa, phan = phuong_an(cd); khoaMon = {k.split(" ")[0] for k, l in pa.items() if l[0][3]}
    can = lambda m: [m["ma"] if p == "chinh" else f'{m["ma"]} {p}' for p in (phan[m["ma"]] or {"chinh"}) if p not in m["bo"] or (pa.get(m["ma"] if p == "chinh" else f'{m["ma"]} {p}') or [(0, 0, 0, False)])[0][3]]
    batbuoc = [m for m in cd["mon"] if not m["nhom"]]; nhom = []
    for g in cd["nhom"]:
        ds = [m for m in cd["mon"] if m["nhom"] == g["id"]]; k = min(g["chon"], len(ds)); ep = [m for m in ds if m["ma"] in khoaMon]; lich = lambda m: any(any(u[0] for u in pa.get(q, [])) for q in can(m)); con = [m for m in ds if m not in ep and can(m) and all(q in pa for q in can(m))]; cl = [m for m in con if lich(m)]; kl = [m for m in con if not lich(m)]; t = max(k, len(ep)) - len(ep)
        if len(con) < t: nhom.append([]); continue
        them = kl[:max(0, t - len(cl))]; nhom.append([tuple(ep) + tuple(them) + c for c in itertools.combinations(cl, t - len(them))] if ds else [()])
    best, tap = None, []; so = 0; qua = False
    for cach in itertools.product(*nhom):
        comps = [k for m in batbuoc + [m for c in cach for m in c] for k in can(m)]
        if any(k not in pa for k in comps): continue
        co = [k for k in comps if any(u[0] for u in pa[k])]; ko = [k for k in comps if k not in co]     # môn không lớp nào có lịch: không ảnh hưởng tiêu chí
        if any(not can(m) for c in cach for m in c): continue
        if any(not any(u[0] for u in pa[k]) for c in cach for m in c for k in can(m)) and len(ko): 
            pass
        co.sort(key=lambda k: len(pa[k])); 
        def di(j, buoi, ch, lech):
            global tongTH
            nonlocal_ = None
            if j == len(co):
                nut[0] += 1; v = chi_so(buoi, cd["tieuChi"], lech)
                if kqb[0] is None or v < kqb[0]: kqb[0] = v; kqb[1] = [ch]
                elif v == kqb[0]: kqb[1].append(ch)
                return
            for b, l, ma, _ in pa[co[j]]:
                if b and nut[0] < 60000 and not trung(b, buoi): di(j + 1, buoi + b, ch + [ma], lech + l)
        nut = [so]; kqb = [best, tap]; di(0, [], [], 0); best, tap = kqb; so = nut[0]; qua |= so >= 60000
    if qua: boqua += 1; continue
    tongTH += so; coKhongLich = any(k for m in cd["mon"] for k in can(m) if k in pa and not any(u[0] for u in pa[k]))
    if (best is not None) != kq["ok"]:
        if coKhongLich: boqua += 1; continue
        sai += 1; print("LỆCH có/không", i, best, kq["ok"], kq["thieu"], [m["ma"] + str(m["nhom"]) for m in cd["mon"]], {k: len(v) for k, v in pa.items()}); continue
    if best is None: continue
    if coKhongLich and len(tap) != kq["tong"]: boqua += 1; continue
    a = sorted(tuple(sorted(t)) for t in tap); b = kq["tkb"] and sorted(tuple(sorted(t)) for t in kq["tkb"])
    if best != kq["cs"] or len(tap) != kq["tong"] or kq["lech"] or not kq["chac"] or (b is not None and not coKhongLich and a != b): sai += 1; print("LỆCH", i, best, kq["cs"], len(tap), kq["tong"], kq["chac"], [m["ma"] for m in cd["mon"]], cd["khung"], cd["ghim"], cd["daDK"]) if sai < 8 else None
print(f"3. Vét cạn bằng Python: {len(BO)} cài đặt, {tongTH} tổ hợp, lệch {sai}, bỏ qua {boqua} (quá nhiều tổ hợp hoặc môn không có lịch)")
sys.exit(1 if sai else 0)
