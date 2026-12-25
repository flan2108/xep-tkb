// Bộ giải thời khóa biểu. Dùng chung cho trang chính và cho tho.js (chạy nền).
//
// 1. Gộp các lớp cùng môn, cùng loại, trùng thứ + giờ + tuần thành một "phương án".
// 2. Tìm mọi TKB có bộ chỉ số nhỏ nhất theo đúng thứ tự ưu tiên (so từ điển), bằng một trong hai cách, cả hai đều chính xác:
//    a. nhánh cận: thử từng môn, bỏ nhánh khi chắc chắn không thể bằng TKB tốt nhất đã có. Hợp với bộ có nhiều môn, nhiều lớp;
//    b. quy hoạch động theo ngày (chi phí một TKB = tổng chi phí từng ngày). Hợp khi có rất nhiều TKB ngang nhau
//       hoặc khi đặt tiêu chí "ít giờ trống" lên đầu.
// Nếu cả hai đều quá lớn thì trả về TKB tốt nhất tìm được và đánh dấu chac = false.
"use strict";

// ---------------------------------------------------------------- tiêu chí
// Mỗi tiêu chí có 1 đến 3 chỉ số. cong: cộng được theo từng lớp; tang: thêm lớp thì không bao giờ giảm (dùng để cắt nhánh).
const CHI_SO = {
  som: [{ cong: 1, tang: 1 }],                                            // số buổi vào học lúc `gio` trở về trước
  nghi: [{ cong: 0, tang: 1 }],                                           // số ngày phải học vào các thứ `thu`
  tranh: [{ cong: 0, tang: 1 }, { cong: 1, tang: 1 }],                    // số ngày, số phút học rơi vào khung `tu`-`den`
  itngay: [{ cong: 0, tang: 1 }],                                         // số ngày phải đi học
  trua: [{ cong: 0, tang: 1 }],                                           // số ngày có lớp tan đúng `tan` và lớp vào đúng `vao`
  nhe: [{ cong: 0, tang: 1 }, { cong: 1, tang: 1 }, { cong: 0, tang: 0 }], // các thứ `thu`: số ngày học, số phút học, số phút chờ tới `moc`
  trong: [{ cong: 0, tang: 0 }],                                          // số phút trống giữa 2 lớp trong cùng buổi (sáng / chiều)
  qua: [{ cong: 0, tang: 1 }],                                            // số ngày phải học quá `phut` phút
  thay: [{ cong: 1, tang: 1 }],                                           // số môn không học được với thầy cô mình thích
  buoi: [{ cong: 0, tang: 1 }],                                           // số buổi (sáng hoặc chiều) phải tới trường
  cho: [{ cong: 1, tang: 1 }],                                            // số lớp còn dưới `nguong` chỗ
  chung: [{ cong: 1, tang: 1 }],                                          // số lớp không học chung với bạn bè
  nha: [{ cong: 0, tang: 1 }],                                            // số lần đổi tòa nhà giữa hai lớp liền nhau
  lien: [{ cong: 0, tang: 1 }, { cong: 0, tang: 1 }],                     // học liền quá `phut` phút: số ngày, tổng số phút quá
  somon: [{ cong: 0, tang: 1 }, { cong: 0, tang: 1 }],                    // number of courses on a day outside `it`-`nhieu` (0: no limit): days, then courses over or short. See `can` in lapChiSo for why `tang` holds
};
// Tiêu chí gắn thẳng với từng phương án, không phụ thuộc lịch: hàm trả về chi phí của một phương án
const PHU = { thay: () => u => u.lech, cho: t => u => u.cho < t.nguong ? 1 : 0, chung: () => u => u.xa };
const LIEN = 30;                                                            // hai lớp cách nhau không quá 30 phút là liền nhau (lớp ngắn nhất dài 45 phút nên không có lớp nào nằm lọt giữa)
const MOI_THU = [2, 3, 4, 5, 6, 7, 8];
const thuBit = ds => (ds?.length ? ds : MOI_THU).reduce((b, d) => b | (1 << d), 0);

function lapChiSo(tieuChi, tongTuan) {
  const tc = [], cs = []; let o = 0; const W = Math.max(1, tongTuan);
  const tran = { som: [W * 56], nghi: [W * 7], tranh: [W * 7, W * 7 * 1440], itngay: [W * 7], trua: [W * 7], nhe: [W * 7, W * 7 * 1440, W * 7 * 1440], trong: [W * 7 * 1440], qua: [W * 7], thay: [63], buoi: [W * 14], cho: [63], chung: [1023], nha: [W * 70], lien: [W * 7, W * 7 * 1440], somon: [W * 7, W * 7 * 60] };
  for (const t of tieuChi) {
    if (!t.bat || !CHI_SO[t.loai]) continue;
    tc.push({ ...t, o, bit: thuBit(t.thu) });
    CHI_SO[t.loai].forEach((c, j) => cs.push({ ...c, id: t.id, j, max: tran[t.loai][j] })); o += CHI_SO[t.loai].length;
  }
  // Being short of courses can still be cured by adding a class, being over cannot. So `somon` also writes its "over" half to two spare cells behind the K indices,
  // and lower bounds read index i at can[i]. KD is the length of a cost vector with those cells.
  const K = cs.length, can = cs.map((_, i) => i); let KD = K; for (const t of tc) if (t.loai === "somon") { t.can = KD; can[t.o] = KD++; can[t.o + 1] = KD++; }
  return { tc, cs, K, KD, can, phu: tc.filter(t => PHU[t.loai]).map(t => [t.o, PHU[t.loai](t)]) };
}

// ---------------------------------------------------------------- tuần học
const nhoTuan = new Map();
function dsTuan(t) {                                                        // "22,25-31" -> [22,25,...,31]; đoạn ngược như "39-30" hiểu là 29-30
  if (nhoTuan.has(t)) return nhoTuan.get(t);
  const r = new Set();
  for (const p of String(t).split(",")) { let [a, b] = p.trim().split("-").map(Number); if (!Number.isFinite(a)) continue; if (!Number.isFinite(b)) b = a; if (a > b) a = b - 1; for (let w = a; w <= b; w++) r.add(w); }
  const l = [...r].sort((a, b) => a - b); nhoTuan.set(t, l); return l;
}
// Các tuần luôn đi cùng nhau ở mọi lớp được gộp thành một bit, kèm trọng số = số tuần. Nhờ vậy kỳ nào, tuần số mấy cũng vừa 31 bit.
function chuanBi(LOP) {
  const chuoi = new Map(); for (const c of Object.values(LOP)) for (const b of c.buoi) if (!chuoi.has(b.tuan)) chuoi.set(b.tuan, dsTuan(b.tuan));
  const dau = new Map(); let i = 0; for (const [, l] of chuoi) { for (const w of l) dau.set(w, (dau.get(w) || "") + i + ","); i++; }
  const lop = new Map(); for (const [w, k] of dau) lop.has(k) ? lop.get(k).push(w) : lop.set(k, [w]);
  if (lop.size > 31) throw new Error("Các môn này có quá nhiều kiểu tuần học khác nhau để tính cùng lúc");
  const bit = new Map(), nang = []; let j = 0; for (const l of lop.values()) { for (const w of l) bit.set(w, 1 << j); nang.push(l.length); j++; }
  const mat = new Map(); for (const [t, l] of chuoi) mat.set(t, l.reduce((s, w) => s | bit.get(w), 0));
  const mon = new Map(); for (const c of Object.values(LOP)) { if (!mon.has(c.hp)) mon.set(c.hp, mon.size); for (const b of c.buoi) { b.w = mat.get(b.tuan); b.mon = mon.get(c.hp); } }
  const bang = [0, 1, 2, 3].map(q => Uint16Array.from({ length: 256 }, (_, x) => { let s = 0; for (let k = 0; k < 8; k++) if (x >> k & 1) s += nang[q * 8 + k] || 0; return s; }));
  return { lop: LOP, tong: nang.reduce((a, b) => a + b, 0), nang: x => bang[0][x & 255] + bang[1][x >>> 8 & 255] + bang[2][x >>> 16 & 255] + bang[3][x >>> 24] };
}

