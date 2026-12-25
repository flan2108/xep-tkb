"""Tạo file TKB giả để kiểm tra trang. Mã môn và tên môn là thật, còn lớp, giờ, sĩ số, thầy cô đều bịa.
Các file tạo ra bắt chước đúng những chỗ khác nhau giữa file của trường và file FRC đã gặp ở kỳ 20262."""
import csv, datetime, os, random, re, sys
import openpyxl

RA = os.path.join(os.path.dirname(os.path.abspath(__file__)), "file"); os.makedirs(RA, exist_ok=True); R = random.Random(20262)
COT_FRC = "Kỳ,Trường_Khoa_Viện,Mã_lớp,Mã_lớp_kèm,Mã_HP,Tên_HP,Tên_HP_Tiếng_Anh,Khối_lượng,TCHP,Ghi_chú,Buổi_số,Thứ,Thời_gian,BĐ,KT,Kíp,Tuần,Phòng,Cần_TN,SLĐK,SL_Max,Lớp_đầy,Trạng_thái,Loại_lớp,Khóa,Đợt_mở,Mã_QL,TeachingType,Giảng_viên,Tgian_Update".split(",")
COT_TRUONG = "Kỳ,Trường_Viện_Khoa,Mã_lớp,Mã_lớp_kèm,Mã_HP,Tên_HP,Tên_HP_Tiếng_Anh,Khối_lượng,Ghi_chú,Buổi_số,Thứ,Thời_gian,BĐ,KT,Kíp,Tuần,Phòng,Cần_TN,SLĐK,SL_Max,Trạng_thái,Loại_lớp,Đợt_mở,Mã_QL,TeachingType,Chú ý".split(",")
# mã, tên, số lớp LT+BT, số lớp LT (mỗi lớp 2-3 BT học xen tuần), số lớp TN, thầy cô chỉ có đúng một lớp LT+BT
MON = [("IT2030", "Technical Writing and Presentation", 6, 0, 0, "Thầy Riêng Một"), ("IT3040", "Kỹ thuật lập trình", 7, 0, 11, "Cô Riêng Hai"), ("IT3070", "Nguyên lý hệ điều hành", 6, 0, 0, "Thầy Riêng Ba"), ("IT3080", "Mạng máy tính", 6, 0, 11, "Cô Riêng Bốn"), ("IT3190", "Nhập môn Học máy và khai phá dữ liệu", 5, 0, 0, ""), ("MI1131", "Giải tích III", 14, 6, 0, "Thầy Riêng Năm"),
       ("PE2101", "Bóng chuyền 1", 30, 0, 0, ""), ("PE2201", "Bóng đá 1", 30, 0, 0, ""), ("PE2501", "Cầu lông 1", 26, 0, 0, ""), ("SSH1141", "Lịch sử Đảng cộng sản Việt Nam", 4, 12, 0, ""), ("SSH1131", "Chủ nghĩa xã hội khoa học", 4, 12, 0, ""),
       ("MI1121", "Giải tích II", 12, 10, 0, ""), ("PH1110", "Vật lý đại cương I", 2, 12, 24, ""), ("SSH1111", "Triết học Mác - Lênin", 4, 20, 0, ""), ("IT1110", "Tin học đại cương", 12, 0, 22, ""), ("EM1170", "Pháp luật đại cương", 16, 0, 0, ""), ("EE3491", "Kỹ thuật lập trình", 3, 0, 4, "")]
GIO = ["0645-0910", "0645-0815", "0825-0955", "0920-1145", "1015-1145", "1230-1455", "1230-1400", "1410-1730", "1505-1730", "1600-1730"]; GIO_PE = ["0645-0745", "0800-0900", "0915-1015", "1030-1130", "1230-1330", "1345-1445", "1500-1600", "1615-1715"]
DAY, CHAN, LE = "22,25-31,33-40", "26,28,30,33,35,37,39,41", "25,27,29,31,34,36,38,40"
dong, ma = [], [100000]
CHAC = {"IT2030": (3, "0645-0955", DAY), "IT3040": (4, "0645-0815", DAY), "IT3070": (2, "1410-1730", DAY), "IT3080": (6, "0920-1145", DAY), "IT3190": (6, "1410-1730", DAY), "MI1131": (4, "0825-0955", DAY)}   # lớp đầu của các môn này không trùng nhau và còn chỗ, để bộ môn trong trang.py luôn xếp được

