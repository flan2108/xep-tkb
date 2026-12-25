// Đọc file TKB (.xlsx) của trường hoặc của FRC, đưa về một dạng chung, rồi ghép hai file của cùng một kỳ.
"use strict";

// ---------------------------------------------------------------- mở .xlsx (thật ra là file zip chứa XML)
async function moZip(buf, want) {
  const dv = new DataView(buf), u8 = new Uint8Array(buf); let e = u8.length - 22;
  if (u8[0] === 0xD0 && u8[1] === 0xCF) throw new Error("đây là file .xls đời cũ, mở bằng Excel rồi lưu lại thành .xlsx");
  while (e >= 0 && dv.getUint32(e, true) !== 0x06054b50) e--;
  if (e < 0) throw new Error("đây không phải file .xlsx");
  const out = {}; let p = dv.getUint32(e + 16, true);
  for (let i = dv.getUint16(e + 10, true); i > 0; i--) {
    const cach = dv.getUint16(p + 10, true), nen = dv.getUint32(p + 20, true), nl = dv.getUint16(p + 28, true), off = dv.getUint32(p + 42, true), ten = new TextDecoder().decode(u8.subarray(p + 46, p + 46 + nl));
    if (want(ten)) {
      const s = off + 30 + dv.getUint16(off + 26, true) + dv.getUint16(off + 28, true), d = u8.subarray(s, s + nen);
      out[ten] = new TextDecoder().decode(cach ? await new Response(new Blob([d]).stream().pipeThrough(new DecompressionStream("deflate-raw"))).arrayBuffer() : d);
    }
    p += 46 + nl + dv.getUint16(p + 30, true) + dv.getUint16(p + 32, true);
  }
  return out;
}
const giaiMa = s => s.includes("&") ? s.replace(/&(#x?[0-9a-fA-F]+|amp|lt|gt|quot|apos);/g, (m, k) => k[0] === "#" ? String.fromCodePoint(k[1] === "x" ? parseInt(k.slice(2), 16) : +k.slice(1)) : { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'" }[k]) : s;
const chuTrong = x => giaiMa((x.replace(/<rPh\b[\s\S]*?<\/rPh>/g, "").match(/<t\b[^>]*>[\s\S]*?<\/t>/g) || []).map(t => t.replace(/^<t\b[^>]*>|<\/t>$/g, "")).join(""));
const sachChu = x => { const t = String(x ?? "").normalize("NFC").trim(); return t === "NULL" || t === "nan" || t === "None" ? "" : t; };
const boDau = s => String(s).normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d").replace(/Đ/g, "D").toLowerCase();
const gonTen = s => boDau(s).replace(/[^a-z0-9]/g, "");

// ---------------------------------------------------------------- các cột cần dùng (so tên cột sau khi bỏ dấu, bỏ gạch dưới)
const COT = { ky: "ky", ma: "malop", kem: "malopkem", hp: "mahp", ten: "tenhp", kl: "khoiluong", ghi: "ghichu", thu: "thu", gio: "thoigian", tuan: "tuan", phong: "phong", dk: "sldk", max: "slmax", tt: "trangthai", loai: "loailop", khoa: "khoa", ql: "maql", gv: "giangvien", tg: "tgianupdate", chuY: "chuy", kieu: "teachingtype" };
const COT_CAN = { ma: "Mã_lớp", hp: "Mã_HP", ten: "Tên_HP", loai: "Loại_lớp", thu: "Thứ", gio: "Thời_gian", tuan: "Tuần", dk: "SLĐK", max: "SL_Max" };

async function docXlsx(buf) {
  const z = await moZip(buf, n => /^(xl\/(sharedStrings|worksheets\/[^/]+)|docProps\/core)\.xml$/.test(n)), luuLuc = /modified[^>]*>([^<]+)</.exec(z["docProps/core.xml"] || "")?.[1] || "";
  const ss = (z["xl/sharedStrings.xml"] || "").match(/<si\b[^>]*?(?:\/>|>[\s\S]*?<\/si>)/g) || [], nho = [], chuoi = i => nho[i] ??= sachChu(chuTrong(ss[i] || ""));
  const oDong = (xml, chi) => {                                             // một dòng -> {A: "…", B: "…"}; chi: chỉ đọc các cột này
    const o = {}, re = /<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g; let m;
    while ((m = re.exec(xml))) {
      const cot = /\br="([A-Z]+)/.exec(m[1])?.[1]; if (!cot || (chi && !chi.has(cot)) || !m[2]) continue; const kieu = /\bt="(\w+)"/.exec(m[1])?.[1];
      if (kieu === "inlineStr") { o[cot] = sachChu(chuTrong(m[2])); continue; }
      const v = /<v\b[^>]*>([\s\S]*?)<\/v>/.exec(m[2])?.[1] || ""; o[cot] = kieu === "s" ? chuoi(+v) : sachChu(giaiMa(v)).replace(/^(-?\d+)\.0+$/, "$1");
    }
    return o;
  };
  let gan = null;
  for (const ten of Object.keys(z).filter(n => n.includes("worksheets")).sort((a, b) => z[b].length - z[a].length)) {
    const re = /<row\b[^>]*?(?:\/>|>([\s\S]*?)<\/row>)/g, tieuDe = []; let m, cot = null, dem = 0; const dong = [];
    while ((m = re.exec(z[ten]))) {
      if (!m[1]) continue;
      if (!cot) {
        const o = oDong(m[1]), co = Object.fromEntries(Object.entries(o).map(([c, h]) => [gonTen(h), c]));
        if (co.malop && co.mahp) { const thieu = Object.keys(COT_CAN).filter(k => !co[COT[k]]); if (thieu.length) { gan = thieu; break; } cot = Object.entries(COT).filter(([, h]) => co[h]).map(([k, h]) => [k, co[h]]); var chi = new Set(cot.map(x => x[1])); }
        else { for (const v of Object.values(o)) if (v) tieuDe.push(v); if (++dem > 40) break; }
        continue;
      }
      const o = oDong(m[1], chi), r = {}; for (const [k, c] of cot) r[k] = o[c] || ""; if (r.ma && r.hp) dong.push(r);
    }
    if (cot && dong.length) return { tieuDe, cot: cot.map(x => x[0]), dong, luuLuc };
  }
  throw new Error(gan ? `file thiếu cột ${gan.map(k => COT_CAN[k]).join(", ")}` : "không thấy bảng thời khóa biểu (cần có cột Mã_lớp và Mã_HP)");
}

// ---------------------------------------------------------------- Google Sheets đọc qua link: trả về CSV, đưa về cùng dạng với docXlsx
function tachCSV(t) {
  const r = []; let h = [], i = 0; const n = t.length;
  while (i < n) {
    let v = ""; if (t[i] === '"') { for (i++; i < n;) { const j = t.indexOf('"', i); if (j < 0) { v += t.slice(i); i = n; break; } v += t.slice(i, j); i = j + 1; if (t[i] !== '"') break; v += '"'; i++; } }
    else { let j = i; while (j < n && t[j] !== "," && t[j] !== "\n" && t[j] !== "\r") j++; v = t.slice(i, j); i = j; }
    h.push(v); if (t[i] === ",") { i++; if (i < n) continue; h.push(""); } if (t[i] === "\r") i++; if (t[i] === "\n") i++; r.push(h); h = [];
  }
  return r;
}
// Google gộp luôn dòng tiêu đề phía trên vào tên cột ("THỜI KHÓA BIỂU... Kỳ"), nên tên cột là đoạn cuối cùng khớp được
function tenCot(o) { const w = sachChu(o).split(/\s+/), co = new Set(Object.values(COT)); if (co.has(gonTen(o))) return [gonTen(o), true]; for (let k = Math.min(3, w.length); k > 0; k--) { const g = gonTen(w.slice(-k).join("")); if (co.has(g)) return [g, false]; } return ["", false]; }
// Google ghi ngày theo kiểu của người tạo sheet (12/24/26 8:06 hoặc 24/12/2026 08:06). Xét cả cột mới biết số nào là tháng.
function suaNgay(ds, bayGio = Date.now()) {
  const M = ds.map(t => /^(\d{1,2})\/(\d{1,2})\/(\d{2}|\d{4})[ ,]+(\d{1,2}):(\d{2})(?::(\d{2}))?\s*([AP]M)?$/i.exec(t)), co = M.filter(Boolean); if (!co.length) return ds;
  const p2 = x => String(x).padStart(2, "0"), ra = (m, ngayTruoc) => { const [d, th] = ngayTruoc ? [m[1], m[2]] : [m[2], m[1]]; let g = +m[4]; if (/pm/i.test(m[7]) && g < 12) g += 12; if (/am/i.test(m[7]) && g === 12) g = 0; return `${m[3].length === 4 ? m[3] : (+m[3] < 70 ? "20" : "19") + m[3]}-${p2(th)}-${p2(d)} ${p2(g)}:${m[5]}:${m[6] || "00"}`; };
  let truoc = co.some(m => +m[1] > 12); if (!truoc && !co.some(m => +m[2] > 12)) { const xa = f => { const t = Math.max(...co.map(m => lucVN(ra(m, f)) || 0)); return t > bayGio + 864e5 ? Infinity : bayGio - t; }; truoc = xa(true) < xa(false); }
  return ds.map((t, i) => M[i] ? ra(M[i], truoc) : t);
}
function docCSV(t) {
  if (/^\s*</.test(t)) throw new Error("link này không trả về bảng tính, có thể sheet chưa mở cho mọi người xem"); const d = tachCSV(t), tieuDe = [];
  for (let i = 0; i < Math.min(40, d.length); i++) {
    const co = {}; d[i].forEach((o, j) => { const [g, dung] = tenCot(o); if (g && (co[g] === undefined || dung)) co[g] = j; });
    if (co.malop === undefined || co.mahp === undefined) { tieuDe.push(...d[i].filter(Boolean)); continue; }
    const thieu = Object.keys(COT_CAN).filter(k => co[COT[k]] === undefined); if (thieu.length) throw new Error(`sheet thiếu cột ${thieu.map(k => COT_CAN[k]).join(", ")}`);
    const cot = Object.entries(COT).filter(([, h]) => co[h] !== undefined).map(([k, h]) => [k, co[h]]); tieuDe.push(...d[i].filter(o => o.length > 24));
    const dong = d.slice(i + 1).map(h => Object.fromEntries(cot.map(([k, j]) => [k, sachChu(h[j]).replace(/^(-?\d+)\.0+$/, "$1")]))).filter(o => o.ma && o.hp); if (!dong.length) break;
    if (co[COT.tg] !== undefined) { const tg = suaNgay(dong.map(o => o.tg)); dong.forEach((o, q) => { o.tg = tg[q]; }); }
    return { tieuDe, cot: cot.map(x => x[0]), dong, luuLuc: "" };
  }
  throw new Error("không thấy bảng thời khóa biểu trong sheet (cần có cột Mã_lớp và Mã_HP)");
}

// ---------------------------------------------------------------- đưa về dạng chung
// Một lớp: [mã, mã kèm, mã HP, loại, ghi chú, trạng thái, chú ý, khóa, chương trình, thầy cô, đã ĐK, tối đa, [[thứ, vào, tan, tuần, phòng, 1 nếu tuần bị cắt]...], sĩ số lúc]
const phut = t => { const m = /^(\d{1,2}):?(\d{2})$/.exec(t.trim()); return m ? +m[1] * 60 + +m[2] : NaN; };
const suaTuan = t => String(t).replace(/\s/g, "").split(",").filter(Boolean).map(p => { const [a, b] = p.split("-").map(Number); return b && a > b ? `${b - 1}-${b}` : p; }).join(",");
const lucVN = t => { if (/^\d{5}(\.\d+)?$/.test(t)) return Math.round((+t - 25569) * 864e5) - 7 * 36e5; const m = /^(\d{4}-\d\d-\d\d)[ T](\d\d:\d\d:\d\d)/.exec(t || ""); return m ? Date.parse(`${m[1]}T${m[2]}+07:00`) : NaN; };
function chuanHoa(f, bayGio = Date.now()) {
  const loai = f.cot.includes("gv") ? "frc" : "truong", ky = new Map(); let sua = 0;
  for (const o of f.dong) {
    const k = o.ky || "?"; let K = ky.get(k); if (!K) ky.set(k, K = { ky: k, loai, mon: {}, lop: new Map(), luc: 0, co: f.cot }); K.mon[o.hp] ??= [o.ten, o.kl];
    let c = K.lop.get(o.ma); if (!c) K.lop.set(o.ma, c = [o.ma, o.kem || "", o.hp, o.loai.replace(/^DA/, "ĐA"), o.ghi || "", o.tt || "", o.chuY || "", o.khoa || "", o.ql || "", (o.gv || "").replace(/\s*[;\n]\s*/g, ", "), +o.dk || 0, +o.max || 0, [], 0]);
    const tg = o.tg ? lucVN(o.tg) : NaN; if (tg > c[13]) c[13] = tg; if (tg > K.luc) K.luc = tg;         // FRC ghi giờ cập nhật riêng cho từng lớp
    const [a, b] = o.gio.split("-").map(phut), d = +o.thu, t = suaTuan(o.tuan); if (!(d >= 2 && d <= 8) || !(b > a) || !t) continue; if (t !== o.tuan.replace(/\s/g, "")) sua++;
    if (c[12].some(x => x[0] === d && x[1] === a && x[2] === b && x[3] === t)) continue;
    c[12].push([d, a, b, t, o.phong]); if (o.tuan.length > 28 && o.tuan.endsWith(",")) c[12].at(-1).push(1);     // file trường cắt cụt cột Tuần ở 30 ký tự
  }
  // số trong file là của lúc nào: FRC ghi từng dòng; file trường lấy giờ lưu file, nhưng không muộn hơn ngày ghi ở dòng tiêu đề
  let luu = Date.parse(f.luuLuc); const n = /(\d{1,2})[./-](\d{1,2})[./-](20\d\d)/.exec(f.tieuDe.join(" ")), ngay = n ? Date.parse(`${n[3]}-${n[2].padStart(2, "0")}-${n[1].padStart(2, "0")}T23:59:00+07:00`) : NaN;
  if (!Number.isFinite(luu)) luu = Number.isFinite(ngay) ? Math.min(ngay, bayGio) : bayGio; else if (luu > ngay) luu = ngay;
  for (const K of ky.values()) { K.luc ||= luu; for (const c of K.lop.values()) c[13] ||= K.luc; }
  return [...ky.values()].map(K => ({ ky: K.ky, loai, luc: K.luc, mon: K.mon, lop: [...K.lop.values()], coGV: loai === "frc", coKhoa: f.cot.includes("khoa"), tuanSua: sua }));
}

// ---------------------------------------------------------------- ghép file trường và file FRC của cùng một kỳ
// Xét từng lớp: file nào ghi muộn hơn thì lấy lịch, phòng, trạng thái và sĩ số theo file đó. Thầy cô và khóa chỉ FRC có; "Chú ý" chỉ file trường có.
// Chương trình thì bên nào ghi cụ thể hơn lấy bên đó: trường ghi ELITECH cho cả lớp tài năng, Việt Nhật, PFIEV..., còn FRC ghi CT CHUẨN cho cả lớp KSCSDT.
function ghepNguon(truong, frc) {
  if (!truong || !frc) { const x = truong || frc; return x && { ky: x.ky, coGV: x.coGV, coKhoa: x.coKhoa, mon: x.mon, lop: x.lop.map(c => [...c, x.loai]) }; }
  const F = new Map(frc.lop.map(c => [c[0], c])), lop = [];
  for (const t of truong.lop) { const f = F.get(t[0]); F.delete(t[0]); if (!f) { lop.push([...t, "truong"]); continue; } const moi = f[13] > t[13], y = (moi ? f : t).slice(); y[6] = t[6]; y[7] = f[7]; y[8] = f[8] && f[8] !== "CT CHUẨN" ? f[8] : t[8] || f[8]; y[9] = f[9]; y[12] = y[12].map(b => (b[5] && f[12].find(x => x[0] === b[0] && x[1] === b[1] && x[2] === b[2] && x[3].startsWith(b[3]))) || b); lop.push([...y, moi ? "frc" : "truong"]); }
  for (const f of F.values()) lop.push([...f, "frc"]);
  return { ky: truong.ky, coGV: true, coKhoa: frc.coKhoa, mon: { ...truong.mon, ...frc.mon }, lop };
}

// Tòa nhà của một phòng: "D9-402" là D9, "SVD2" là SVD. Không rõ hoặc học online thì để trống.
const toaNha = p => { const t = String(p || "").trim(); return !t || /online/i.test(t) ? "" : t.includes("-") ? t.split("-")[0].trim() : t.replace(/^(SVD)\d+$/, "$1"); };
// ---------------------------------------------------------------- các lớp của những môn đã chọn, dạng bộ giải dùng
const chuaMoDK = c => /(chưa|không)\s+mở/i.test(c[6]) || boDau(c[5]).startsWith("ket thuc"), daHuy = tt => boDau(tt).startsWith("huy");        // trường ghi "Huỷ lớp", FRC ghi "Hủy lớp"
// Dấu của một con số: đổi giờ của số, sĩ số hay số chỗ tối đa là dấu đổi theo
const dauSo = c => `${c.luc}/${c.dk}/${c.max}`;
// vanHet: mã lớp -> dấu của con số lúc người dùng bảo "vẫn hết chỗ". Còn đúng con số đó thì coi lớp là đầy, có số mới thì hết hiệu lực
function dungLop(ds, dsMon, vanHet = {}) {
  const co = new Set(dsMon), L = {}, con = {};
  for (const c of ds) {
    if (!co.has(c[2])) continue; const [ma, kem, hp, loai, ghi, tt, chuY, khoa, ql, gv, dk, max, buoi, luc, nguon] = c;
    L[ma] = { ma, kem, hp, loai, ghi, tt, chuY, chuaMo: chuaMoDK(c), khoa: khoa.split(/\s*,\s*/).filter(Boolean), ql, gv, gvs: gv.split(/\s*,\s*/).filter(Boolean), dk, max, con: vanHet[ma] === dauSo({ luc, dk, max }) ? Math.min(0, max - dk) : max - dk, huy: daHuy(tt), catTuan: buoi.some(b => b[5]), luc, nguon, buoi: buoi.map(([d, s, e, tuan, phong]) => ({ d, s, e, tuan, phong, nha: toaNha(phong) })) };
    if (kem && kem !== ma) (con[kem] ??= []).push(L[ma]);
  }
  for (const m in con) if (L[m]) { const l = con[m].filter(c => !c.huy); L[m].dk = l.reduce((s, c) => s + c.dk, 0); L[m].max = l.reduce((s, c) => s + c.max, 0); L[m].con = l.reduce((s, c) => s + Math.max(0, c.con), 0); }   // trường không ghi sĩ số lớp LT, lấy tổng các lớp con
  return L;
}

// ---------------------------------------------------------------- lớp đã đăng ký, dán từ trang của trường
// Every class code in the pasted text, with the reason when its row says the class is not registered yet ("" means registered).
// The status of a code is the first status phrase after it and before the next code. A lone "Hủy" is ignored: every row of the school's table has that button.
const TT_DK = { "khong thanh cong": "trường báo không thành công", "that bai": "trường báo không thành công", "chua chon": "đang ở mục Chưa chọn", "da chon": "mới chọn, chưa gửi đăng ký", "yeu cau huy": "đang yêu cầu hủy", "thanh cong": "" };
function docMaDK(chu, theoMa) {                                             // theoMa: Map mã lớp -> lớp dạng chung, để biết số nào là mã lớp
  const t = boDau(chu).replace(/\s+/g, " "), so = [...t.matchAll(/\b\d{5,7}\b/g)], M = so.filter(m => theoMa.has(m[0])), la = [...new Set(so.map(m => m[0]).filter(m => !theoMa.has(m) && !/^20\d\d[1-3]$/.test(m)))];
  const tt = M.map((m, i) => new RegExp(Object.keys(TT_DK).join("|")).exec(t.slice(m.index + m[0].length, M[i + 1]?.index))?.[0]), kem = (a, b) => theoMa.get(a)[1] === b || theoMa.get(b)[1] === a;
  for (let i = M.length - 2; i >= 0; i--) if (tt[i] === undefined && kem(M[i][0], M[i + 1][0])) tt[i] = tt[i + 1];      // cột "Lớp đi kèm" nằm ngay sau mã lớp, trạng thái ở cuối dòng là của cả hai
  const hang = x => x === undefined ? 0 : TT_DK[x] ? 1 : 2, r = new Map(); M.forEach((m, i) => { if (!r.has(m[0]) || hang(tt[i]) > hang(r.get(m[0]))) r.set(m[0], tt[i]); });
  return { ds: [...r].map(([ma, x]) => ({ ma, loi: TT_DK[x] || "" })), la };
}