const demBit = x => { x -= (x >>> 1) & 0x55555555; x = (x & 0x33333333) + ((x >>> 2) & 0x33333333); return (((x + (x >>> 4)) & 0x0f0f0f0f) * 0x01010101) >>> 24; };
const trungBuoi = (a, b) => a.d === b.d && a.s < b.e && b.s < a.e && (a.w & b.w) !== 0;
const trungDS = (a, b) => { for (const x of a) for (const y of b) if (trungBuoi(x, y)) return true; return false; };

// ---------------------------------------------------------------- gộp lớp thành phương án
// Phần của một môn: "chinh" = lớp LT+BT, lớp LT không có lớp con, hoặc cặp LT + (BT/TH) đi kèm;
// các loại đứng riêng khác (TN, TH, ĐA, TT...) mỗi loại một phần, môn có phần nào thì phải học đủ phần đó.
const demChu = t => { let s = 0; for (const x of t) s += +x; return s; };
const dungRieng = c => !c.kem || c.kem === c.ma;
const phanCua = c => c.loai === "LT+BT" || c.loai === "LT" || !dungRieng(c) ? "chinh" : c.loai;
const compCua = c => { const p = phanCua(c); return p === "chinh" ? c.hp : c.hp + " " + p; };
const hpCua = comp => comp.split(" ")[0];
// Lớp này có dành cho mình không (theo chương trình, khóa, ghi chú). Chưa xét còn chỗ hay giờ bận.
const choMinh = (c, cd) => !c.huy && (!cd.ql?.length || cd.ql.includes(c.ql || "Không ghi")) && !(cd.boKhoa?.length && c.khoa?.length && c.khoa.every(k => cd.boKhoa.includes(k))) && !(cd.boChuaMo && c.chuaMo) && !(cd.boGhi?.length && c.ghi && cd.boGhi.some(t => t && c.ghi.toLowerCase().includes(t.toLowerCase())));
function phanCoCua(LOP, cd) {                                               // môn -> các phần phải học, tính trên các lớp dành cho mình
  const r = {}, cha = new Set(); for (const c of Object.values(LOP)) if (!dungRieng(c)) cha.add(c.kem);
  for (const c of Object.values(LOP)) if (!(c.loai === "LT" && cha.has(c.ma)) && (!cd || choMinh(c, cd))) (r[c.hp] ??= new Set()).add(phanCua(c));
  return Object.fromEntries(Object.entries(r).map(([h, s]) => [h, [...s].sort((a, b) => (b === "chinh") - (a === "chinh") || (a < b ? -1 : 1))]));
}
// Học chung: với mỗi phần của mỗi môn, bạn bè nào học lớp nào. Trả về hàm: phương án này không chung với những ai (một chữ 0/1 cho mỗi người).
// Bạn mình học môn khác trong cùng nhóm tự chọn thì cũng tính là không chung, nếu không trang sẽ né môn mà hai người cùng học được.
function tachBan(LOP, cd, phan) {
  if (!cd.banBe?.length || !cd.tieuChi.some(t => t.loai === "chung" && t.bat)) return null;
  const cha = new Set(), nhom = new Map(cd.mon.map(m => [m.ma, m.nhom && cd.nhom.some(g => g.id === m.nhom) ? m.nhom : null])); for (const c of Object.values(LOP)) if (!dungRieng(c)) cha.add(c.kem);
  const ds = cd.banBe.map(b => {
    const lop = new Map(), hoc = new Set(), cung = new Set();
    for (const m of b.ma) { const c = LOP[m]; if (!c || !nhom.has(c.hp)) continue; hoc.add(c.hp); if (nhom.get(c.hp)) cung.add(nhom.get(c.hp)); if (c.loai === "LT" && cha.has(m)) continue; const k = compCua(c); lop.has(k) ? lop.get(k).add(m) : lop.set(k, new Set([m])); }
    for (const m of b.ma) { const c = LOP[m]; if (c && nhom.has(c.hp) && c.loai === "LT" && cha.has(m) && !lop.has(c.hp)) lop.set(c.hp, new Set([m])); }        // bạn chỉ ghi mã lớp LT
    return { lop, hoc, cung };
  });
  return (k, hp, p, x) => ds.map(b => b.lop.has(k) ? (x.some(c => b.lop.get(k).has(c.ma)) ? 0 : 1) : !b.hoc.has(hp) && nhom.get(hp) && b.cung.has(nhom.get(hp)) && p === phan[hp]?.[0] ? 1 : 0).join("");
}
const soTuan = t => dsTuan(t).reduce((s, w) => s + 2 ** (w - 20), 0);
function taoPhuongAn(KY, cd) {
  const LOP = KY.lop, het = new Set(cd.hetCho), dk = new Set(cd.daDK), cho = new Set(cd.cho), khung = cd.khung || {}, bao = [], nhom = new Map(), coLTBT = new Set(), cha = new Set(), theo = new Map();
  const mon = new Map(cd.mon.map(m => [m.ma, m])), phan = phanCoCua(LOP, cd), coThay = cd.tieuChi.some(t => t.loai === "thay" && t.bat), dsLop = Object.values(LOP), xaBan = tachBan(LOP, cd, phan), xetNha = cd.tieuChi.some(t => t.loai === "nha" && t.bat);
  for (const c of dsLop) { if (c.loai === "LT+BT") for (const g of c.gvs) coLTBT.add(c.hp + "|" + g); if (!dungRieng(c)) cha.add(c.kem); }
  const ban = c => cd.ban?.length && c.buoi.some(b => cd.ban.some(x => x.d === b.d && b.s < x.e && x.s < b.e));
  // đã đăng ký được thì không xét gì nữa; đang chờ người hủy (chờ đúng lớp này, hoặc môn cho xếp cả lớp đã hết chỗ) thì không xét số chỗ
  const dung = (c, doi) => dk.has(c.ma) || (!het.has(c.ma) && (doi || c.con > 0) && choMinh(c, cd) && !ban(c));
  const them = (kieu, ds) => {
    const c1 = ds.at(-1), m = mon.get(c1.hp); if (!m) return; const doi = m.cho?.includes(phanCua(c1)) || ds.some(c => cho.has(c.ma)); if (!(dk.has(c1.ma) || ds.every(c => dung(c, doi)))) return; if (ds.length > 1 && trungDS(ds[0].buoi, ds[1].buoi)) return;
    const k = compCua(c1); theo.has(k) ? theo.get(k).push({ kieu, ds }) : theo.set(k, [{ kieu, ds }]);
  };
  for (const c of dsLop) { if (!dungRieng(c)) { if (LOP[c.kem]) them("LT, " + c.loai, [LOP[c.kem], c]); } else if (c.loai !== "LT" || !cha.has(c.ma)) them(c.loai, [c]); }
  // lớp đã đăng ký, lớp ghim và lớp đang chờ: mọi TKB phải có. Chờ nhiều lớp của cùng một phần thì có một lớp trong đó là được
  const khoaTheo = (ds, loai) => { const r = {}; for (const m of ds) { const c = LOP[m]; if (!c || !mon.has(c.hp)) bao.push({ loai, ma: m }); else (r[compCua(c)] ??= []).push(m); } return r; }, kDK = khoaTheo(cd.daDK, "dk"), kGhim = khoaTheo(cd.ghim, "ghim"), kCho = khoaTheo(cd.cho || [], "cho");
  let tt = 0;
  for (const [k, l0] of theo) {
    const hp = hpCua(k), m = mon.get(hp), p = phanCua(l0[0].ds.at(-1)); let l = l0, khoa = false;
    const giu = (ma, loai) => { if (!ma?.length) return; const r = l.filter(x => ma.every(z => x.ds.some(c => c.ma === z))); if (r.length) { l = r; khoa = true; } else for (const z of ma) bao.push({ loai, ma: z }); };
    giu(kDK[k], "dk"); if (!khoa) giu(kGhim[k], "ghim");
    if (!khoa && kCho[k]) { const co = (x, z) => x.ds.some(c => c.ma === z), r = l.filter(x => kCho[k].some(z => co(x, z))); for (const z of kCho[k]) if (!r.some(x => co(x, z))) bao.push({ loai: "cho", ma: z }); if (r.length) { l = r; khoa = true; } }
    if (m.bo?.includes(p) && !khoa) continue;                               // phần này mình không cần học
    const chuCua = x => k + "|" + x.kieu + "|" + x.ds.map(c => c.buoi.map(b => `${b.d}.${b.s}.${b.e}.${b.tuan}`).sort().join("+")).join("/");
    if (khung[k] && !khoa) { const r = l.filter(x => chuCua(x) === khung[k]); if (r.length) { l = r; khoa = true; } else bao.push({ loai: "khung", comp: k }); }
    // thầy cô xét ở phần đầu tiên của môn; người có lớp LT+BT thì chỉ tính lớp LT+BT của người đó
    const thay = m.thay?.length && p === phan[hp]?.[0] ? new Set(m.thay) : null, dungThay = x => !thay || x.ds[0].gvs.some(g => thay.has(g) && (x.ds.length === 1 || !coLTBT.has(hp + "|" + g)));
    if (thay && !m.uu && !khoa) l = l.filter(dungThay);
    for (const { kieu, ds } of l) {
      const x = { kieu, ds }, chu = chuCua(x), lech = thay && m.uu && coThay && !dungThay(x) ? 1 : 0, xa = xaBan ? xaBan(k, hp, p, ds) : "", id = lech + xa + chu + (xetNha ? "@" + ds.map(c => c.buoi.map(b => `${b.d}.${b.s}.${b.nha}`).sort().join()).join("/") : ""); let n = nhom.get(id);
      if (!n) nhom.set(id, n = { chu, comp: k, hp, phan: p, kieu, lech, xa: demChu(xa), buoi: ds.flatMap(c => c.buoi), lop: [], tt: 0, dau: Infinity });
      n.lop.push(ds.map(c => c.ma)); n.dau = Math.min(n.dau, +ds.at(-1).ma || 0);
    }
  }
  const con = m => dk.has(m) ? Infinity : LOP[m].con, pa = [...nhom.values()].sort((a, b) => a.dau - b.dau || (a.chu < b.chu ? -1 : 1));
  for (const n of pa) {                                                     // lớp còn nhiều chỗ nhất đứng đầu
    n.tt = tt++; n.lop.sort((a, b) => con(b.at(-1)) - con(a.at(-1)) || con(b[0]) - con(a[0]) || (a.join() < b.join() ? -1 : 1));
    n.xong = dk.has(n.lop[0].at(-1)); n.cho = n.xong ? Infinity : n.lop.reduce((s, ds) => s + Math.max(0, LOP[ds.at(-1)].con), 0);
    n.ngay = [...new Set(n.buoi.map(b => b.d))].sort((a, b) => a - b); n.dai = n.ngay.length > 1;
    n.khoa = n.comp + "|" + n.kieu + "|" + n.lop[0].map(m => LOP[m].buoi.map(b => `${b.d}.${b.s}.${b.e}.${soTuan(b.tuan)}`).sort().join("+")).join("/");
  }
  // lớp đã đăng ký, ghim hoặc đang chờ mà phần đó không còn phương án nào
  for (const [ds, loai] of [[kDK, "dk"], [kGhim, "ghim"], [kCho, "cho"]]) for (const k in ds) if (!theo.has(k)) for (const m of ds[k]) bao.push({ loai, ma: m });
  for (const k in khung) if (!theo.has(k) && mon.has(hpCua(k))) bao.push({ loai: "khung", comp: k });
  return { pa, phan, bao };
}