def lop(hp, ten, loai, buoi, kem=None, gv="", ql="CT CHUẨN", khoa="K70", ghi="", tt=None, phong=None, chac=False):
    ma[0] += 1; m = str(ma[0]); mx = R.choice([40, 50, 80, 120]) if loai != "TN" else 40; dk = 0 if khoa == "K71" else R.randint(5, mx - 15) if chac else min(mx, R.choice([0, 1, 1, 1, 1, 2]) and R.randint(0, mx + 4))
    for i, (d, g, t) in enumerate(buoi or [("", "", "")]):
        dong.append({"Kỳ": "20262", "Trường_Khoa_Viện": "TEST", "Mã_lớp": m, "Mã_lớp_kèm": {None: m, "": ""}.get(kem, kem), "Mã_HP": hp, "Tên_HP": ten, "Khối_lượng": "3(3-1-0-6)", "Ghi_chú": ghi, "Buổi_số": str(i + 1), "Thứ": str(d), "Thời_gian": g, "Tuần": t, "Phòng": phong or f"D{R.randint(3, 9)}-{R.randint(1, 5)}0{R.randint(1, 8)}", "SLĐK": str(dk), "SL_Max": str(mx), "Trạng_thái": tt or ("Đang xếp TKB" if loai == "LT" else "Kết thúc ĐK" if khoa == "K71" else "Đăng ký"), "Loại_lớp": loai, "Khóa": khoa, "Đợt_mở": "A", "Mã_QL": ql, "Giảng_viên": gv, "Tgian_Update": "2026-12-24 08:05:40"})
    return m

thu = lambda: R.choice([2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7]); kh = lambda: R.choice(["K70", "K70", "K69", "K69, K70", "K71", ""]); GV = [f"Giảng viên {i:02d}" for i in range(1, 60)]
for hp, ten, nl, nlt, ntn, rieng in MON:
    pe = hp.startswith("PE")
    for i in range(nl):
        ql = "CT CHUẨN" if i < nl * .8 else R.choice(["ELITECH", "CTDT TÀI NĂNG"]); g = GIO_PE if pe else GIO; chac = i == 0 and hp in CHAC; b = [CHAC[hp] if chac else (thu(), R.choice(g), R.choice([DAY, "25-31,33-41"]))]
        if hp in ("EM1170", "IT1110") and i % 3 == 0: b.append((b[0][0] % 6 + 2 if b[0][0] != 7 else 3, R.choice(g), "25-31,33-38"))      # vài lớp học 2 buổi một tuần
        lop(hp, ten, "LT+BT", b, gv=rieng if rieng and i == 0 else "" if pe else R.choice(GV), ql=ql, khoa="K70" if i == 0 else kh(), ghi="Tài năng TEST" if i == 1 and hp == "IT3040" else "", tt="Hủy lớp" if i == 2 and nl > 5 else None, phong="SVD" if pe else None, chac=chac)
    for i in range(nlt):
        d, g, k, v = thu(), R.choice(GIO), kh(), R.choice(GV); x = lop(hp, ten, "LT", [(d, g, CHAN if i % 3 else "25-31,33-41")], kem="", gv=v, khoa=k)
        for j in range(R.randint(2, 3)): lop(hp, ten, "BT", [(d, g, LE)] if i % 3 and j == 0 else [(thu(), R.choice(GIO), LE)], kem=x, gv=v, khoa=k)
    for i in range(ntn): lop(hp, ten, "TN", [(thu(), R.choice(["0645-0915", "0915-1145", "1230-1500", "1500-1730"]), R.choice(["31,34,36,38,40", "30,33,35,37,39"]))], ghi=f"{hp}-N{i + 1:02d}", khoa=kh())
for i in range(5): lop("ET3271", "Đồ án thiết kế", "DA", None, gv=R.choice(GV)); lop("ET3271", "Đồ án thiết kế", "TT", None)
x = lop("MIL1230", "Quân sự chung", "LT", [(3, "0645-0910", "25-31,33-35")], kem="")
for d in (2, 5): lop("MIL1230", "Quân sự chung", "TH", [(d, "1230-1455", "28-31")], kem=x)
# hai môn không nằm trong bộ môn thử: một môn SIE, một môn trường ghi KSCSDT mà FRC ghi CT CHUẨN
lop("EE2012Q", "Kỹ thuật điện", "LT+BT", [(3, "0645-0910", DAY)], gv=GV[0], ql="SIE", khoa="K70"); lop("BF5512", "Công nghệ sản phẩm lên men và đồ uống", "LT+BT", [(5, "1230-1455", DAY)], gv=GV[1], khoa="K69")
# các kiểu cột Tuần từng gặp: đoạn ngược, chuỗi dài hơn 30 ký tự (file trường cắt cụt)
[o for o in dong if o["Mã_HP"] == "EM1170"][0]["Tuần"] = "25-26,39-30,33-34,37-38,41"
for o in [o for o in dong if o["Mã_HP"] == "PH1110" and o["Loại_lớp"] == "LT"][:3]: o["Tuần"] = "25,26,27,28,29,30,31,33,34,35,36,37"