// ---------------------------------------------------------------- chi phí của một ngày
const xs = [];
function chiPhiNgay(d, ds, KY, CS, out) {
  out.fill(0); let con = 0; for (let i = 0; i < ds.length; i++) con |= ds[i].w;
  while (con) {
    const w = con & -con; let cung = con, m = 0;                            // cung: các tuần có đúng cùng tập buổi học
    for (let i = 0; i < ds.length; i++) { const b = ds[i]; if (b.w & w) { cung &= b.w; let j = m++; while (j > 0 && xs[j - 1].s > b.s) { xs[j] = xs[j - 1]; j--; } xs[j] = b; } else cung &= ~b.w; }
    con &= ~cung; const n = KY.nang(cung); let ph = 0, cuoi = 0, gap = 0, tS = -1, tC = -1;
    for (let i = 0; i < m; i++) { const { s, e } = xs[i]; ph += e - s; if (e > cuoi) cuoi = e; if (s < 720) { if (tS >= 0) gap += s - tS; tS = e; } else { if (tC >= 0) gap += s - tC; tC = e; } }
    for (let q = 0; q < CS.tc.length; q++) {
      const t = CS.tc[q], o = t.o;
      switch (t.loai) {
        case "som": { let c = 0; for (let i = 0; i < m; i++) if (xs[i].s <= t.gio) c++; out[o] += n * c; break; }
        case "nghi": if (t.bit >> d & 1) out[o] += n; break;
        case "tranh": if (t.bit >> d & 1) { let p = 0; for (let i = 0; i < m; i++) { const a = xs[i].s > t.tu ? xs[i].s : t.tu, b = xs[i].e < t.den ? xs[i].e : t.den; if (b > a) p += b - a; } if (p) { out[o] += n; out[o + 1] += n * p; } } break;
        case "itngay": out[o] += n; break;
        case "trua": { let a = 0, b = 0; for (let i = 0; i < m; i++) { if (xs[i].e === t.tan) a = 1; if (xs[i].s === t.vao) b = 1; } if (a && b) out[o] += n; break; }
        case "nhe": if (t.bit >> d & 1) { out[o] += n; out[o + 1] += n * ph; if (cuoi < t.moc) out[o + 2] += n * (t.moc - cuoi); } break;
        case "trong": out[o] += n * gap; break;
        case "qua": if (ph > t.phut) out[o] += n; break;
        case "nha": { let c = 0; for (let i = 0; i < m; i++) for (let j = i + 1; j < m; j++) { const g = xs[j].s - xs[i].e; if (g >= 0 && g <= LIEN && xs[i].nha && xs[j].nha && xs[i].nha !== xs[j].nha) c++; } out[o] += n * c; break; }
        case "lien": { let qua = 0, a = 0; for (let i = 0; i < m; i++) if (i === m - 1 || xs[i + 1].s - xs[i].e > LIEN) { const l = xs[i].e - xs[a].s - t.phut; if (l > 0) qua += l; a = i + 1; } if (qua) { out[o] += n; out[o + 1] += n * qua; } break; }
        case "buoi": out[o] += n * ((tS >= 0) + (tC >= 0)); break;
        case "somon": { let c = 0; for (let i = 0; i < m; i++) { let j = 0; while (xs[j].mon !== xs[i].mon) j++; if (j === i) c++; } const qua = t.nhieu && c > t.nhieu ? c - t.nhieu : 0, lech = qua || Math.max(0, t.it - c); if (lech) { out[o] += n; out[o + 1] += n * lech; } if (qua) { out[t.can] += n; out[t.can + 1] += n * qua; } break; }
      }
    }
  }
}

// ---------------------------------------------------------------- nhánh cận
// dsComp: mỗi phần tử là các phương án của một môn, phải chọn đúng một. nen: các phương án đã cố định.
// Cận dưới của một nhánh = chi phí các môn đã chọn + phần tăng ít nhất của các môn còn lại, chỉ tính chỉ số không bao giờ giảm.
function nhanhCan(KY, CS, nen, dsComp, moc, toiNut, toiKQ, hanGio) {
  const { K, KD, can, phu } = CS, cong = CS.cs.map(c => c.cong), tang = CS.cs.map(c => c.tang), v = new Float64Array(KD);
  const so = (a, b) => { for (let i = 0; i < K; i++) if (a[i] !== b[i]) return a[i] - b[i]; return 0; };
  const ngay = Array.from({ length: 9 }, () => []), phi = Array.from({ length: 9 }, () => new Float64Array(KD)), tong = new Float64Array(KD), chon = [];
  let nut = 0, tot = moc, kq = [], dem = 0, het = false;
  const them = u => { const cu = []; for (const d of u.ngay) { cu.push(phi[d]); for (const b of u.buoi) if (b.d === d) ngay[d].push(b); const x = new Float64Array(KD); chiPhiNgay(d, ngay[d], KY, CS, x); for (let i = 0; i < KD; i++) tong[i] += x[i] - phi[d][i]; phi[d] = x; } for (const [o, f] of phu) tong[o] += f(u); return cu; };
  const bot = (u, cu) => { u.ngay.forEach((d, j) => { let n = 0; for (const b of u.buoi) if (b.d === d) n++; ngay[d].length -= n; for (let i = 0; i < KD; i++) tong[i] += cu[j][i] - phi[d][i]; phi[d] = cu[j]; }); for (const [o, f] of phu) tong[o] -= f(u); };
  for (const u of nen) them(u);
  // phần riêng của từng phương án ở các chỉ số cộng được
  const R = new Map(); for (const l of dsComp) for (const u of l) if (!R.has(u)) { const r = new Float64Array(K); for (const d of u.ngay) { chiPhiNgay(d, u.buoi.filter(b => b.d === d), KY, CS, v); for (let i = 0; i < K; i++) if (cong[i]) r[i] += v[i]; } for (const [o, f] of phu) r[o] = f(u); R.set(u, r); }
  // How many (day, week) cells can still stop being short of courses, at most: a class not chosen yet cures at most the short cells it falls on, one per cell.
  // Returns f(c, u): the cap on what the parts other than c can cure once u is chosen. Without it a set of many classes cannot be cut at all when this criterion comes first.
  const itMon = CS.tc.filter(t => t.loai === "somon" && t.it > 1), tuanNgay = u => u.tn ??= u.buoi.reduce((r, b) => { r[b.d] |= b.w; return r; }, new Int32Array(9));
  const conChua = (t, con) => {
    const thieu = new Int32Array(9), trong = new Int32Array(9); for (let d = 2; d < 9; d++) { const m = new Map(), it = new Int32Array(t.it + 1); it[0] = -1; for (const b of ngay[d]) m.set(b.mon, (m.get(b.mon) || 0) | b.w); for (const w of m.values()) for (let j = t.it; j; j--) it[j] |= it[j - 1] & w; thieu[d] = it[1] & ~it[t.it]; trong[d] = ~it[1]; }
    const nhat = [], phu = con.map((l, c) => { const r = new Int32Array(9); nhat[c] = 0; for (const u of l) { const w = tuanNgay(u); let s = 0; for (const d of u.ngay) { r[d] |= w[d]; s += KY.nang(w[d] & thieu[d]); } if (s > nhat[c]) nhat[c] = s; } return r; }), tong = nhat.reduce((a, b) => a + b, 0);
    return (c, u) => { let s = tong - nhat[c]; const w = tuanNgay(u); for (const d of u.ngay) { const moi = w[d] & trong[d]; if (moi) for (let p = 0; p < phu.length; p++) if (p !== c) s += KY.nang(moi & phu[p][d]); } return s; };
  };
  const chua = new Float64Array(K), di = con => {
    if (++nut > toiNut || dem > toiKQ || ((nut & 63) === 0 && performance.now() > hanGio)) { het = true; return; }
    if (!con.length) { const c = tot ? so(tong, tot) : -1; if (c < 0) { tot = tong.slice(); kq = [chon.slice()]; dem = 1; } else if (c === 0) { dem++; if (kq.length < toiKQ) kq.push(chon.slice()); } return; }
    const minR = con.map(l => { let m = null; for (const u of l) { const r = R.get(u); if (!m || so(r, m) < 0) m = r; } return m; }), sR = new Float64Array(K); for (const m of minR) for (let i = 0; i < K; i++) sR[i] += m[i];
    const giu = [], tinhChua = itMon.map(t => [t.o, conChua(t, con)]); let chonC = -1, it = Infinity;
    for (let c = 0; c < con.length; c++) {
      const l = [], m = minR[c];
      for (const u of con[c]) {
        const r = R.get(u), x = new Float64Array(KD); for (const d of u.ngay) { const N = ngay[d], n = N.length; for (const b of u.buoi) if (b.d === d) N.push(b); chiPhiNgay(d, N, KY, CS, v); N.length = n; const p = phi[d]; for (let i = 0; i < KD; i++) x[i] += v[i] - p[i]; }
        for (const [o, f] of tinhChua) chua[o] = chua[o + 1] = f(c, u);
        for (let i = 0; i < K; i++) x[i] = !tang[i] ? 0 : cong[i] ? tong[i] + r[i] + sR[i] - m[i] : can[i] === i ? tong[i] + x[i] : Math.max(tong[can[i]] + x[can[i]], tong[i] + x[i] - chua[i]);
        if (!tot || so(x, tot) <= 0) l.push([u, x]);
      }
      if (!l.length) return; giu.push(l); if (l.length < it) { it = l.length; chonC = c; }
    }
    const nhanh = giu[chonC].sort((a, b) => so(a[1], b[1])); giu.splice(chonC, 1);
    for (const [u, x] of nhanh) {
      if (het || (tot && so(x, tot) > 0)) return;
      const sau = []; let ok = true; for (const l of giu) { const f = []; for (const [z] of l) if (!trungDS(z.buoi, u.buoi)) f.push(z); if (!f.length) { ok = false; break; } sau.push(f); }
      if (!ok) continue; const cu = them(u); chon.push(u); di(sau); chon.pop(); bot(u, cu);
    }
  };
  di(dsComp); return { tot, kq, dem, nut, het };
}