def ghi(ten, tieu_de, cot, ds, truoc=False):
    wb = openpyxl.Workbook(write_only=True)
    if truoc: wb.create_sheet("Hướng dẫn").append(["Đọc trước khi đăng ký"])
    ws = wb.create_sheet("TKB")
    for t in tieu_de: ws.append([t])
    ws.append(cot)
    for o in ds: ws.append(o)
    wb.save(os.path.join(RA, ten))

def kieu_truong(o, giam):
    q = dict(o); q["Trường_Viện_Khoa"] = o["Trường_Khoa_Viện"]; q["Chú ý"] = "Lớp mở cho K71, chưa mở đăng ký" if o["Khóa"] == "K71" else ""
    q["SLĐK"] = "NULL" if o["Loại_lớp"] == "LT" else str(max(0, int(o["SLĐK"]) - giam)); q["Tuần"] = o["Tuần"][:30]; q["Loại_lớp"] = re.sub("^DA", "ĐA", o["Loại_lớp"])
    q["Trạng_thái"] = o["Trạng_thái"].replace("Hủy", "Huỷ"); q["Mã_QL"] = "ELITECH" if o["Mã_QL"] == "CTDT TÀI NĂNG" else "KSCSDT" if o["Mã_HP"] == "BF5512" else o["Mã_QL"]; return [q.get(c) or "NULL" for c in COT_TRUONG]

lui = lambda t: ",".join("-".join(str(int(x) - 20) for x in p.split("-")) for p in t.split(",")) if t else t
so = lambda v: int(v) if v.isdigit() else v or None
nam = datetime.date.today().year + 1
ghi("frc.xlsx", ["THỜI KHÓA BIỂU KỲ 20262", "24.12.2026 | 16:00"], COT_FRC, [[o.get(c, "") for c in COT_FRC] for o in dong])
ghi("frc-cu.xlsx", ["20.12.2026 | 10:00"], COT_FRC, [[{**o, "Tgian_Update": "2026-12-20 10:00:00"}.get(c, "") for c in COT_FRC] for o in dong])
ghi("truong-cu.xlsx", ["THỜI KHÓA BIỂU KỲ 20262 - CẬP NHẬT NGÀY 23.12.2026"], COT_TRUONG, [kieu_truong(o, 1) for o in dong])            # giờ lưu file là hôm nay, nhưng tiêu đề ghi ngày cũ
ghi("truong-moi.xlsx", [f"THỜI KHÓA BIỂU KỲ 20262 - CẬP NHẬT NGÀY 01.01.{nam}"], COT_TRUONG, [kieu_truong(o, 3) for o in dong])
ghi("ky-sau.xlsx", ["THỜI KHÓA BIỂU KỲ 20271"], [c.replace("_", " ") for c in COT_FRC], [[so({**o, "Kỳ": "20271", "Tuần": lui(o["Tuần"])}.get(c, "")) for c in COT_FRC] for o in dong], truoc=True)
# Google trả sheet dạng CSV: các dòng tiêu đề bị dồn vào tên cột, ngày ghi tháng trước, một hai dòng có ngày rỗng thành năm 1970
def ghi_csv(ten, luc, them):
    with open(os.path.join(RA, ten), "w", newline="", encoding="utf-8") as f:
        w = csv.writer(f, quoting=csv.QUOTE_ALL); w.writerow(["THỜI KHÓA BIỂU KỲ 2026.2 - CẬP NHẬT Note: Kỳ", "Vàng = Lớp K71 Trường_Khoa_Viện", "Đỏ = Huỷ lớp Mã_lớp"] + COT_FRC[3:])
        for i, o in enumerate(dong): w.writerow([{**o, "SLĐK": str(int(o["SLĐK"]) + them), "Tgian_Update": "1/1/70 6:59" if i == 5 else luc}.get(c, "") for c in COT_FRC])
ghi_csv("frc.csv", "12/24/26 8:05", 0); ghi_csv("frc-moi.csv", "12/25/26 8:05", 1)
bo = [c for c in COT_FRC if c not in ("Tuần", "Thời_gian")]; ghi("thieu-cot.xlsx", ["x"], bo, [[o.get(c, "") for c in bo] for o in dong[:20]]); ghi("khong-phai-tkb.xlsx", ["Danh sách"], ["STT", "Họ tên"], [[1, "A"]])
open(os.path.join(RA, "gia-xlsx.xlsx"), "wb").write(b"%PDF-1.4"); open(os.path.join(RA, "doi-cu.xlsx"), "wb").write(bytes([0xD0, 0xCF, 0x11, 0xE0]) + b"\0" * 600)
print(f"đã tạo {len(os.listdir(RA))} file giả trong kiem-tra/file ({len(dong)} dòng, {len({o['Mã_HP'] for o in dong})} môn)")