// ---------------------------------------------------------------- giải
class QuaLon extends Error {}
function giai(KY, cd, tuy = {}) {
  const { toiDa = 5000 } = tuy, CS = lapChiSo(cd.tieuChi, KY.tong), K = CS.K, phu = CS.phu.map(([o, f]) => [o, u => { let s = f(u); if (u.bu) for (const x of u.bu) s += f(x); return s; }]), CSG = { ...CS, phu };   // bu: phần không có lịch của môn tự chọn, đi theo phần có lịch
  const { pa, phan, bao } = taoPhuongAn(KY, cd), theo = new Map(); for (const u of pa) theo.has(u.comp) ? theo.get(u.comp).push(u) : theo.set(u.comp, [u]);
  // ---- môn bắt buộc và nhóm tự chọn
  const compMon = m => (phan[m.ma] || ["chinh"]).map(p => [p, p === "chinh" ? m.ma : m.ma + " " + p]).filter(([p, k]) => !m.bo?.includes(p) || theo.has(k)).map(x => x[1]);      // phần đã bỏ mà vẫn còn phương án là vì có lớp đã đăng ký, ghim hoặc đang chờ
  const bat = new Set(), khongLich = [], thieu = [], nhomTC = [], hong0 = new Set(bao.map(b => b.ma || b.comp));   // ghim không còn dùng được thì bỏ qua và báo lại
  const epMon = new Set([...[...cd.ghim, ...cd.daDK, ...(cd.cho || [])].filter(m => KY.lop[m] && !hong0.has(m)).map(m => KY.lop[m].hp), ...Object.keys(cd.khung || {}).filter(k => !hong0.has(k)).map(hpCua)]);
  const nhieuCho = l => l.reduce((a, b) => { for (const [, f] of CS.phu) { const c = f(a) - f(b); if (c) return c > 0 ? b : a; } return b.cho > a.cho ? b : a; }), coLich = k => theo.get(k)?.some(u => u.buoi.length), bu = new Map();
  const themBat = m => { for (const k of compMon(m)) { const l = theo.get(k); if (!l) thieu.push({ comp: k }); else if (coLich(k)) { theo.set(k, l.filter(u => u.buoi.length)); bat.add(k); } else khongLich.push(nhieuCho(l)); } };
  for (const m of cd.mon) if (!m.nhom || !cd.nhom.some(g => g.id === m.nhom)) themBat(m);
  for (const g of cd.nhom) {
    const ds = cd.mon.filter(m => m.nhom === g.id); if (!ds.length) continue; const can = Math.min(g.chon, ds.length), ep = ds.filter(m => epMon.has(m.ma)), con = ds.filter(m => !epMon.has(m.ma) && compMon(m).length && compMon(m).every(k => theo.has(k)));
    if (ep.length + con.length < can) { thieu.push({ nhom: g.id, can, co: ep.length + con.length }); continue; }
    ep.forEach(themBat); let k = can - ep.length; const lich = con.filter(m => compMon(m).some(coLich));      // môn chưa có lịch nào chỉ dùng khi không đủ môn có lịch
    if (k > lich.length) { con.filter(m => !lich.includes(m)).slice(0, k - lich.length).forEach(themBat); k = lich.length; }
    if (k <= 0) continue; if (k === lich.length) { lich.forEach(themBat); continue; }
    nhomTC.push({ chon: k, mon: lich.map(m => { const c = compMon(m), co = c.filter(coLich); for (const x of co) theo.set(x, theo.get(x).filter(u => u.buoi.length)); if (co.length < c.length) { const l = c.filter(x => !coLich(x)).map(x => nhieuCho(theo.get(x))); bu.set(m.ma, l); for (const u of theo.get(co[0])) u.bu = l; } return co; }) });
  }
  let gioiHan = 3e5, gioiTT = 6e4;                                         // giới hạn của cách b: số nút khi lập bảng từng ngày, số trạng thái khi ghép các ngày
  const kq0 = { pa, phan, bao, CS, khongLich }; if (thieu.length) return { ...kq0, ok: false, thieu };
  const comps0 = [...bat, ...nhomTC.flatMap(g => g.mon.flat())]; if (!comps0.length) return { ...kq0, ok: true, chac: true, tong: 1, tkb: [khongLich.slice()] };

  // ---- phương án duy nhất của môn bắt buộc thì cố định luôn, rồi bỏ mọi phương án trùng giờ với nó
  const coDinh = new Map(); let danh = new Map(comps0.map(k => [k, theo.get(k)])), hong = null;
  const lanTruyen = () => {
    for (let doi = true; doi && !hong;) {
      doi = false;
      for (const k of bat) {
        if (coDinh.has(k)) continue; const l = danh.get(k); if (!l.length) { hong = { comp: k }; return; } if (l.length > 1) continue;
        const u = l[0]; coDinh.set(k, u); danh.delete(k); doi = true;
        for (const [q, m] of danh) { const r = m.filter(x => !trungDS(x.buoi, u.buoi)); if (r.length !== m.length) { if (!r.length && bat.has(q)) { hong = { comp: q, voi: [...coDinh.keys()].filter(z => theo.get(q).some(x => trungDS(x.buoi, coDinh.get(z).buoi))) }; return; } danh.set(q, r); } }
      }
    }
  };
  lanTruyen(); if (hong) return { ...kq0, ok: false, thieu: [], trung: true, hong };

  // ---- xếp các chỉ số theo ưu tiên vào vài số nguyên < 2^52 để so sánh từ điển và cộng dồn theo ngày
  const cho = []; let O = 1, dem = 0; for (const c of CS.cs) { const b = Math.ceil(Math.log2(c.max + 1)) + 1; if (dem + b > 52) { O++; dem = 0; } cho.push({ o: O - 1, b }); dem += b; }
  const heSo = Array.from({ length: O }, (_, j) => { const h = new Float64Array(K); let m = 1; for (let i = K - 1; i >= 0; i--) if (cho[i].o === j) { h[i] = m; m *= 2 ** cho[i].b; } return h; });
  const gop = v => { const r = new Array(O); for (let j = 0; j < O; j++) { let s = 0; const h = heSo[j]; for (let i = 0; i < K; i++) s += h[i] * v[i]; r[j] = s; } return r; };
  const soSanh = (a, b) => { for (let j = 0; j < O; j++) if (a[j] !== b[j]) return a[j] - b[j]; return 0; }, cong = (a, b) => { const r = new Array(O); for (let j = 0; j < O; j++) r[j] = a[j] + b[j]; return r; }, KHONG = new Array(O).fill(0);
  const tang = CS.cs.map(c => c.tang), vec = new Float64Array(CS.KD), vecT = new Float64Array(K);

  // chi phí riêng của từng phương án, chỉ tính các chỉ số không bao giờ giảm khi thêm lớp
  const rieng = u => { if (u.rieng) return u.rieng; const r = new Float64Array(K); for (const d of u.ngay) { chiPhiNgay(d, u.buoi.filter(b => b.d === d), KY, CS, vec); for (let i = 0; i < K; i++) r[i] += vec[CS.can[i]]; } for (let i = 0; i < K; i++) if (!tang[i]) r[i] = 0; for (const [o, f] of phu) r[o] += f(u); return u.rieng = r; };
  // bỏ phương án chắc chắn không nằm trong TKB nào tốt bằng `tran`
  const locTheo = tran => {
    const tatCa = [...danh.entries()].filter(([k]) => bat.has(k)).map(([, l]) => l).concat([...coDinh.values()].map(u => [u])), minC = tatCa.map(l => { const r = new Float64Array(K).fill(Infinity); for (const u of l) { const v = rieng(u); for (let i = 0; i < K; i++) if (v[i] < r[i]) r[i] = v[i]; } return r; });
    const tong = new Float64Array(K), lon = new Float64Array(K); for (const r of minC) for (let i = 0; i < K; i++) { tong[i] += r[i]; if (r[i] > lon[i]) lon[i] = r[i]; }
    let bo = 0; const viTri = new Map([...danh.keys()].filter(k => bat.has(k)).map((k, i) => [k, i]));
    for (const [k, l] of danh) { const m = viTri.has(k) ? minC[viTri.get(k)] : null, r = l.filter(u => { const v = rieng(u), x = new Float64Array(K); for (let i = 0; i < K; i++) x[i] = !tang[i] ? 0 : CS.cs[i].cong ? v[i] + tong[i] - (m ? m[i] : 0) : Math.max(v[i], lon[i]); return soSanh(gop(x), tran) <= 0; }); bo += l.length - r.length; danh.set(k, r); }
    return bo;
  };

  // ---- giải chính xác trên một danh sách phương án cho trước; tran = chi phí đã biết là đạt được (để cắt nhánh)
  const giaiChinh = (dsPA, tran, chiTim) => {
    const hut = new Set(nhomTC.flatMap(g => g.mon).filter(l => l.some(k => !dsPA.get(k)?.length)).flat());      // a course of a choice group with no option left for one of its parts cannot be taken at all
    const comps = [...dsPA.keys()].filter(k => !hut.has(k)), n = comps.length; if (n > 20) throw new QuaLon(); const bit = Object.fromEntries(comps.map((c, i) => [c, 1 << i])), mBat = comps.reduce((s, c) => s | (bat.has(c) ? bit[c] : 0), 0);
    const TC = nhomTC.map(g => ({ chon: g.chon, mon: g.mon.filter(l => !hut.has(l[0])).map(l => l.reduce((s, c) => s | bit[c], 0)) }));
    const vua = m => { for (const g of TC) { let c = 0; for (const x of g.mon) if (m & x) c++; if (c > g.chon) return false; } return true; };
    const xongM = m => { if ((m & mBat) !== mBat) return false; for (const g of TC) { let c = 0; for (const x of g.mon) { if ((m & x) === x) c++; else if (m & x) return false; } if (c !== g.chon) return false; } return true; };
    const U = comps.flatMap(k => dsPA.get(k)); U.forEach((u, i) => { u.i = i; }); const nen = [...coDinh.values()], NGAY = MOI_THU.filter(d => U.some(u => u.ngay.includes(d)) || nen.some(u => u.ngay.includes(d)));
    let dem2 = 0; const lech = new Float64Array(K), themLech = (u, dau) => { for (const [o, f] of phu) lech[o] += dau * f(u); };   // chi phí gắn với phương án tính vào ngày đầu tiên của nó
    // bảng từng ngày: (tập môn học hôm đó, các phương án nhiều ngày có mặt) -> chi phí nhỏ nhất và mọi cách đạt được
    const bang = NGAY.map(d => {
      const part = comps.map(c => dsPA.get(c).filter(u => u.ngay.includes(d)).map(u => ({ u, b: u.buoi.filter(b => b.d === d), dau: u.ngay[0] === d }))), M = new Map(), chon = [], buoi = nen.flatMap(u => u.buoi.filter(b => b.d === d)), dai = [];
      const di = (k, mask) => {
        if (++dem2 > gioiHan) throw new QuaLon();
        chiPhiNgay(d, buoi, KY, CS, vec); for (const [o] of phu) vec[o] = lech[o];
        if (tran) { for (let i = 0; i < K; i++) vecT[i] = tang[i] ? vec[CS.can[i]] : 0; if (soSanh(gop(vecT), tran) > 0) return; }
        const g = gop(vec); if (!tran || soSanh(g, tran) <= 0) { const l = dai.length ? dai.slice().sort((a, b) => a - b) : null, key = l ? mask + "|" + l.join() : mask, x = M.get(key), kq = chon.slice();
        if (!x) M.set(key, { mask, dai: l || [], g, ds: [kq] }); else { const c = soSanh(g, x.g); if (c < 0) { x.g = g; x.ds = [kq]; } else if (c === 0) x.ds.push(kq); } }
        for (let q = k; q < n; q++) {
          const m2 = mask | 1 << q; if (part[q].length && !vua(m2)) continue;
          for (const p of part[q]) { if (trungDS(p.b, buoi)) continue; chon.push(p.u.i); buoi.push(...p.b); if (p.u.dai) dai.push(p.u.i); if (p.dau) themLech(p.u, 1); di(q + 1, m2); if (p.dau) themLech(p.u, -1); if (p.u.dai) dai.pop(); buoi.length -= p.b.length; chon.pop(); }
        }
      };
      lech.fill(0); for (const u of nen) if (u.ngay[0] === d) themLech(u, 1); di(0, 0); return [...M.values()];
    });
    const dau = i => U[i].ngay[0], cuoi = i => U[i].ngay.at(-1), Nk = NGAY.length;
    // cận dưới của phần còn lại: luôn <= chi phí thật từ ngày thứ k trở đi khi đã có các môn trong mask
    const N2 = 1 << n, dsMask = []; for (let m = 0; m < N2; m++) if (vua(m)) dsMask.push(m);
    const can = Array(Nk + 1); { const c = can[Nk] = new Float64Array(N2 * O).fill(Infinity); for (const m of dsMask) if (xongM(m)) for (let j = 0; j < O; j++) c[m * O + j] = 0; }
    for (let k = Nk - 1; k >= 0; k--) {
      const R = new Map(); for (const t of bang[k]) { let moi = t.mask; for (const i of t.dai) if (dau(i) < NGAY[k]) moi &= ~bit[U[i].comp]; const x = R.get(moi); if (!x || soSanh(t.g, x) < 0) R.set(moi, t.g); }
      const A = can[k + 1], B = can[k] = new Float64Array(N2 * O).fill(Infinity);
      for (const [t, g] of R) for (let q = 0; q < dsMask.length; q++) { const m = dsMask[q]; if (m & t) continue; const a = (m | t) * O; if (A[a] === Infinity) continue; const b = m * O; let j = 0, c = 0; for (; j < O; j++) { c = A[a + j] + g[j] - B[b + j]; if (c) break; } if (c < 0) for (j = 0; j < O; j++) B[b + j] = A[a + j] + g[j]; }
    }
    // quy hoạch động theo ngày
    const dp = (rong, T) => {
      let S = new Map([[0, { mask: 0, mo: [], g: KHONG, tu: null }]]); const lop = [S];
      for (let k = 0; k < Nk; k++) {
        const d = NGAY[k], N = new Map(), A = can[k + 1], nhom = new Map();
        for (const t of bang[k]) { const cu = t.dai.filter(i => dau(i) < d).join(), v = { t, moi: t.dai.filter(i => dau(i) === d) }, l = nhom.get(cu); l ? l.push(v) : nhom.set(cu, [v]); }
        for (const [key, s] of S) {
          const nay = s.mo.length ? s.mo.filter(i => U[i].ngay.includes(d)) : s.mo, khac = s.mo.length ? s.mo.filter(i => !U[i].ngay.includes(d)) : s.mo; let mCu = 0; for (const i of nay) mCu |= bit[U[i].comp];
          for (const { t, moi } of nhom.get(nay.join()) || []) {
            const mm = t.mask & ~mCu; if (mm & s.mask) continue; const m = s.mask | mm; if (A[m * O] === Infinity || !vua(m)) continue;
            const g = cong(s.g, t.g), f = new Array(O); for (let j = 0; j < O; j++) f[j] = g[j] + A[m * O + j]; if (T && soSanh(f, T) > 0) continue;
            const mo = khac.length || nay.length || moi.length ? [...khac, ...nay.filter(i => cuoi(i) > d), ...moi].sort((a, b) => a - b) : khac, k2 = mo.length ? m + "|" + mo.join() : m, x = N.get(k2);
            if (!x) N.set(k2, { mask: m, mo, g, f, tu: [[key, t]] }); else { const c = soSanh(g, x.g); if (c < 0) { x.g = g; x.f = f; x.tu = [[key, t]]; } else if (c === 0) x.tu.push([key, t]); }
          }
          if (N.size > gioiTT) throw new QuaLon();
        }
        S = rong && N.size > rong ? new Map([...N].sort((a, b) => soSanh(a[1].f, b[1].f)).slice(0, rong)) : N; lop.push(S);
      }
      let tot = null, kt = []; for (const [key, s] of S) if (!s.mo.length && xongM(s.mask)) { const c = tot ? soSanh(s.g, tot) : -1; if (c < 0) { tot = s.g; kt = [key]; } else if (c === 0) kt.push(key); }
      return { tot, kt, lop };
    };
    let T = tran; const nhanh = dp(40, T).tot; if (nhanh && (!T || soSanh(nhanh, T) < 0)) T = nhanh;
    const r = dp(0, T); if (chiTim || !r.tot) return { tot: r.tot };
    const nho = new Map(), demTKB = (k, key) => { if (!k) return 1; const id = k + ":" + key; if (nho.has(id)) return nho.get(id); let s = 0; for (const [tr, t] of r.lop[k].get(key).tu) s += demTKB(k - 1, tr) * t.ds.length; nho.set(id, s); return s; };
    const tong = r.kt.reduce((s, key) => s + demTKB(Nk, key), 0), tkb = [];
    const lietKe = (k, key, ds) => { if (tkb.length >= toiDa) return; if (!k) { tkb.push(xongTKB([...new Set(ds)].map(i => U[i]))); return; } for (const [tr, t] of r.lop[k].get(key).tu) for (const c of t.ds) lietKe(k - 1, tr, ds.concat(c)); };
    for (const key of r.kt) lietKe(Nk, key, []);
    return { tot: r.tot, tong, tkb };
  };

  // ---- cách a: nhánh cận trên từng cách chọn môn trong các nhóm tự chọn
  const nen = () => [...coDinh.values()], xongTKB = ds => [...ds, ...nen(), ...khongLich, ...(bu.size ? [...new Set(ds.map(u => u.hp))].flatMap(h => bu.get(h) || []) : [])];
  const cachChon = nhomTC.reduce((ds, g) => {
    if (g.chon === 1 && g.mon.every(m => m.length === 1)) return ds.map(x => [...x, g.mon.flat()]);                 // chọn 1 môn: gộp lớp của mọi môn trong nhóm làm một
    const r = [], di = (i, c) => { if (c.length === g.chon) { r.push(c.flat().map(k => [k])); return; } for (let j = i; j < g.mon.length; j++) di(j + 1, [...c, g.mon[j]]); }; di(0, []); return ds.flatMap(x => r.map(y => [...x, ...y]));
  }, [[...bat].filter(k => !coDinh.has(k)).map(k => [k])]);
  // The option lists of one way to choose courses. A required part can get fixed after `cachChon` was made (theoNgay calls lanTruyen): it is in nen() by then, so leave it out instead of seeing an empty list
  const dsCua = (c, M) => c.filter(l => !l.some(k => coDinh.has(k))).map(l => l.flatMap(k => M.get(k) || []));
  let mocV = null, moc = null, ketThuc = null;                             // chi phí nhỏ nhất đã gặp: dạng từng chỉ số, và dạng gộp
  const nhanhCanMoi = han => {                                              // trả về true nếu đã xét hết, khi đó ketThuc là kết quả
    let kq = [], dem = 0, het = false; han += performance.now();
    for (const c of cachChon) {
      const ds = dsCua(c, danh); if (ds.some(l => !l.length)) continue; const r = nhanhCan(KY, CSG, nen(), ds, mocV, tuy.nut ?? Infinity, toiDa, han);
      if (r.kq.length) { if (r.tot !== mocV) { mocV = r.tot; kq = []; dem = 0; } dem += r.dem; for (const x of r.kq) if (kq.length < toiDa) kq.push(x); } if (r.het || dem > toiDa) { het = true; break; }
    }
    if (mocV) moc = gop(mocV); ketThuc = kq.length ? { ...kq0, ok: true, chac: !het, tong: dem, tkb: kq.map(xongTKB) } : { ...kq0, ok: false, thieu: [], trung: true }; return !het;
  };
  // Nhiều TKB ngang nhau tới mức không liệt kê hết: chỉ giữ những TKB dễ đăng ký nhất (môn ít chỗ nhất còn càng nhiều chỗ càng tốt).
  // V là chi phí tốt nhất. Dò mức chỗ cao nhất mà vẫn ghép được một TKB tốt bằng V, trả về các phương án còn từ mức đó trở lên.
  const deDangKy = V => {
    const muc = [...new Set([...danh.values()].flat().map(u => u.cho))].sort((a, b) => a - b), loc = m => new Map([...danh].map(([k, l]) => [k, l.filter(u => u.cho >= m)]).filter(([k, l]) => l.length || bat.has(k))); let a = 0, b = muc.length - 1;
    const duoc = M => cachChon.length <= 400 ? cachChon.some(c => { const ds = dsCua(c, M); return ds.every(l => l.length) && nhanhCan(KY, CSG, nen(), ds, V, Infinity, 0, performance.now() + 500).dem > 0; }) : [...M.values()].every(l => l.length) && !!giaiChinh(M, moc, true).tot;
    while (a < b) { const c = (a + b + 1) >> 1; if (duoc(loc(muc[c]))) a = c; else b = c - 1; } return a ? loc(muc[a]) : null;
  };
  // ---- cách b: quy hoạch động theo ngày. B1: chưa có mốc thì giải thử trên vài phương án tốt nhất của mỗi môn; B2: dùng mốc loại bớt; B3: giải chính xác phần còn lại
  const rut = so => new Map([...danh].map(([k, l]) => { if (l.length <= so) return [k, l]; const s = l.map(u => ({ u, g: gop(rieng(u)), n: u.buoi.map(b => b.d + "." + b.s).join() })).sort((a, b) => soSanh(a.g, b.g) || b.u.cho - a.u.cho), co = new Set(), r = []; for (const x of s) if (!co.has(x.n) && r.length < so) { co.add(x.n); r.push(x.u); } for (const x of s) if (r.length < so && !r.includes(x.u)) r.push(x.u); return [k, r]; }));
  const theoNgay = (nut, tt) => {
    gioiHan = nut; gioiTT = tt; const khong = { ...kq0, ok: false, thieu: [], trung: true };
    try {
      for (let so = 8; !moc; so *= 3) { const het = so >= Math.max(1, ...[...danh.values()].map(l => l.length)); moc = giaiChinh(rut(so), null, true).tot; if (!moc && het) { ketThuc = khong; return true; } }
      for (let i = 0; i < 4; i++) { const bo = locTheo(moc); lanTruyen(); if (!bo || hong) break; }
      let r = giaiChinh(danh, moc, false); moc = r.tot;                     // từ đây moc đúng là chi phí tốt nhất
      if (r.tong > toiDa) { const M = deDangKy(Float64Array.from(chiSo(KY, CSG, r.tkb[0].filter(u => u.buoi.length)))); if (M) r = { ...giaiChinh(M, moc, false), tong: r.tong }; }
      ketThuc = { ...kq0, ok: true, chac: true, ...r }; return true;
    } catch (e) { if (!(e instanceof QuaLon)) throw e; return false; }
  };
  // ---- mỗi cách mạnh ở một kiểu bộ môn, nên thử luân phiên với giới hạn tăng dần
  const NC = tuy.nut !== 0 && cachChon.length <= 400, yeu = CS.tc[0]?.loai === "trong" || (CS.tc[0]?.loai === "somon" && CS.tc[0].it > 1), [m1, m2, m3] = tuy.ms || [200, yeu ? 300 : 2000, 6000],      // yeu: the first criterion can get better again when a class is added, branch and bound cuts little there
    [n1, n2] = tuy.nho || [[3e5, 6e4], [1.2e6, 6e5]];
  if (NC && nhanhCanMoi(m1)) return ketThuc;
  if (NC && ketThuc.ok && ketThuc.tong > toiDa && mocV.every(x => !x)) {     // mọi chỉ số đều bằng 0 thì chắc chắn không còn gì tốt hơn, khỏi đếm hết
    const M = deDangKy(mocV) || danh, kq = []; for (const c of cachChon) { const ds = dsCua(c, M); if (ds.every(l => l.length) && kq.length < toiDa) kq.push(...nhanhCan(KY, CSG, nen(), ds, mocV, Infinity, toiDa - kq.length, performance.now() + 1000).kq); }
    return { ...kq0, ok: true, chac: true, nhieu: true, tong: ketThuc.tong, tkb: kq.map(xongTKB) };
  }
  if (theoNgay(...n1) || (NC && nhanhCanMoi(m2)) || theoNgay(...n2) || (NC && nhanhCanMoi(m3))) return ketThuc;
  if (ketThuc?.ok) return ketThuc;                                          // TKB tốt nhất tìm được, chưa chắc là tốt nhất
  for (let s = 24; s >= 3; s >>= 1) { try { const r = giaiChinh(rut(s), moc, false); if (r.tot) return { ...kq0, ok: true, chac: false, ...r }; } catch (e) { if (!(e instanceof QuaLon)) throw e; } }
  return { ...kq0, ok: false, thieu: [], trung: true, quaLon: true };
}

// ---------------------------------------------------------------- chỉ số của một TKB, tính lại từ các buổi học (không dùng bảng của bộ giải)
function chiSo(KY, CS, ds) {
  const t = new Array(CS.K).fill(0), v = new Float64Array(CS.KD);
  for (const d of MOI_THU) { const b = ds.flatMap(u => u.buoi).filter(x => x.d === d); if (!b.length) continue; chiPhiNgay(d, b, KY, CS, v); for (let i = 0; i < CS.K; i++) t[i] += v[i]; }
  for (const [o, f] of CS.phu) t[o] = ds.reduce((s, u) => s + f(u), 0); return t;
}
// ---------------------------------------------------------------- xếp hạng: gom theo khung giờ, trong khung so môn còn ít chỗ nhất trước (dễ đăng ký đứng đầu)
const khungGio = ds => ds.flatMap(u => u.buoi.map(b => `${b.d}.${b.s}.${b.e}.${b.tuan}`)).sort().join(" ");
const khoaTKB = ds => ds.map(u => u.chu).sort().join(" ");                  // để nhận ra cùng một TKB giữa hai lần tính
const khoaHang = ds => ds.slice().sort((a, b) => a.tt - b.tt).map(u => u.khoa).join();
const vecCho = ds => ds.map(u => u.cho).sort((a, b) => a - b);
const soVec = (a, b) => { for (let i = 0; i < Math.max(a.length, b.length); i++) { const x = a[i] ?? Infinity, y = b[i] ?? Infinity; if (x !== y) return y - x; } return 0; };
const chuCai = i => (i > 25 ? chuCai(Math.floor(i / 26) - 1) : "") + String.fromCharCode(65 + i % 26);
function xepHang(tkb) {
  const F = new Map(); for (const ds of tkb) { const x = { ds, v: vecCho(ds), h: khoaHang(ds) }, k = khungGio(ds); F.has(k) ? F.get(k).push(x) : F.set(k, [x]); }
  const thuTu = (a, b) => soVec(a.v, b.v) || (a.h < b.h ? -1 : 1);
  return [...F.values()].map(l => l.sort(thuTu)).sort((a, b) => thuTu(a[0], b[0])).flatMap((f, i) => f.map((x, j) => ({ ...x, nhom: i, ma: chuCai(i) + (j + 1) })));
}

// ---------------------------------------------------------------- gói một lần tính để gửi qua lại giữa trang và tho.js
function traLoi({ lop, cd, tuy, gon }) {
  const KY = chuanBi(lop), r = giai(KY, cd, tuy); if (gon) return { ok: r.ok, cs: r.ok ? chiSo(KY, r.CS, r.tkb[0]) : null };        // chỉ cần biết xếp được không và chỉ số ra sao
  const ds = [], so = new Map(), i = u => { if (!so.has(u)) { so.set(u, ds.length); ds.push(u); } return so.get(u); }; r.pa.forEach(i);
  const tkb = r.ok ? xepHang(r.tkb).map(x => ({ i: x.ds.map(i), nhom: x.nhom, ma: x.ma })) : [];
  return { ok: r.ok, chac: r.chac, nhieu: r.nhieu, tong: r.tong, thieu: r.thieu || [], hong: r.hong, bao: r.bao, phan: r.phan, tkb, pa: ds.map(u => ({ chu: u.chu, comp: u.comp, hp: u.hp, phan: u.phan, kieu: u.kieu, lech: u.lech, xa: u.xa, lop: u.lop, xong: u.xong, cho: u.cho })) };
}

// ---------------------------------------------------------------- lớp dự phòng: nếu lớp `ma` hết chỗ thì trang sẽ chuyển sang lớp nào
// Làm đúng như khi bấm "Hết chỗ" hay "Thôi chờ" trên trang (đánh dấu hết, thôi chờ, tính lại, giữ TKB đang xem nếu vẫn thuộc nhóm tốt nhất), lặp `sau` lần.
const boThayCo = (cd, hp) => cd.mon.some(m => m.ma === hp && m.thay.length && !m.uu) ? { ...cd, mon: cd.mon.map(m => m.ma === hp ? { ...m, thay: [] } : m) } : null;
// Thôi chờ người hủy ở phần `comp`, để lớp thay vào là lớp còn chỗ. Môn thuộc nhóm tự chọn thì các môn khác trong nhóm cũng thôi xếp lớp đã hết chỗ, vì lớp thay có thể là của môn đó.
const thoiCho = (LOP, cd, comp) => {
  const hp = hpCua(comp), p = comp.slice(hp.length + 1) || "chinh", g = cd.nhom.some(n => n.id === cd.mon.find(m => m.ma === hp)?.nhom) && cd.mon.find(m => m.ma === hp).nhom;
  return { ...cd, cho: (cd.cho || []).filter(m => !LOP[m] || compCua(LOP[m]) !== comp), mon: cd.mon.map(m => !m.cho?.length ? m : m.ma === hp ? { ...m, cho: m.cho.filter(x => x !== p) } : g && m.nhom === g ? { ...m, cho: [] } : m) };
};
function duPhong({ lop, cd, khoa, sau = 3 }, { comp, ma }) {
  const r = [], het = cd.hetCho.slice(), maCua = u => u.lop[0].at(-1); let giu = khoa, cu = null;
  { const x = traLoi({ lop, cd }); if (!x.ok) return r; const ds = x.tkb.map(t => t.i.map(i => x.pa[i])); cu = ds.find(t => khoaTKB(t) === khoa) || ds[0]; }
  for (let i = 0; i < sau && ma; i++) {
    het.push(ma); cd = thoiCho(lop, cd, comp); const tinh = c => traLoi({ lop, cd: { ...c, hetCho: het, ghim: c.ghim.filter(m => !het.includes(m)) } }); let x = tinh(cd), boThay = false;
    if (!x.ok) { const c = boThayCo(cd, hpCua(comp)); if (c) { x = tinh(c); boThay = x.ok; if (x.ok) cd = c; } } if (!x.ok) { r.push(null); break; }       // hết lớp của thầy cô bắt buộc thì cho người khác dạy; null: không còn cách xếp nào
    const ds = x.tkb.map(t => t.i.map(j => x.pa[j])), moi = ds.find(t => khoaTKB(t) === giu) || ds[0], C = new Map(cu.map(u => [u.comp, maCua(u)])), M = new Set(moi.map(u => u.comp));
    const thay = moi.find(u => u.comp === comp) || moi.find(u => !C.has(u.comp)), doi = moi.filter(u => u !== thay && C.get(u.comp) !== maCua(u)).map(u => ({ comp: u.comp, ma: maCua(u) }));      // môn tự chọn có thể đổi hẳn sang môn khác
    r.push({ boThay, ma: thay ? maCua(thay) : "", comp: thay?.comp || "", doi, bo: cu.filter(u => !M.has(u.comp) && u.comp !== comp).map(u => u.comp) }); if (!thay) break;
    comp = thay.comp; ma = maCua(thay); giu = khoaTKB(moi); cu = moi;
  }
  return r;
}
