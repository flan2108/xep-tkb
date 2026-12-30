// Giao diện trang Xếp TKB. Phần tính nằm ở giai.js, phần đọc file ở du-lieu.js.
"use strict";
{
const $ = id => document.getElementById(id), V = document.currentScript.src.match(/\?.*$/)?.[0] || "", esc = s => String(s ?? "").replace(/[&<>"']/g, c => "&#" + c.charCodeAt() + ";");
const so = n => n.toLocaleString("vi-VN"), gio = m => String(m / 60 | 0).padStart(2, "0") + ":" + String(m % 60).padStart(2, "0"), thu = d => d === 8 ? "CN" : "T" + d, dsThu = l => l.map(thu).join(", ");
const phutTu = v => { const s = String(v ?? "").trim().toLowerCase(), m = /^(\d{1,2})\s*[:h.]\s*(\d{0,2})$/.exec(s) || /^(\d{1,2})(\d{2})$/.exec(s) || /^(\d{1,2})$/.exec(s), g = m ? +m[1] : 99, p = m ? +(m[2] || 0) : 0; return g < 24 && p < 60 ? g * 60 + p : NaN; };   // hiểu 17:30, 17h30, 1730, 17
const HUE = [30, 250, 150, 90, 310, 200, 55, 350, 120, 275, 175, 330, 225, 72, 135, 12];               // oklch hues, neighbours far apart so that courses are easy to tell apart

// ---------------------------------------------------------------- cài đặt của một kỳ
const TC_GOC = () => [{ id: "t1", loai: "som", gio: 405, bat: true }, { id: "t2", loai: "nghi", thu: [7, 8], bat: true }, { id: "t3", loai: "tranh", tu: 1020, den: 1140, bat: true }, { id: "t4", loai: "tranh", tu: 900, den: 1020, bat: true }, { id: "t5", loai: "itngay", bat: true }, { id: "t6", loai: "trua", tan: 705, vao: 750, bat: true }, { id: "t7", loai: "nhe", thu: [2, 6], moc: 1080, bat: true }, { id: "t8", loai: "trong", bat: true }];
const CD_GOC = () => ({ mon: [], nhom: [], tieuChi: TC_GOC(), ql: ["CT CHUẨN"], boKhoa: [], boChuaMo: false, boGhi: ["tài năng"], ban: [], khung: {}, ghim: [], daDK: [], daTich: [], hetCho: [], cho: [], vanHet: {}, banBe: [] });
// Mỗi loại tiêu chí: tên hiện ra, cách ghi chỉ số, các ô sửa được
const LOAI = {
  som: { chon: "Không học sớm", ten: t => t.gio <= 405 ? "Không học lúc 06:45" : `Không vào học từ ${gio(t.gio)} trở về trước`, ghi: v => `${so(v[0])} buổi`, moi: { gio: 405 }, o: ["gio"] },
  nghi: { chon: "Nghỉ một số thứ", ten: t => `Nghỉ ${dsThu(t.thu)}`, ghi: v => `phải học ${so(v[0])} ngày`, moi: { thu: [7, 8] }, o: ["thu"] },
  tranh: { chon: "Tránh một khung giờ", ten: t => `Không học ${gio(t.tu)}–${gio(t.den)}${t.thu?.length ? ` ${dsThu(t.thu)}` : ""}`, ghi: v => `${so(v[0])} ngày, ${so(v[1])} phút`, moi: { tu: 1020, den: 1140, thu: [] }, o: ["tu", "den", "thu"] },
  itngay: { chon: "Được nghỉ nhiều ngày", ten: () => "Được nghỉ nhiều ngày", ghi: v => `đi học ${so(v[0])} ngày`, moi: {}, o: [] },
  trua: { chon: "Không học xuyên trưa", ten: t => t.tan === 705 && t.vao === 750 ? "Không học xuyên trưa" : `Không tan ${gio(t.tan)} rồi vào ${gio(t.vao)}`, ghi: v => `${so(v[0])} ngày`, moi: { tan: 705, vao: 750 }, o: ["tan", "vao"] },
  nhe: { chon: "Vài thứ học ít thôi", ten: t => `${dsThu(t.thu)} học ít`, ghi: v => `${so(v[0])} ngày, ${so(v[1])} phút học, ${so(v[2])} phút chờ`, moi: { thu: [2, 6], moc: 1080 }, o: ["thu", "moc"] },
  trong: { chon: "Ít giờ trống giữa 2 lớp", ten: () => "Ít giờ trống giữa 2 lớp", ghi: v => `${so(v[0])} phút`, moi: {}, o: [] },
  qua: { chon: "Không học quá nhiều một ngày", ten: t => `Không học quá ${so(t.phut / 60)} tiếng một ngày`, ghi: v => `quá ${so(v[0])} ngày`, moi: { phut: 360 }, o: ["phut"] },
  somon: { chon: "Số môn mỗi ngày", ten: t => !t.it ? `Mỗi ngày nhiều nhất ${t.nhieu} môn` : !t.nhieu ? `Ngày nào đi học thì ít nhất ${t.it} môn` : t.it === t.nhieu ? `Ngày nào đi học thì đúng ${t.it} môn` : `Ngày nào đi học thì ${t.it} đến ${t.nhieu} môn`, ghi: v => v[0] ? `${so(v[0])} ngày ngoài mức, lệch tổng cộng ${so(v[1])} môn` : "ngày nào cũng đúng mức", moi: { it: 2, nhieu: 3 }, o: ["it", "nhieu"], chu: "Ngày không có lớp thì không tính. Một môn có hai lớp trong ngày vẫn là một môn. Không cần mức nào thì để trống ô đó." },
  lien: { chon: "Không học liền quá lâu", ten: t => `Không học liền quá ${so(t.phut / 60)} tiếng`, ghi: v => `${so(v[0])} ngày, quá tổng cộng ${so(v[1])} phút`, moi: { phut: 240 }, o: ["phut"], chu: "Học liền là các lớp nối nhau, nghỉ giữa không quá 30 phút. Tính từ lúc vào lớp đầu tới lúc tan lớp cuối." },
  buoi: { chon: "Ít buổi đến trường", ten: () => "Ít buổi đến trường", ghi: v => `${so(v[0])} buổi`, moi: {}, o: [], chu: "Mỗi sáng hoặc chiều có lớp tính là một buổi. Trang sẽ dồn lớp vào cùng buổi." },
  nha: { chon: "Ít đổi tòa nhà", ten: () => "Ít đổi tòa nhà giữa hai lớp liền nhau", ghi: v => `${so(v[0])} lần đổi`, moi: {}, o: [], chu: "Chỉ xét hai lớp cách nhau không quá 30 phút. Tòa nhà lấy theo tên phòng, ví dụ D9-402 là tòa D9." },
  cho: { chon: "Chắc chỗ", ten: t => `Chắc chỗ: lớp còn từ ${so(t.nguong)} chỗ`, ghi: v => `${so(v[0])} lớp còn ít hơn`, moi: { nguong: 20 }, o: ["nguong"], chu: "Tránh chọn lớp sắp hết. Các lớp cùng giờ thay được cho nhau thì cộng chỗ lại." },
  chung: { chon: "", ten: () => "Học chung với bạn", ghi: v => `${so(v[0])} lớp không chung`, moi: {}, o: [] },
  thay: { chon: "", ten: () => "Đúng thầy cô mình ưu tiên", ghi: v => `${so(v[0])} môn khác người`, moi: {}, o: [] }
};
const NHAN_O = { gio: "Tránh vào học từ giờ này trở về trước", thu: "Áp dụng cho thứ", tu: "Từ", den: "đến", tan: "Tan lúc", vao: "rồi vào lúc", moc: "Tính phút chờ từ lúc tan tới", phut: "Nhiều nhất mấy tiếng", nguong: "Coi là chắc khi còn từ mấy chỗ", it: "Ít nhất mấy môn", nhieu: "Nhiều nhất mấy môn" };
// Cài đặt có thể đến từ link người khác gửi nên kiểm tra từng ô trước khi dùng
function sachCD(x) {
  const g = CD_GOC(); if (!x || typeof x !== "object") return g; const ds = v => Array.isArray(v) ? v.slice(0, 400) : [], chu = (v, n = 60) => typeof v === "string" ? v.slice(0, n) : "", dsChu = (v, n) => [...new Set(ds(v).map(z => chu(z, n)).filter(Boolean))], ph = (v, m) => Number.isFinite(v) ? Math.min(1440, Math.max(0, Math.round(v))) : m, dsT = v => [...new Set(ds(v))].filter(d => MOI_THU.includes(d)).sort();
  const ma = v => /^[A-Za-z]{1,6}\d{1,5}[A-Za-z]{0,3}$/.test(v) ? v : "", r = { ...g }, co = new Set(), coId = [];
  r.nhom = ds(x.nhom).filter(n => n && chu(n.id)).map(n => ({ id: chu(n.id, 12), ten: chu(n.ten, 40) || "Tự chọn", chon: Math.max(1, Math.min(20, n.chon | 0)) }));
  r.mon = ds(x.mon).filter(m => m && ma(m.ma) && !co.has(m.ma) && co.add(m.ma)).slice(0, 40).map((m, i) => ({ ma: m.ma, nhom: r.nhom.some(n => n.id === m.nhom) ? m.nhom : null, thay: dsChu(m.thay), uu: m.uu ? 1 : 0, bo: dsChu(m.bo, 10), cho: dsChu(m.cho, 10), mau: Number.isInteger(m.mau) ? m.mau % HUE.length : i % HUE.length, ...(dsChu(m.thayCu).length ? { thayCu: dsChu(m.thayCu) } : {}) }));
  if (Array.isArray(x.tieuChi)) r.tieuChi = ds(x.tieuChi).filter(t => t && LOAI[t.loai]).slice(0, 30).map((t, i, l) => { const m = LOAI[t.loai].moi, id = /^t\d{1,3}$/.test(t.id) && l.findIndex(x => x.id === t.id) === i ? t.id : idMoi({ tieuChi: [...l, ...coId] }), o = { id, loai: t.loai, bat: t.bat !== false }; coId.push(o); for (const k in m) o[k] = k === "thu" ? dsT(t.thu) : ph(t[k], m[k]); if ((t.loai === "nghi" || t.loai === "nhe") && !o.thu.length) o.thu = m.thu; if (t.loai === "somon") { o.it = Math.min(12, o.it); o.nhieu = Math.min(12, o.nhieu); if (!o.it && !o.nhieu) Object.assign(o, m); if (o.nhieu) o.it = Math.min(o.it, o.nhieu); } return o; });
  if (Array.isArray(x.ql)) r.ql = dsChu(x.ql, 40); r.boKhoa = dsChu(x.boKhoa, 12); r.boChuaMo = !!x.boChuaMo; if (Array.isArray(x.boGhi)) r.boGhi = dsChu(x.boGhi, 60);
  r.ban = ds(x.ban).filter(b => b && MOI_THU.includes(b.d) && ph(b.s) < ph(b.e)).map(b => ({ d: b.d, s: ph(b.s), e: ph(b.e) }));
  for (const k of ["ghim", "daDK", "daTich", "hetCho", "cho"]) r[k] = dsChu(x[k], 10); if (x.vanHet && typeof x.vanHet === "object") for (const [k, v] of Object.entries(x.vanHet).slice(0, 100)) if (/^\d{4,8}$/.test(k) && /^\d{1,15}(\/\d{1,6}){2}$/.test(v)) r.vanHet[k] = String(v); r.banBe = ds(x.banBe).filter(b => b && typeof b === "object").slice(0, 10).map((b, i) => ({ ten: chu(b.ten, 30) || `Bạn ${i + 1}`, ma: dsChu(b.ma, 10).filter(m => /^\d{4,8}$/.test(m)).slice(0, 60) })).filter(b => b.ma.length); if (x.khung && typeof x.khung === "object") for (const k of Object.keys(x.khung).slice(0, 60)) if (typeof x.khung[k] === "string") r.khung[chu(k, 30)] = x.khung[k].slice(0, 2000);
  return r;
}

// ---------------------------------------------------------------- cất trên máy: cài đặt ở localStorage, file TKB ở IndexedDB
const kho = { lay(k) { try { return JSON.parse(localStorage.getItem("xep-tkb:" + k)); } catch { return null; } }, ghi(k, v) { try { localStorage.setItem("xep-tkb:" + k, JSON.stringify(v)); return true; } catch { return false; } }, xoa(k) { try { localStorage.removeItem("xep-tkb:" + k); } catch {} } };
const tep = {
  nho: new Map(), db: null, mo() { return this.db ??= new Promise(ok => { try { const r = indexedDB.open("xep-tkb", 1); r.onupgradeneeded = () => r.result.createObjectStore("tep"); r.onsuccess = () => ok(r.result); r.onerror = r.onblocked = () => ok(null); } catch { ok(null); } }); },
  async lam(kieu, f) { const db = await this.mo(); if (!db) return null; return new Promise(ok => { try { const t = db.transaction("tep", kieu), r = f(t.objectStore("tep")); t.oncomplete = () => ok(r.result ?? true); t.onerror = t.onabort = () => ok(null); } catch { ok(null); } }); },
  async tatCa() { const db = await this.mo(); if (db) { const k = await this.lam("readonly", s => s.getAllKeys()), v = await this.lam("readonly", s => s.getAll()); if (Array.isArray(k) && Array.isArray(v)) k.forEach((x, i) => this.nho.set(x, v[i])); } return this.nho; },
  async ghi(k, v) { this.nho.set(k, v); return !!await this.lam("readwrite", s => s.put(v, k)); }, async xoa(k) { this.nho.delete(k); await this.lam("readwrite", s => s.delete(k)); }
};
const dsKy = () => [...new Set([...tep.nho.keys()].filter(k => /:(truong|frc)$/.test(k)).map(k => k.split(":")[0]))].sort().reverse();

// ---------------------------------------------------------------- máy tính chạy nền (tho.js); trình duyệt không cho thì tính ngay tại đây
class Tho {
  cho = new Map(); id = 0; w = null;
  may() { if (this.w || Tho.hong) return this.w; try { this.w = new Worker("js/tho.js" + V); this.w.onmessage = ({ data: d }) => { const c = this.cho.get(d.id); if (!c) return; if ("i" in d) return c.tung(d.i, d.kq); this.cho.delete(d.id); d.loi ? c.sai(new Error(d.loi)) : c.xong(d.kq); }; this.w.onerror = () => { Tho.hong = true; const l = [...this.cho.values()]; this.dung(); for (const c of l) c.lai(); }; } catch { Tho.hong = true; } return this.w; }
  dung() { this.w?.terminate(); this.w = null; this.dem = null; this.cho.clear(); }
  goi(viec, du, tung, chuyen) {
    return new Promise((xong, sai) => {
      const taiCho = async () => { try { await new Promise(r => setTimeout(r)); if (viec === "doc") return xong(chuanHoa(await docXlsx(du.buf))); if (viec === "csv") return xong(chuanHoa(docCSV(du.chu))); if (viec === "giai") return xong(traLoi(du)); const goc = this.dem = {}; for (let i = 0; i < du.ds.length; i++) { await new Promise(r => setTimeout(r)); if (this.dem !== goc) return; if (viec === "duphong") { tung(i, duPhong(du, du.ds[i])); continue; } tung(i, traLoi({ lop: du.lop, cd: du.ds[i], tuy: { toiDa: 1, ms: [150, 400, 400] }, gon: true })); } xong(true); } catch (e) { sai(e); } };
      const w = this.may(); if (!w) return taiCho(); const id = ++this.id; this.cho.set(id, { xong, sai, tung, lai: taiCho }); w.postMessage({ id, viec, ...du }, chuyen || []);
    });
  }
}
Tho.hong = typeof Worker !== "function" || location.protocol === "file:"; const thoChinh = new Tho(), thoPhu = new Tho(), thoDoc = new Tho(), thoDuPhong = new Tho();

// ---------------------------------------------------------------- trạng thái
let ky = null, NG = {}, DL = null, cd = CD_GOC(), LOP = {}, KY = null, kq = null, dsTKB = [], xem = null, csTruoc = null, vuaDoi = new Set(), lichSu = [], luot = 0, linkCho = null, toBan = false, NHIP = {}, DP = new Map(), moThe = new Set();
const cdTinh = (c = cd) => c.daTich.length ? { ...c, daDK: [...c.daDK, ...c.daTich] } : c;       // lớp đã tích trên trang của trường: bộ giải giữ cứng như lớp đã đăng ký
// The classes of the chosen courses, with the ones the student called "still full" counted as full
const lopCua = (D = DL) => dungLop(D.lop, cd.mon.map(m => m.ma), cd.vanHet);
// A class with no seat gets into the timetable only when the student is waiting for someone to cancel
const dangCho = u => !u.xong && chinh(u).con <= 0, choCa = (c, hp, p) => !!c.mon.find(m => m.ma === hp)?.cho.includes(p);
const xongThat = u => u.xong && !cd.daTich.includes(maChinh(u)), daTich = u => u.xong && cd.daTich.includes(maChinh(u));
const tenMon = hp => DL?.mon[hp]?.[0] || hp, tenComp = k => { const [h, p] = k.split(" "); return tenMon(h) + (p ? " " + p : ""); }, monCua = hp => cd.mon.find(m => m.ma === hp), mauCua = hp => HUE[monCua(hp)?.mau ?? 0];
const tenNgan = hp => { const t = tenMon(hp); if (t.length <= 7) return t; const v = t.replace(/[(),.\-–/:]/g, " ").split(/\s+/).filter(Boolean).map(x => /^(\d+|[IVX]+)$/.test(x) ? " " + x : x[0].toUpperCase()).join("").trim(); return v.length > 1 && v.length <= 6 ? v : hp; };   // ô hẹp: viết tắt nếu gọn, không thì dùng mã môn
const maChinh = u => u.lop[0].at(-1), chinh = u => LOP[maChinh(u)], coLich = u => u.buoi.length > 0;
const khi = t => { const d = new Date(t); return `${d.toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" })} ngày ${d.getDate()}/${d.getMonth() + 1}${d.getFullYear() === new Date().getFullYear() ? "" : "/" + d.getFullYear()}`; };
const khiNao = u => { const l = u.lop[0].map(m => [...new Set(LOP[m].buoi.map(b => `${thu(b.d)} ${gio(b.s)}–${gio(b.e)}`))].join(" và ") || "chưa có lịch"); return l.length > 1 && l[0] !== l[1] ? `LT ${l[0]}, ${chinh(u).loai} ${l[1]}` : l[0]; };
const tuanThuong = () => { const d = new Map(); for (const c of Object.values(LOP)) for (const b of c.buoi) d.set(b.tuan, (d.get(b.tuan) || 0) + 1); return [...d].sort((a, b) => b[1] - a[1])[0]?.[0]; }; let TT = "";
function chiTiet(u) {
  const ds = u.lop[0].map(m => LOP[m]), cap = ds.length > 1, p = c => [...new Set(c.buoi.map(b => b.phong).filter(Boolean))].join(", "), t = c => [...new Set(c.buoi.map(b => b.tuan))].join("; "), cungGio = !cap || new Set(ds.map(c => c.buoi.map(b => `${b.d}.${b.s}.${b.e}`).join())).size === 1; let s = khiNao(u);
  if (!cap) { if (p(ds[0])) s += `, ${p(ds[0])}`; if (t(ds[0]) && t(ds[0]) !== TT) s += `, tuần ${t(ds[0]).replaceAll(",", ", ")}`; } else s += cungGio ? `, ${[...new Set(ds.map(p))].filter(Boolean).join(", ")}, LT và ${ds[1].loai} học xen tuần` : `, ${ds.map(p).filter(Boolean).join(", ")}`;
  const g = [...new Set(ds.map(c => c.gv).filter(Boolean))].join(", "); return s + (g ? `, GV ${g}` : "");
}
const lien = s => s.length < 24 ? s.replaceAll(" ", "\u00a0") : s;                                     // short words that belong together stay on one line
const ghiTruong = u => { const n = u.lop[0].map(m => LOP[m]).find(c => c.chuY), c = chinh(u); return n ? `Trường ghi: ${n.chuY}` : c.tt && c.tt !== "Đăng ký" ? `Trường ghi: ${lien(c.tt)}${c.khoa.length ? `, ${lien(`lớp cho ${c.khoa.join(", ")}`)}` : ""}` : ""; };
const thieuTuan = u => u.lop[0].some(m => LOP[m].catTuan) ? "File trường ghi thiếu tuần học của lớp này, thả thêm file FRC để có đủ" : "", canhBao = u => thieuTuan(u) || ghiTruong(u);

// ---------------------------------------------------------------- tính lại
function doi(f, loi) { lichSu.push(JSON.stringify({ cd, xem: xem?.khoa })); if (lichSu.length > 80) lichSu.shift(); f(cd); return tinh(loi, true); }
const luu = () => { if (ky) kho.ghi("cd:" + ky, { cd, xem: xem?.khoa }); };
// What changed besides the thing the student just did. a: classes before, b: classes now, monCu: courses before.
// Classes of a course that was just added or removed go without saying
function moTaDoi(a, b, monCu) {
  const A = new Map(a.map(u => [u.comp, u])), r = [], them = [], nhom = k => monCua(hpCua(k))?.nhom; vuaDoi = new Set();
  for (const u of b) { const x = A.get(u.comp); A.delete(u.comp); if (!x) { if (monCu.has(u.hp)) them.push(u); } else if (x.chu !== u.chu) r.push(`${tenComp(u.comp)} sang ${khiNao(u)}`); else if (x.chinh !== maChinh(u)) r.push(`${tenComp(u.comp)} sang lớp ${maChinh(u)} cùng giờ`); else continue; vuaDoi.add(u.comp); }
  const bo = [...A.keys()].filter(k => monCua(hpCua(k))), le = them.filter(u => { const i = nhom(u.comp) ? bo.findIndex(k => nhom(k) === nhom(u.comp)) : -1; if (i >= 0) r.push(`${tenComp(bo.splice(i, 1)[0])} sang ${tenComp(u.comp)} ${khiNao(u)}`); return i < 0; });      // an elective took the place of another one of its group
  if (vuaDoi.size > 3 && vuaDoi.size > b.length / 2) vuaDoi = new Set();                  // when most of the timetable is new, marking every class says nothing
  const n = r.length + le.length + bo.length; return n > 2 ? ` Đổi ${n} lớp.` : [r.length && `Đổi ${r.join("; ")}.`, le.length && `Thêm ${le.map(u => `${tenComp(u.comp)} ${khiNao(u)}`).join("; ")}.`, bo.length && `Bỏ ${bo.map(tenComp).join("; ")}.`].filter(Boolean).map(x => " " + x).join("");
}
let henCho = 0, monLan = new Set();                                                // monLan: the courses of the last timetable
async function tinh(loi, lui) {
  try { $("theLop").hidePopover(); } catch {}
  const l = ++luot, cu = xem?.ds && { khoa: xem.khoa, ds: xem.ds.map(u => ({ comp: u.comp, chu: u.chu, chinh: u.chinh })) }, giu = cu?.khoa || xem?.khoa, cs0 = xem?.cs || null; thoPhu.dung(); thoDuPhong.dung(); DP = new Map();
  const cuLop = LOP, moi = LOP = DL ? lopCua() : {}; for (const m in cd.vanHet) if (!LOP[m] || dauSo(LOP[m]) !== cd.vanHet[m]) delete cd.vanHet[m]; TT = tuanThuong(); luu();
  if (!cd.mon.length) { kq = null; dsTKB = []; xem = null; tin(loi || "", lui); return ve(); }
  // The old timetable stays on the screen until the new one is ready, so its classes have to stay known too. The left column shows the change right away
  for (const m of xem?.ds?.flatMap(u => u.lop.flat()) || []) if (!moi[m] && cuLop[m]) { if (LOP === moi) LOP = { ...moi }; LOP[m] = cuLop[m]; }
  $("bHoan").disabled = !lichSu.length; try { giuCho(veTrai); } catch (e) { console.error(e); }
  if (thoChinh.cho.size) thoChinh.dung(); clearTimeout(henCho); henCho = setTimeout(() => { if (l === luot) { document.body.classList.add("dangtinh"); $("tongket").textContent = "Đang tính…"; } }, 250);
  let r; try { r = await thoChinh.goi("giai", { lop: moi, cd: cdTinh() }); } catch (e) { r = { ok: false, loi: e.message, thieu: [], pa: [], bao: [], phan: {}, tkb: [] }; } if (l !== luot) return; LOP = moi; clearTimeout(henCho); document.body.classList.remove("dangtinh");
  try { KY = chuanBi(LOP); } catch {} for (const u of r.pa) u.buoi = u.lop[0].flatMap(m => LOP[m].buoi); kq = r; kq.CS = lapChiSo(cd.tieuChi, KY?.tong || 1);
  dsTKB = r.tkb.map(x => ({ ds: x.i.map(i => r.pa[i]), nhom: x.nhom, ma: x.ma })); for (const x of dsTKB) x.khoa = khoaTKB(x.ds);
  csTruoc = null; vuaDoi = new Set(); let s = loi || "";
  if (r.ok) { xem = dsTKB.find(x => x.khoa === giu) || dsTKB[0]; ganXem(); if (cu && loi) { s += moTaDoi(cu.ds, xem.ds, monLan); csTruoc = cs0; } monLan = new Set(cd.mon.map(m => m.ma)); }
  tin(r.ok ? s : loi || "", lui); luu(); ve(); tinhDuPhong();
}
// Lớp dự phòng của từng lớp chưa đăng ký, tính ở nền ngay sau mỗi lần có TKB mới
function tinhDuPhong() {
  thoDuPhong.dung(); DP = new Map(); if (!kq?.ok || !xem?.ds) return; const l = luot, ds = thuTuDK(xem.ds).filter(coLich).map(u => ({ comp: u.comp, ma: maChinh(u) })); if (!ds.length) return;
  thoDuPhong.goi("duphong", { lop: LOP, cd: cdTinh(), khoa: xem.khoa, ds }, (i, r) => { if (l !== luot) return; DP.set(ds[i].comp, r); for (const o of document.querySelectorAll(`[data-dp="${CSS.escape(ds[i].comp)}"]`)) o.innerHTML = chuDuPhong(ds[i].comp, +(o.dataset.gon ?? 3)); }).catch(() => {});
}
const khiLop = c => [...new Set(c.buoi.map(b => `${thu(b.d)} ${gio(b.s)}`))].join(" và ") || "chưa có lịch", khiMa = m => khiLop(LOP[m]);
// sau: 0 only the notice that nothing can replace the class, 1 that notice or the first backup, 2 only the first backup, 3 only the list of backups
function chuDuPhong(comp, sau) {
  const r = DP.get(comp); if (!r) return sau ? "Đang tính lớp dự phòng…" : ""; const u = xem.ds.find(u => u.comp === comp), cho = dangCho(u) || duocCho(u); if (!r[0]?.ma) return sau > 1 ? "" : `<span class="baodo">${cho ? "Không chờ được là không còn lớp nào thay" : "Hết chỗ là không còn lớp nào thay"}</span>`; if (!sau) return ""; let cu = chinh(u), c0 = comp;
  const l = r.slice(0, sau < 3 ? 1 : 3).filter(x => x?.ma).map(x => { const c = LOP[x.ma], g = c.buoi.length && cu.buoi.map(b => `${b.d}.${b.s}`).join() === c.buoi.map(b => `${b.d}.${b.s}`).join(), t = `${nutMa(x.ma)} ${x.comp !== c0 ? esc(tenComp(x.comp)) + " " : ""}${g ? "cùng giờ" : khiMa(x.ma)}, còn ${so(c.con)}${x.boThay ? `, ${c.gv ? "GV " + esc(c.gv) : "GV khác"}` : ""}${x.doi.length ? `, đổi thêm ${x.doi.length} lớp` : ""}`; cu = c; c0 = x.comp; return t; }), dau = cho ? "Chờ không được thì lấy" : "Hết thì lấy"; return sau < 3 ? `${dau} ${l[0]}` : `${dau}${l.length > 1 ? " lần lượt" : ""}<ol class="dsdp">${l.map(x => `<li>${x}</li>`).join("")}</ol>`;
}
function ganXem() { for (const u of xem.ds) u.chinh = maChinh(u); xem.cs = Object.fromEntries(kq.CS.tc.map(t => [t.id, Object.assign([], { loai: t.loai })])); chiSo(KY, kq.CS, xem.ds).forEach((v, i) => xem.cs[kq.CS.cs[i].id].push(v)); }
let henTat = 0; function tin(s, lui) { $("tin").textContent = s; if (s && lui && lichSu.length) { const b = document.createElement("button"); b.textContent = "Hoàn tác"; b.onclick = e => { e.stopPropagation(); hoanTac(); }; $("tin").append(b); } $("tin").hidden = !s; clearTimeout(henTat); if (s) henTat = setTimeout(() => tin(""), 7000 + s.length * 40); }

// ---------------------------------------------------------------- vẽ
const dat = (o, chu) => { if (o.chuCu !== chu) o.innerHTML = o.chuCu = chu; };       // leave a part alone when it reads the same, so a click in progress is not lost to a redraw
const giuCho = viec => { const f = document.activeElement?.id; viec(); if (f && document.activeElement?.id !== f) $(f)?.focus?.({ preventScroll: true }); };       // redraw without losing the keyboard's place
const veTrai = () => { veMon(); veUuTien(); veBan(); veBanBe(); veLoc(); veGhim(); veDatLai(); };
const ve = () => giuCho(veHet);
function veHet() {
  const coKQ = !!kq?.ok, coMon = !!cd.mon.length; $("batdau").hidden = !!DL; document.querySelector("main").hidden = !DL; for (const b of ["buoc", "bHoan", "bMenu", "nguon", "sKy"]) $(b).hidden = !DL; $("bHoan").disabled = !lichSu.length;
  document.title = ky ? `Xếp TKB ${ky}` : "Xếp TKB"; if (!DL) return;
  $("sKy").innerHTML = dsKy().map(k => `<option value="${esc(k)}">Kỳ ${esc(k)}</option>`).join(""); $("sKy").value = ky; veNguon();
  for (const i of ["chon", "luoi", "dkCo"]) $(i).hidden = !coKQ; $("hong").hidden = !kq || coKQ; $("trong").hidden = coMon; $("bTiepUu").disabled = !coMon; $("bXuat").disabled = !coKQ;
  if (coKQ) { veChon(); veDS(); } else { if (kq && !NHANH.mo) veHong($("hong")); veDKTrong(); } if (!coMon) veTrong(); veLuuY(); veTrai(); xepCot(); if (coKQ) veLich();
  if (NHANH.mo) NHANH.ve();
}
const khiGon = t => new Date(t).toDateString() === new Date().toDateString() ? khi(t).split(" ")[0] : khi(t);
function veNguon() {
  const p = $("nguon"), t = Object.values(LOP).filter(c => c.loai !== "LT" && c.luc > 1e12).map(c => c.luc).sort((a, b) => a - b), co = ["frc", "truong"].filter(l => nguon[l].link), hong = co.filter(l => nguon[l].loi);
  const lay = hong.length ? `Chưa lấy được số của ${hong.map(l => TEN_NGUON[l]).join(" và ")}` : co.length ? `${co.length > 1 ? "FRC và trường" : co[0] === "frc" ? "FRC" : "Trường"} tự cập nhật` : "Theo file đã thả"; let luc = Math.max(0, ...[NG.truong, NG.frc].filter(Boolean).map(x => x.luc)), cu = false;
  if (t.length) { luc = t[Math.floor(t.length * .1)]; cu = Date.now() - luc > 864e5; }
  p.innerHTML = `<i></i><span>${hong.length || !luc ? lay : `Sĩ số lúc ${khiGon(luc)}`}</span>`; p.title = `${lay}${luc ? `. Sĩ số lúc ${khi(luc)}` : ""}. Bấm để xem dữ liệu TKB.`; p.className = hong.length ? "cu loilink" : cu ? "cu" : co.length ? "tu" : "";
}
// A made-up week without words: shows what the page will give before there is anything to show
const CANH = [[0, 0, 26, 0], [0, 34, 20, 3], [1, 12, 30, 1], [1, 58, 24, 4], [2, 0, 18, 2], [2, 26, 22, 5], [3, 48, 32, 6], [4, 8, 24, 7], [4, 40, 18, 0]].map(([d, t, c, m]) => `<i style="left:${d * 20}%;top:${t}%;height:${c}%;--h:${HUE[m]}"></i>`).join(""); document.querySelector("#batdau .canh").innerHTML = CANH;
function veTrong() {
  $("trong").innerHTML = `<div class="canh" aria-hidden="true">${CANH}</div><div class="loimoi"><h2>Lịch của bạn sẽ hiện ở đây</h2><p>Thêm môn là trang xếp lịch ngay. Có sẵn danh sách mã thì dán cả vào ô tìm, ví dụ IT3040, IT3070, MI1131.</p><div class="hangnut"><button class="chinh hep" data-tab="mon">Thêm môn</button>${dsBo().length ? "<button data-bo-mon>Dùng bộ môn đã lưu</button>" : ""}</div></div>`;
}
// Step 3 while there is no timetable to register
function veDKTrong() { $("hDK").textContent = "Chưa có lịch để đăng ký"; $("tDK").textContent = cd.mon.length ? "Phần lịch đang ghi lý do và cách gỡ." : "Thêm môn ở bước 1 trước đã."; $("bNhanh").hidden = $("bChep").hidden = true; }
const nhomCua = hp => cd.nhom.find(g => g.id === monCua(hp)?.nhom);
const moTaTKB = x => { const tc = x.ds.filter(u => nhomCua(u.hp) && u.phan === "chinh").sort((a, b) => cd.mon.findIndex(m => m.ma === a.hp) - cd.mon.findIndex(m => m.ma === b.hp)).map(u => `${tenMon(u.hp)}${u.buoi[0] ? " " + thu(u.buoi[0].d) : ""}`), n = x.ds.filter(dangCho).length, it = Math.min(...x.ds.filter(u => !dangCho(u)).map(u => u.cho)); return `Lịch ${dsTKB.indexOf(x) + 1}: ${n ? `${n} lớp đang chờ chỗ${isFinite(it) ? `, môn khác ít nhất còn ${so(it)}` : ""}` : isFinite(it) ? `môn ít chỗ nhất còn ${so(it)}` : "đã đăng ký đủ"}${tc.length ? `. ${tc.join(", ")}` : ""}`; };
function veChon() {
  const s = $("sTKB"), hien = dsTKB.length > 300 ? [...new Set([...dsTKB.slice(0, 300), xem])] : dsTKB, nhom = new Map(), n = dsTKB.length, i = dsTKB.indexOf(xem); for (const x of hien) nhom.has(x.nhom) ? nhom.get(x.nhom).push(x) : nhom.set(x.nhom, [x]);
  s.innerHTML = [...nhom.values()].map((l, k) => `<optgroup label="Khung giờ ${k + 1}">${l.map(x => `<option value="${x.ma}">${esc(moTaTKB(x))}</option>`).join("")}</optgroup>`).join(""); s.value = xem.ma; $("bTruoc").disabled = i <= 0; $("bSau").disabled = i >= n - 1; $("chon").classList.toggle("mot", n < 2);
  $("hLi").innerHTML = n < 2 ? "Lịch tốt nhất" : `Lịch ${i + 1}<small> trong ${so(n)}</small>`;
  $("tongket").innerHTML = kq.chac === false ? '<b class="vang">Lịch tốt nhất tìm được tới lúc này.</b>' : kq.tong < 2 ? "Chỉ có một lịch tốt nhất theo ưu tiên của bạn." : `${kq.nhieu ? `Hơn ${so(5000)}` : so(kq.tong)} lịch tốt ngang nhau theo ưu tiên của bạn${kq.tong > n ? `, đây là ${so(n)} lịch dễ đăng ký` : ""}. ${i ? '<button class="doi" id="bDe">Về lịch dễ đăng ký nhất</button>' : "Lịch 1 dễ đăng ký nhất."}`;
  const B = xem.ds.flatMap(u => u.buoi), tc = [...new Set(xem.ds.map(u => u.hp))].reduce((t, h) => t + (parseFloat(String(DL.mon[h]?.[1] || 0).replace(",", ".")) || 0), 0), dem = f => new Set(B.map(f)).size;
  $("so4").innerHTML = [[dem(b => b.d), "ngày học"], [dem(b => b.d + (b.s < 720 ? "s" : "c")), "buổi"], [new Set(B.filter(b => b.s <= 405).map(b => b.d)).size, "buổi 06:45"], [tc, "tín chỉ"]].map(([a, b]) => `<span><b>${so(a)}</b> ${b}</span>`).join("");
  if ($("bDe")) $("bDe").onclick = () => chuyen(dsTKB[0]);
}
// Waiting for someone to cancel. COLAI: classes of "arrange full classes too" courses that went from full to free between two sets of numbers, kept per term
let COLAI = [];
// The student waits for class u: chosen by its code, or it was full earlier in a course where full classes are arranged too. When it is full again the answer is to keep waiting, not to take the backup
const duocCho = u => cd.cho.includes(maChinh(u)) || (COLAI.includes(maChinh(u)) && choCa(cd, u.hp, u.phan)), choTiep = u => duocCho(u) || (chinh(u).con <= 0 && choCa(cd, u.hp, u.phan));
const vuaCoCho = (cu, moi) => { const cha = new Set(Object.values(moi).filter(c => !dungRieng(c)).map(c => c.kem)); return Object.values(moi).filter(c => !cha.has(c.ma) && cu[c.ma]?.con <= 0 && c.con > 0 && choCa(cd, c.hp, phanCua(c))).map(c => c.ma); };
const nhoCoLai = (cu, moi) => { COLAI = [...new Set([...vuaCoCho(cu, moi), ...COLAI.filter(m => moi[m]?.con > 0 && choCa(cd, moi[m].hp, phanCua(moi[m])))])]; kho.ghi("colai:" + ky, COLAI); };
// Why class m cannot be used now, "" when it can. cho: the class is being waited for, so having no seat is fine
const viSao = (m, cho) => { const c = LOP[m]; if (!c) return "không có trong các môn của bạn"; const l = [c, LOP[c.kem]].filter(Boolean); if (l.some(x => x.huy)) return "đã bị trường hủy"; if (!l.every(x => choMinh(x, cd))) return "bị phần Lọc lớp bỏ ra"; if (l.some(x => cd.hetCho.includes(x.ma))) return "đang có dấu hết chỗ"; if (l.some(x => x.buoi.some(b => cd.ban.some(y => y.d === b.d && b.s < y.e && y.s < b.e)))) return "rơi vào giờ bận"; return !cho && c.con <= 0 ? "đã hết chỗ" : ""; };
// The waited classes that have a seat according to the numbers in `L`
function coCho(L = LOP, colai = COLAI) {
  const dk = [...cd.daDK, ...cd.daTich], xong = new Set(dk.filter(m => L[m]).map(m => compCua(L[m]))), dung = new Set(kq?.pa?.flatMap(u => u.lop.map(l => l.at(-1)))), xemNay = new Set(kq?.ok ? xem.ds.map(maChinh) : []);
  const l = cd.cho.filter(m => L[m]?.con > 0 && !dk.includes(m) && !viSao(m, true)); for (const m of colai) if (L[m]?.con > 0 && !l.includes(m) && !xong.has(compCua(L[m])) && choCa(cd, L[m].hp, phanCua(L[m])) && dung.has(m)) l.push(m);
  return l.sort((a, b) => xemNay.has(b) - xemNay.has(a));
}
// Other classes of the same LT when the student types the code of an LT class
const lopCon = m => { const l = Object.values(LOP).filter(c => c.kem === m && c.ma !== m && !c.huy).map(c => c.ma); return l.length ? l : [m]; };
const cungPhan = (l, k, L = LOP) => l.filter(x => !L[x] || compCua(L[x]) !== k);
// Wait for one of the classes `ds` (all of one part of a course). If the file still shows seats there, the student knows better: count the class as full until new numbers come
const datCho = (c, ds) => { const k = compCua(LOP[ds[0]]); for (const m of ds) { if (c.hetCho.includes(m)) boHet(c, m); if (!c.cho.includes(m)) c.cho.push(m); } if (ds.length === 1 && LOP[ds[0]].con > 0) c.vanHet[ds[0]] = dauSo(LOP[ds[0]]); c.ghim = cungPhan(c.ghim, k); delete c.khung[k]; };
const vanHetLop = m => doi(c => { c.vanHet[m] = dauSo(LOP[m]); }, `Lớp ${m} vẫn hết chỗ, trang chờ số mới.`), thoiChoMa = m => doi(c => { c.cho = c.cho.filter(x => x !== m); }, `Thôi chờ lớp ${m}.`);
function veLuuY() {
  const l = [], them = (t, ...nut) => l.push({ t, nut }), tenLop = m => `<b>${esc(m)}</b>${LOP[m] ? ` (${esc(tenComp(compCua(LOP[m])))})` : ""}`, cc = coCho();       // nut: [chữ trên nút, việc làm]
  for (const m of cc.slice(0, 4)) { const c = LOP[m]; l.push({ moi: true, t: `Lớp bạn chờ đang có chỗ: <b>${esc(m)}</b> ${esc(tenComp(compCua(c)))}, ${esc(khiMa(m))}, còn ${so(c.con)}. Số lúc ${khi(c.luc)}.`, chep: m, nut: [["Đã đăng ký", () => dangKyLop(m)], ["Vẫn hết chỗ", () => vanHetLop(m)]] }); }
  if (cc.length > 4) l.push({ moi: true, t: `Còn ${cc.length - 4} lớp bạn chờ cũng đang có chỗ: ${cc.slice(4, 12).map(nutMa).join(", ")}${cc.length > 12 ? "…" : ""}`, nut: [] });
  if (kq?.ok && kq.chac === false) them("Các môn này có quá nhiều lớp nên trang dừng tính sau vài giây. Đây là TKB tốt nhất tìm được, có thể vẫn còn TKB tốt hơn. Chọn thầy cô hoặc thêm giờ bận để thu hẹp lại.");
  for (const b of kq?.bao || []) if (b.loai === "ghim") { const v = viSao(b.ma); them(`Lớp ghim ${tenLop(b.ma)} ${v || "không hợp với cài đặt"}, nên tạm bỏ qua.`, ...(v === "đã hết chỗ" ? [["Chờ chỗ", () => doi(c => datCho(c, lopCon(b.ma)), `Chờ chỗ lớp ${b.ma}.`)]] : []), ["Bỏ ghim", () => doi(c => { c.ghim = c.ghim.filter(m => m !== b.ma); }, `Bỏ ghim lớp ${b.ma}.`)]); }
    else if (b.loai === "khung") them(`Giờ đã chọn cho <b>${esc(tenComp(b.comp))}</b> không còn lớp nào, nên tạm bỏ qua.`, ["Bỏ ghim", () => doi(c => { delete c.khung[b.comp]; }, `Bỏ ghim giờ của ${tenComp(b.comp)}.`)]);
    else if (b.loai === "dk") them(`Không tìm thấy lớp <b>${esc(b.ma)}</b> bạn đánh dấu đã đăng ký trong file.`, ["Bỏ dấu", () => doi(c => { c.daDK = c.daDK.filter(m => m !== b.ma); c.daTich = c.daTich.filter(m => m !== b.ma); }, `Bỏ dấu của lớp ${b.ma}.`)]);
  // the solver stays silent about a waited class when another class of that part is registered, so ask for the reason here too
  for (const m of cd.cho) { const v = viSao(m, true) || ((kq?.bao || []).some(b => b.loai === "cho" && b.ma === m) ? "không hợp với cài đặt" : ""); if (v) them(`Lớp đang chờ ${tenLop(m)} ${v}, nên tạm bỏ qua.`, ["Thôi chờ", () => thoiChoMa(m)]); }
  const la = cd.mon.filter(m => !DL.mon[m.ma]); if (la.length) them(`File kỳ này không có môn <b>${la.map(m => esc(m.ma)).join(", ")}</b>.`, ["Bỏ các môn đó", () => doi(c => { c.mon = c.mon.filter(m => DL.mon[m.ma]); }, "Bỏ môn không có trong file.")]);
  if (!DL.coGV && cd.mon.length) them("File của trường không ghi tên thầy cô. Thêm link hoặc file FRC của kỳ này để chọn thầy cô.", ["Thêm FRC", moNap]);
  if (kq && !kq.ok && !RONG.matches && document.body.dataset.buoc !== "lich") l.push({ do: true, t: "Chưa xếp được lịch nào.", nut: [["Xem lý do", () => datTab("lich")]] });
  const h = $("luuy"); h.hidden = !l.length; h.innerHTML = l.map((x, i) => `<p class="${x.moi ? "cocho" : x.do ? "baodo" : "baovang"}"><span>${x.t}</span><span class="nut">${x.chep ? `<button data-chep="${esc(x.chep)}">Chép mã</button>` : ""}${x.nut.map(([n], j) => `<button data-i="${i}.${j}">${n}</button>`).join("")}</span></p>`).join(""); h.onclick = e => { const b = e.target.closest("[data-i]"); if (!b) return; const [i, j] = b.dataset.i.split("."); l[i].nut[j][1](); };
}
const nutMa = m => `<button class="ma" data-chep="${esc(m)}" title="Chép ${esc(m)}">${esc(m)}</button>`;
// Thứ tự đăng ký: gom theo môn, môn có lớp sợ hết nhất lên trên. Trong một môn, lớp TN đứng trước vì trang của trường bắt tích TN trước.
const tocDoCua = u => tocDo(NHIP[maChinh(u)]);
function nhomDK(ds) {
  const nen = tocDoNen(Object.values(LOP).map(c => tocDo(NHIP[c.ma]))), diem = u => doGap(chinh(u).con, tocDoCua(u), nen), N = new Map(); for (const u of ds) N.has(u.hp) ? N.get(u.hp).push(u) : N.set(u.hp, [u]);
  return [...N].map(([hp, l]) => ({ hp, ds: l.sort((a, b) => (a.phan === "chinh") - (b.phan === "chinh") || diem(a) - diem(b)), diem: Math.min(...l.map(diem)), cho: Math.min(...l.map(u => u.cho)) })).sort((a, b) => a.diem - b.diem || a.cho - b.cho || (a.hp < b.hp ? -1 : 1));
}
const thuTuDK = ds => nhomDK(ds.filter(u => !u.xong)).flatMap(g => g.ds);
const cungBan = u => cd.banBe.filter(b => u.lop[0].slice(-1).some(m => b.ma.includes(m))).map(b => b.ten);
const nganGon = u => { const c = chinh(u); return `${c.loai}, ${khiMa(maChinh(u))}`; };
// The notices of a class that is not registered yet, right under its code: nothing can replace it, and what the school says about it
const baoLop = u => u.xong ? chinh(u).huy ? '<span class="baodo">Trường ghi: Hủy lớp</span>' : "" : `<span data-dp="${esc(u.comp)}" data-gon="0">${chuDuPhong(u.comp, 0)}</span>${ghiTruong(u) ? `<span class="baovang">${esc(ghiTruong(u))}</span>` : ""}`;
// Everything about one class: its lines in the list of step 3, and the card that opens from the timetable
function thanLop(u) {
  const c = chinh(u), m = u.lop[0], k = maChinh(u), cb = thieuTuan(u) || (u.xong && !c.huy ? ghiTruong(u) : ""), dk = chuDuKien(c.con, tocDoCua(u)), tich = daTich(u), xong = xongThat(u), cho = dangCho(u), cungCho = cd.cho.filter(x => x !== k && LOP[x] && compCua(LOP[x]) === u.comp), nut = (v, chu, chinh) => `<button data-viec="${v}"${chinh ? ' class="chinh"' : ""}>${chu}</button>`;
  return `<p>${esc(chiTiet(u))}</p>${m.length > 1 ? `<p>Đi kèm lớp LT ${nutMa(m[0])}</p>` : ""}${xong ? "" : `<p>${cd.vanHet[k] ? `File ghi còn ${so(c.max - c.dk)} chỗ nhưng bạn báo vẫn hết` : `Đã có ${so(c.dk)} trên ${so(c.max)} chỗ`}${cho ? `, số lúc ${khi(c.luc)}` : ""}</p>`}${cho && cungCho.length ? `<p>Cũng chờ ${cungCho.map(nutMa).join(", ")}</p>` : ""}${dk && !u.xong && !cho ? `<p${c.con / tocDoCua(u) <= 24 ? ' class="gan"' : ""}>Ước tính đầy sau ${dk} nếu nhanh như lúc cao nhất đã thấy</p>` : ""}${cb ? `<p><b>${esc(cb)}</b></p>` : ""}${u.xong ? "" : `<div class="dp" data-dp="${esc(u.comp)}">${chuDuPhong(u.comp, 3)}</div>`}
    <div class="nut">${xong ? nut("boxong", "Bỏ dấu đã đăng ký") : nut("xong", "Đã đăng ký", 1) + (tich ? nut("botich", "Bỏ tích") : cho ? nut("thoi", "Thôi chờ") + nut("doi", "Đổi lớp khác") : duocCho(u) ? nut("van", "Vẫn hết chỗ") + nut("thoi", "Thôi chờ") : nut("het", "Hết chỗ") + nut("doi", "Đổi lớp khác"))}</div>`;
}
const chuCho = u => daTich(u) ? "đã tích" : dangCho(u) ? "chờ chỗ" : `còn ${so(chinh(u).con)}`, mucCho = u => dangCho(u) ? " cho" : chinh(u).con <= 5 ? " gap" : chinh(u).con <= 20 ? " it" : "";
function dongLop(u) {
  const ban = cungBan(u);
  return `<details class="lop${mucCho(u)}${vuaDoi.has(u.comp) ? " moi" : ""}${daTich(u) ? " tich" : ""}" data-comp="${esc(u.comp)}"${moThe.has(u.comp) ? " open" : ""}><summary>${nutMa(maChinh(u))}<span>${esc(nganGon(u))}${ban.length ? `, chung với ${esc(ban.join(", "))}` : ""}</span><b>${chuCho(u)}</b><em>${baoLop(u)}</em></summary>${thanLop(u)}</details>`;
}
// The card next to a class in the timetable
function moTheLop(o) {
  const u = xem.ds.find(x => x.comp === o.dataset.o), p = $("theLop"); if (!u || !p.showPopover) return; p.style.setProperty("--h", mauCua(u.hp));
  p.innerHTML = `<div data-comp="${esc(u.comp)}"><div class="ten"><h3>${esc(tenMon(u.hp))}</h3><button data-dong aria-label="Đóng">✕</button></div><p class="lop${u.xong ? "" : mucCho(u)}">${nutMa(maChinh(u))}<span>${esc(chinh(u).loai)}, ${esc(u.hp)}</span><b>${xongThat(u) ? "đã đăng ký" : chuCho(u)}</b></p><div class="bao">${baoLop(u)}</div>${thanLop(u)}</div>`;
  if (!p.matches(":popover-open")) p.showPopover(); const r = o.getBoundingClientRect(), w = p.offsetWidth, h = p.offsetHeight, x = r.right + 10 + w < innerWidth - 8 ? r.right + 10 : r.left - w - 10;
  p.style.left = Math.max(8, Math.min(innerWidth - w - 8, x)) + "px"; p.style.top = Math.max(8, Math.min(innerHeight - h - 8, r.top)) + "px";
}
const dongNoi = () => { for (const i of ["theLop", "menu"]) try { $(i).hidePopover(); } catch {} };
// A waited class whose part already has a registered class: the timetable keeps the registered one, this row keeps watching the other
function dongGiu(m) {
  const c = LOP[m], k = compCua(c), giu = [...cd.daDK, ...cd.daTich].filter(x => LOP[x] && compCua(LOP[x]) === k).at(-1), nut = (v, chu) => `<button data-lam="${v}" data-ma="${esc(m)}"${v === "xong" ? ' class="chinh"' : ""}>${chu}</button>`;
  return `<li style="--h:${mauCua(c.hp)}"><h3>${esc(tenComp(k))}</h3><div class="lop${c.con > 0 ? " gap" : " cho"}"><div class="dong">${nutMa(m)}<span>${esc(c.loai)}, ${esc(khiMa(m))}</span><b>${c.con > 0 ? `còn ${so(c.con)}` : "chờ chỗ"}</b></div><p>Đang giữ lớp ${nutMa(giu)} ${esc(khiMa(giu))}</p><div class="nut">${nut("xong", "Đã đăng ký")}${c.con > 0 ? nut("van", "Vẫn hết chỗ") : ""}${nut("thoi", "Thôi chờ")}</div></div></li>`;
}
function veDS() {
  const xong = xem.ds.filter(xongThat), con = xem.ds.filter(u => !xongThat(u)), nhom = nhomDK(con.filter(u => !dangCho(u))), cho = nhomDK(con.filter(dangCho)), coDK = new Set(xem.ds.filter(u => u.xong).map(u => u.comp)), giu = cd.cho.filter(m => LOP[m] && coDK.has(compCua(LOP[m])) && !cdTinh().daDK.includes(m) && !viSao(m, true)), n = xem.ds.length, k = nhom.flatMap(g => g.ds).length;
  const the = l => l.map(g => `<li style="--h:${mauCua(g.hp)}"><h3>${esc(tenMon(g.hp))}</h3>${g.ds.map(dongLop).join("")}</li>`).join("");
  $("hDK").textContent = nhom.length ? `Đăng ký ${k} lớp` : cho.length ? "Chỉ còn lớp đang chờ" : "Đã đăng ký xong"; $("tDK").textContent = nhom.length ? "Theo thứ tự này, lớp dễ hết nằm trên cùng." : cho.length ? "" : `Đủ ${n} lớp rồi.`; $("bChep").hidden = !nhom.length; $("bNhanh").hidden = !con.length; $("ds").innerHTML = the(nhom);
  $("dsCho").innerHTML = cho.length + giu.length ? `<h3 class="dauds">Đang chờ chỗ</h3><small>File TKB cập nhật theo đợt nên có thể báo muộn. Trong lúc chờ vẫn nên nhìn số trên trang đăng ký của trường.</small><ol>${the(cho)}${giu.map(dongGiu).join("")}</ol>` : "";
  $("daXong").innerHTML = xong.length ? `<h3 class="dauds">Đã đăng ký ${xong.length}/${n}</h3><ol>${xong.map(u => `<li class="xong" data-comp="${esc(u.comp)}" style="--h:${mauCua(u.hp)}"><div><h3>${esc(tenComp(u.comp))}</h3><p>${u.lop[0].slice().reverse().map(nutMa).join(" ")} ${esc(khiNao(u))}</p>${baoLop(u)}</div><button data-viec="boxong">Bỏ dấu</button></li>`).join("")}</ol>${con.length ? "" : '<div class="hangnut"><button data-xuat>Đưa lịch sang Google Calendar</button></div>'}` : "";
}
$("dangky").addEventListener("toggle", e => { const k = e.target.dataset?.comp; if (k) e.target.open ? moThe.add(k) : moThe.delete(k); }, true);
let P = .8; const DAU = 405, RONG = matchMedia("(min-width:1000px)");
// Một ô trên lịch. Tính trước ô chứa được mấy dòng để chữ không bị cắt ngang.
const butDo = document.createElement("canvas").getContext("2d");
// Splits a list into lines that fit `w` pixels, so a room, a code or a week number is never cut in half
function ngatDong(ds, noi, w, dam, co = 13) {
  butDo.font = `${dam ? `600 ${co + 1}px` : `${co}px`} "Be Vietnam Pro", sans-serif`;
  const dong = [], duoi = noi.trimEnd(); ds.forEach((x, i) => { const c = dong.at(-1); if (c !== undefined && butDo.measureText(c + noi + x + (i < ds.length - 1 ? duoi : "")).width <= w) dong[dong.length - 1] = c + noi + x; else dong.push(x); });      // the comma at the end of a line takes room too
  return dong.map((x, i) => i < dong.length - 1 ? x + duoi : x);
}
function veO(b, y, rong) {
  const t = [...b.tuan].join("; "), phan = b.u.phan === "chinh" ? "" : b.u.phan, ten = tenMon(b.u.hp) + (phan ? ` (${phan})` : ""), cao = (b.e - b.s) * P - 4, hep = rong < 104, tenO = (b.u.xong ? "✓ " : "") + (hep ? tenNgan(b.u.hp).replace(/^([A-Z]+)(?=\d)/, "$1\u200b") + (phan ? " " + phan : "") : ten), gv = LOP[b.ma[0].split(" ").at(-1)]?.gv || "", dong = Math.max(1, Math.floor((cao - 12) / (hep ? 16 : 18))), w = rong - (hep ? 17 : 28), co = hep ? 12 : 13, doiCho = dangCho(b.u), gioO = `${gio(b.s)}–${gio(b.e)}`, vua = x => { butDo.font = `${co}px "Be Vietnam Pro", sans-serif`; return butDo.measureText(x).width <= w; };
  const doc = rong < 44, dTen = Math.min(ngatDong(tenO.split(" "), " ", w, true, co).reduce((n, x) => n + Math.max(1, Math.ceil(butDo.measureText(x).width / w)), 0), hep ? 2 : 3, Math.max(1, dong - 1)), con = dong - dTen, them = [...(doiCho ? ["chờ chỗ"] : []), ...ngatDong([vua(gioO) ? gioO : gio(b.s), vua(b.phong) ? b.phong : ""].filter(Boolean), ", ", w, false, co).map(x => x.replace(/,$/, ""))], phu = them.slice(0, con);
  for (const k of [hep || !gv ? [] : ngatDong(gv.split(" "), " ", w), t === TT || !vua("tuần " + t.split(",")[0] + ",") ? [] : ngatDong(("tuần " + t).split(","), ", ", w, false, co)]) { const cho = con - phu.length; if (cho > 0 && k.length) phu.push(...(k.length <= cho ? k : [...k.slice(0, cho - 1), k.slice(cho - 1).join(" ")])); }      // what does not fit ends with an ellipsis, the card has it all
  return `<button class="o${doc ? " doc" : hep ? " hep2" : ""}${b.u.xong ? " xong2" : doiCho ? " cho2" : ""}${vuaDoi.has(b.u.comp) ? " doi2" : ""}" data-o="${esc(b.u.comp)}" title="${esc(`${ten}${doiCho ? " (đang chờ chỗ)" : ""}, ${gioO}, ${b.phong}, tuần ${t}, mã ${b.ma.join(", ")}${gv ? `, GV ${gv}` : ""}`)}" style="--h:${mauCua(b.u.hp)};top:${y(b.s) + 2}px;height:${cao}px;left:calc(${b.k / b.n * 100}% + 3px);width:calc(${100 / b.n}% - 6px)">${doc ? `<b>${esc(tenO)}</b> ${gio(b.s)}` : `<b style="-webkit-line-clamp:${dTen}">${esc(tenO)}</b>${phu.map(x => `<span>${esc(x)}</span>`).join("")}`}</button>`;
}
function veLich() {
  const bl = []; for (const u of xem.ds) u.lop[0].forEach((m, i) => LOP[m].buoi.forEach(b => { const n = (u.lop[0].length > 1 ? (i ? LOP[m].loai + " " : "LT ") : "") + m, x = bl.find(q => q.u === u && q.d === b.d && q.s === b.s && q.e === b.e); if (x) { if (!x.ma.includes(n)) x.ma.push(n); x.tuan.add(b.tuan); } else bl.push({ u, d: b.d, s: b.s, e: b.e, ma: [n], phong: b.phong, tuan: new Set([b.tuan]) }); }));
  const ngay = MOI_THU.filter(d => d < 7 || toBan || bl.some(b => b.d === d)), cuoi = Math.max(toBan ? 1320 : 1050, ...bl.map(b => b.e)), moc = [405, 505, 615, 750, 850, 960, 1050, 1140, 1230, 1320].filter(t => t <= cuoi), g = $("luoi"); if (RONG.matches) P = Math.max(.72, Math.min(1.3, ($("lich").clientHeight - (g.getBoundingClientRect().top - $("lich").getBoundingClientRect().top + $("lich").scrollTop) - 58) / (cuoi - DAU))); else P = .8; const y = t => (t - DAU) * P, vach = moc.map(t => `linear-gradient(var(--ke),var(--ke)) 0 ${y(t)}px/100% 1px no-repeat`).join(","); const rongCot = ((g.clientWidth || 900) - 52) / ngay.length; g.style.setProperty("--n", ngay.length); g.style.setProperty("--cao", y(cuoi) + 1); g.classList.toggle("to", toBan); $("bTo").setAttribute("aria-pressed", toBan);
  g.innerHTML = `<div class="th"></div>${ngay.map(d => `<div class="th">${rongCot > 90 ? d === 8 ? "Chủ nhật" : "Thứ " + d : thu(d)}${bl.some(b => b.d === d) ? "" : "<small>nghỉ</small>"}</div>`).join("")}<div class="truc">${moc.map(t => `<span style="top:${y(t)}px">${gio(t)}</span>`).join("")}</div>` + ngay.map(d => {
    const l = bl.filter(b => b.d === d).sort((a, b) => a.s - b.s || b.e - a.e); let cum = [], het = -1; const xepCum = () => { const n = Math.max(1, ...cum.map(b => b.k + 1)); cum.forEach(b => b.n = n); cum = []; }; for (const b of l) { if (b.s >= het) { xepCum(); het = -1; } b.k = 0; while (cum.some(x => x.k === b.k && x.e > b.s)) b.k++; cum.push(b); het = Math.max(het, b.e); } xepCum();
    return `<div class="cot" data-d="${d}" style="background:${vach}">${cd.ban.map((b, i) => b.d === d && b.s < cuoi && b.e > DAU ? `<div class="ban" data-ban="${i}" style="top:${y(Math.max(DAU, b.s))}px;height:${(Math.min(cuoi, b.e) - Math.max(DAU, b.s)) * P}px">bận</div>` : "").join("")}${l.map(b => veO(b, y, rongCot / b.n)).join("")}</div>`;
  }).join("");
}

// ---------------------------------------------------------------- không xếp được: nói lý do và cách gỡ
// One sentence, or one [course, reason] pair for each course that has no class left
function lyDo() {
  if (kq.loi) return kq.loi + "."; const t = cd.mon.filter(m => m.thay.length && !m.uu); if (!DL.coGV && t.length) return `File của trường không ghi tên thầy cô, trong khi bạn đang bắt buộc thầy cô ở ${t.length} môn. Thêm link hoặc file FRC của kỳ này, hoặc tạm để ai dạy cũng được.`;
  if (!kq.thieu.length) { const h = kq.hong; return h?.voi?.length ? `${tenComp(h.comp)} trùng giờ với ${h.voi.map(tenComp).join(", ")}, trong khi các môn đó chỉ còn đúng một cách chọn.` : "Các lớp còn lại đều trùng giờ nhau, không ghép được thành một lịch."; }
  const vi = l => [...new Set(l.map(c => viSao(c.ma, cd.cho.includes(c.ma) || choCa(cd, c.hp, phanCua(c)))))].filter(Boolean).join(" hoặc ") || "không hợp với cài đặt";
  return kq.thieu.map(({ comp: k, nhom, can, co }) => {
    if (nhom) return [`Nhóm ${cd.nhom.find(g => g.id === nhom)?.ten}`, `cần ${can} môn nhưng chỉ ${co} môn còn lớp hợp lệ`];
    const hp = k.split(" ")[0], m = monCua(hp), l = Object.values(LOP).filter(c => compCua(c) === k); if (!l.length) return [tenComp(k), "file kỳ này không có lớp nào"];
    if (m?.thay.length && !m.uu && k === hp) { const t = l.filter(c => c.gvs.some(g => m.thay.includes(g))), ten = m.thay.join(", "); return [tenComp(k), t.length ? `lớp của ${ten} (${t.map(c => c.ma).slice(0, 6).join(", ")}) ${vi(t)}` : `kỳ này không có lớp nào của ${ten}`]; }
    if (!l.some(c => choMinh(c, cd))) return [tenComp(k), `cả ${l.length} lớp bị phần Lọc lớp bỏ ra (chương trình ${[...new Set(l.map(c => c.ql))].slice(0, 4).join(", ")})`];
    return [tenComp(k), `cả ${l.length} lớp ${vi(l)}`];
  });
}
function veHong(h) {
  for (const x of [$("hong"), $("nhanh").querySelector(".hong")]) if (x && x !== h) x.innerHTML = "";
  const thieuGV = !DL.coGV && cd.mon.some(m => m.thay.length && !m.uu); const ly = lyDo(); h.innerHTML = `<h2>Chưa xếp được lịch nào</h2>${typeof ly === "string" ? `<p>${esc(ly)}</p>` : `<ul class="lydo">${ly.map(([ten, vi]) => `<li><b>${esc(ten)}</b>: ${esc(vi)}</li>`).join("")}</ul>`}<div class="sua" id="sua">${thieuGV ? '<button class="chinh" data-nap>Thêm FRC</button>' : ""}</div><p id="dangTim">Đang tìm cách gỡ…</p><p>Lớp nào bạn đăng ký được rồi thì nhập vào, trang giữ lại dù lớp đã đầy.</p><button data-nhapdk>Nhập lớp đã đăng ký</button>`;
  const c1 = [];                                                            // [text, change, kind, true when it undoes everything of that kind]
  for (const m of cd.mon) if (m.thay.length && !m.uu) c1.push([`Để ai dạy ${tenMon(m.ma)} cũng được`, c => { c.mon.find(x => x.ma === m.ma).thay = []; }, "thay"]);
  if (c1.length > 1 && !thieuGV) c1.push(["Để ai dạy môn nào cũng được", c => { for (const m of c.mon) if (!m.uu) m.thay = []; }, "thay", true]);
  // full classes: one course at a time, and all the courses that ran out of classes together
  const coDay = m => { const p = phanCoCua(LOP, cd)[m.ma] || []; return Object.values(LOP).some(c => c.hp === m.ma && c.con <= 0 && choMinh(c, cd) && !m.cho.includes(phanCua(c))) ? p : []; }, day = cd.mon.filter(m => coDay(m).length), choHet = (c, l) => { for (const m of l) c.mon.find(x => x.ma === m.ma).cho = coDay(m); };
  for (const m of day) c1.push([`Xếp cả lớp đã hết chỗ của ${tenMon(m.ma)}`, c => choHet(c, [m])]); { const l = day.filter(m => kq.thieu.some(x => x.nhom ? m.nhom === x.nhom : hpCua(x.comp) === m.ma)); if (l.length > 1) c1.push([`Xếp cả lớp đã hết chỗ của ${l.map(m => tenMon(m.ma)).join(", ")}`, c => choHet(c, l)]); }
  for (const m of cd.cho) c1.push([`Thôi chờ lớp ${m}`, c => { c.cho = c.cho.filter(x => x !== m); }]);
  for (const k in cd.khung) c1.push([`Bỏ ghim giờ của ${tenComp(k)}`, c => { delete c.khung[k]; }]); for (const m of cd.ghim) c1.push([`Bỏ ghim lớp ${m}`, c => { c.ghim = c.ghim.filter(x => x !== m); }]);
  if (cd.hetCho.length) c1.push(["Bỏ mọi dấu hết chỗ", c => boHet(c)]); {
    const l = [...MOI_THU.flatMap(d => BUOI.filter(([, s, e]) => phuBan(d, s, e)).map(([ten, s, e]) => [`Bỏ nghỉ ${ten.toLowerCase()} ${thu(d)}`, { d, s, e }])), ...banLe().map(b => [`Bỏ giờ bận ${thu(b.d)} ${gio(b.s)}–${gio(b.e)}`, b])];
    for (const [ten, b] of l) c1.push([ten, c => { c.ban = truBan(c.ban, b.d, b.s, b.e); }, "ban"]); if (l.length > 1) c1.push(["Bỏ hết buổi nghỉ và giờ bận", c => { c.ban = []; }, "ban", true]);
  }
  if (cd.boChuaMo) c1.push(["Tính cả lớp chưa mở đăng ký", c => { c.boChuaMo = false; }]); for (const k of cd.boKhoa) c1.push([`Tính cả lớp dành cho ${k}`, c => { c.boKhoa = c.boKhoa.filter(x => x !== k); }]);
  const ql = [...new Set(Object.values(LOP).map(c => c.ql))].filter(q => q && !cd.ql.includes(q)); if (cd.ql.length) for (const q of ql) c1.push([`Tính cả lớp ${q}`, c => { c.ql.push(q); }]);
  for (const m of cd.daTich) if (LOP[m] && LOP[m].loai !== "LT") c1.push([`Bỏ tích lớp ${m} (${tenComp(compCua(LOP[m]))})`, c => boDK(c, m)]); for (const m of cd.daDK) if (LOP[m] && LOP[m].loai !== "LT") c1.push([`Bỏ dấu đã đăng ký của lớp ${m}`, c => boDK(c, m)]); for (const m of cd.mon) c1.push([`Không học ${tenMon(m.ma)}`, c => boMon(c, m.ma)]);
  if (thieuGV) c1.unshift(["Tạm để ai dạy cũng được", c => { for (const m of c.mon) m.thay = []; }]); const gop = [`Để ai dạy môn nào cũng được, bỏ mọi ghim${cd.cho.length ? ", lớp đang chờ" : ""} và giờ bận`, c => { for (const m of c.mon) m.thay = []; c.khung = {}; c.ghim = []; c.cho = []; c.ban = []; }], ds = [...c1, gop], thuCD = ds.map(([, f]) => { const c = structuredClone(cd); f(c); return cdTinh(c); }), l = luot, duoc = {}; let n = 0;
  thoPhu.goi("thu", { lop: LOP, ds: thuCD }, (i, r) => { const [, , loai, ca] = ds[i]; if (l !== luot || !r.ok || (ca && duoc[loai]) || (ds[i] === gop && n)) return; duoc[loai] = true; const b = document.createElement("button"); b.textContent = ds[i][0]; b.onclick = () => doi(ds[i][1], ds[i][0] + "."); if (!n && !thieuGV) b.className = "chinh"; const s = $("sua"); if (!s) return; if (n++ < 5) return s.append(b); if (!s.querySelector("details")) s.insertAdjacentHTML("beforeend", "<details><summary>Cách khác</summary><div></div></details>"); s.querySelector("details>div").append(b); }).then(() => { if (l === luot && $("dangTim")) $("dangTim").textContent = n ? "" : "Phải gỡ từ hai chỗ trở lên. Bấm Hoàn tác, hoặc sửa lại ở bước Chọn môn và Ưu tiên."; }).catch(() => {});
}
const boDK = (c, m, L = LOP) => { const k = compCua(L[m]); for (const t of ["daDK", "daTich"]) c[t] = cungPhan(c[t], k, L); };
// Marks class m, and the LT class it goes with, as registered. If m was being waited for, the wait for that part is over; if another class was, keep waiting for it
const ghiDK = (c, m, L = LOP) => { const kem = L[m].kem; boDK(c, m, L); c.daDK.push(...(kem && kem !== m && L[kem] ? [kem] : []), m); if (c.cho.includes(m)) c.cho = cungPhan(c.cho, compCua(L[m]), L); if (c.hetCho.includes(m)) boHet(c, m); };
const dangKyLop = m => doi(c => ghiDK(c, m), `Đã đăng ký ${tenComp(compCua(LOP[m]))} (${m}).`);
// Bỏ dấu hết chỗ của lớp m, hoặc của mọi lớp. Môn nào vì dấu đó mà phải nhận người khác dạy thì trả lại thầy cô đã chọn
const boHet = (c, m) => { for (const x of c.mon) if (x.thayCu && (!m || LOP[m]?.hp === x.ma)) { if (!x.thay.length) x.thay = x.thayCu; delete x.thayCu; } c.hetCho = m ? c.hetCho.filter(x => x !== m) : []; };
// Lớp u hết chỗ, hoặc thôi chờ lớp u: làm đúng theo lớp dự phòng đang ghi trên màn hình, kể cả khi phải nhận người khác dạy
const hetChoLop = async u => { const m = maChinh(u); let d = DP.get(u.comp); if (!d) { const l = luot; await thoPhu.goi("duphong", { lop: LOP, cd: cdTinh(), khoa: xem.khoa, sau: 1, ds: [{ comp: u.comp, ma: m }] }, (i, r) => { d = r; }).catch(() => {}); if (l !== luot) return; } const bo = d?.[0]?.boThay, cho = dangCho(u) || duocCho(u); return doi(c => { Object.assign(c, thoiCho(LOP, c, u.comp)); if (chinh(u).con > 0 && !c.hetCho.includes(m)) c.hetCho.push(m); c.ghim = c.ghim.filter(x => x !== m); if (bo) c.mon = boThayCo(c, u.hp)?.mon.map((x, i) => x.ma === u.hp ? { ...x, thayCu: c.mon[i].thay } : x) || c.mon; }, `${cho ? `Thôi chờ lớp ${m}` : `Lớp ${m} hết chỗ`}${bo ? ", nhận người khác dạy" : ""}.`); };
// The school reported class u as full after submitting. A class that was being waited for goes back to waiting, any other one is marked full
const baoHet = (c, u) => { const m = maChinh(u), x = LOP[m]; if (choTiep(u)) { if (x.con > 0) c.vanHet[m] = dauSo(x); return; } Object.assign(c, thoiCho(LOP, c, u.comp)); if (!c.hetCho.includes(m)) c.hetCho.push(m); };
const boMon = (c, h) => { c.mon = c.mon.filter(m => m.ma !== h); for (const k of Object.keys(c.khung)) if (k.split(" ")[0] === h) delete c.khung[k]; for (const t of ["ghim", "daDK", "daTich", "hetCho", "cho"]) c[t] = c[t].filter(m => LOP[m]?.hp !== h); c.nhom = c.nhom.filter(g => c.mon.some(m => m.nhom === g.id)); };

// ---------------------------------------------------------------- cột cài đặt: môn học
const phanDau = hp => phanCoCua(LOP, cd)[hp]?.[0] || "chinh";
function dsThay(hp) {                                                       // thầy cô của môn: chỉ người có lớp dành cho mình, người có lớp LT+BT thì không tính lớp LT
  const p = phanDau(hp), M = new Map(); for (const c of Object.values(LOP)) { if (c.hp !== hp || !choMinh(c, cd) || !c.gvs.length || (p === "chinh" ? c.loai !== "LT+BT" && c.loai !== "LT" : c.loai !== p)) continue; for (const g of c.gvs) { const x = M.get(g) || { a: [], b: [] }; (c.loai === "LT" ? x.b : x.a).push(c); M.set(g, x); } }
  return [...M].map(([g, x]) => { const l = x.a.length ? x.a : x.b; return { g, l, lt: !x.a.length, n: l.reduce((t, c) => t + Math.max(0, c.con), 0) }; }).sort((a, b) => b.n - a.n);
}
function dongMon(m) {
  const T = dsThay(m.ma), them = m.thay.length > 1 || m.uu, moTa = m.uu ? `Ưu tiên ${m.thay.join(", ")}` : m.thay.join(" hoặc "), op = T.map(x => `<option value="${esc(x.g)}">${esc(`${x.g} (${x.lt ? "LT, " : ""}${x.l.length} lớp, ${x.n ? `còn ${so(x.n)} chỗ` : "hết chỗ"})`)}</option>`), la = !them && m.thay[0] && !T.some(x => x.g === m.thay[0]) ? `<option value="${esc(m.thay[0])}">${esc(m.thay[0])} (không có lớp)</option>` : "";
  return `<li class="mon" style="--h:${HUE[m.mau]}"><div><b>${esc(tenMon(m.ma))}</b> <small>${esc(m.ma)}</small><select id="gv-${esc(m.ma)}" data-gv="${esc(m.ma)}"${m.thay.length ? ' class="co"' : ""} aria-label="Thầy cô môn ${esc(tenMon(m.ma))}">${them ? `<option value="*" selected>${esc(moTa)}</option>` : ""}<option value="">Ai dạy cũng được</option>${la}${op.join("")}${T.length > 1 ? '<option value="+">Chọn nhiều người…</option>' : ""}</select></div><button class="nho" data-sua="${esc(m.ma)}" aria-label="Sửa môn ${esc(tenMon(m.ma))}">⋯</button></li>`;
}
function veMon() {
  const chinhThuc = cd.mon.filter(m => !m.nhom); $("tMon").textContent = cd.mon.length ? `${cd.mon.length} môn. Chọn thầy cô ngay dưới tên môn, bấm ⋯ để chỉnh thêm.` : "Thêm từng môn, hoặc dán cả danh sách mã.";
  dat($("dsMon"), `<ul>${chinhThuc.map(dongMon).join("")}</ul>` + cd.nhom.map(g => { const l = cd.mon.filter(m => m.nhom === g.id); return `<div class="nhom"><div class="ten"><p>${esc(g.ten)} <small>học ${Math.min(g.chon, l.length)} trong ${l.length} môn</small></p><button class="nho" data-nhom="${esc(g.id)}" aria-label="Sửa nhóm ${esc(g.ten)}">⋯</button></div><ul>${l.map(dongMon).join("")}</ul></div>`; }).join(""));
  for (const m of cd.mon) $("gv-" + m.ma).value = m.thay.length < 2 && !m.uu ? m.thay[0] || "" : "*"; $("bNhom").hidden = cd.mon.length < 2; { const n = dsBo().length; $("bBo").hidden = !cd.mon.length && !n; $("bBo").textContent = n ? "Bộ môn đã lưu" : "Lưu bộ môn này"; }
}
$("dsMon").addEventListener("change", e => { const h = e.target.dataset.gv, v = e.target.value; if (!h) return; if (v === "+" || v === "*") { veMon(); return moSuaMon(h); } doi(c => { const m = c.mon.find(x => x.ma === h); m.thay = v ? [v] : []; m.uu = 0; delete m.thayCu; delete c.khung[h]; c.ghim = c.ghim.filter(x => !LOP[x] || compCua(LOP[x]) !== h); }, v ? `${tenMon(h)}: chọn ${v}.` : `${tenMon(h)}: ai dạy cũng được.`); });
$("dsMon").addEventListener("click", e => { const b = e.target.closest("button"); if (!b) return; if (b.dataset.sua) moSuaMon(b.dataset.sua); if (b.dataset.nhom) moSuaNhom(b.dataset.nhom); });
const moHop = (ten, phu, noi) => { $("hSua").textContent = ten; $("tSua").textContent = phu; const n = $("nSua"), m = n.cloneNode(false); n.replaceWith(m); m.innerHTML = noi; if (!$("dSua").open) $("dSua").showModal(); $("dSua").scrollTop = 0; return m; };
function moSuaMon(h) {
  const m = monCua(h), T = dsThay(h), ph = phanCoCua(LOP, cd)[h] || [], TEN_PHAN = { chinh: "Lớp chính (LT+BT hoặc LT kèm BT)", TN: "Thí nghiệm (TN)", TH: "Thực hành (TH)", "ĐA": "Đồ án (ĐA)", TT: "Thực tập (TT)" };
  const n = moHop(`${h} ${tenMon(h)}`, DL.mon[h]?.[1] ? `Khối lượng ${DL.mon[h][1]}` : "", `${T.length ? `<h3>Thầy cô</h3><div class="bat"><label><input type="radio" name="uu" value="0"${m.uu ? "" : " checked"}>Bắt buộc đúng người đã chọn</label><label><input type="radio" name="uu" value="1"${m.uu ? " checked" : ""}>Chỉ ưu tiên, kẹt thì người khác cũng được</label></div>${T.map(x => `<label class="gv"><input type="checkbox" name="gv" value="${esc(x.g)}"${m.thay.includes(x.g) ? " checked" : ""}><b>${esc(x.g)}</b><span>${x.n ? `còn ${so(x.n)} chỗ` : "hết chỗ"}</span><small>${esc(x.l.slice(0, 8).map(c => `${c.ma} ${c.lt || c.loai === "LT" ? "LT " : ""}${[...new Set(c.buoi.map(b => `${thu(b.d)} ${gio(b.s)}–${gio(b.e)}`))].join(" và ") || "chưa có lịch"}`).join("; "))}${x.l.length > 8 ? ` và ${x.l.length - 8} lớp nữa` : ""}</small></label>`).join("")}` : `<p>${DL.coGV ? "Môn này chưa ghi tên thầy cô." : "File của trường không ghi tên thầy cô. Thả thêm file FRC để chọn."}</p>`}
  ${ph.length > 1 ? `<h3>Phải học</h3><div class="bat">${ph.map(p => `<label><input type="checkbox" name="phan" value="${esc(p)}"${m.bo.includes(p) ? "" : " checked"}>${esc(TEN_PHAN[p] || p)}</label>`).join("")}</div>` : ""}
  <h3>Lớp đã hết chỗ</h3><label class="tick"><input type="checkbox" name="cho"${m.cho.length ? " checked" : ""}>Xếp cả lớp đã hết chỗ</label><small>Dùng khi bạn đang chờ có người hủy. Trang ghi rõ lớp nào đang chờ chỗ và báo khi có chỗ lại.</small>
  ${cd.nhom.length ? `<h3>Nhóm</h3><select name="nhom" aria-label="Nhóm"><option value="">Bắt buộc học</option>${cd.nhom.map(g => `<option value="${esc(g.id)}"${m.nhom === g.id ? " selected" : ""}>${esc(g.ten)}</option>`).join("")}</select>` : ""}
  <div class="cuoi"><button class="chinh" data-xong>Xong</button><button class="xoa" data-bo>Bỏ môn này</button></div>`);
  n.onclick = e => { if (e.target.closest("[data-bo]")) { $("dSua").close(); return doi(c => boMon(c, h), `Bỏ môn ${tenMon(h)}.`); } if (!e.target.closest("[data-xong]")) return; const gv = [...n.querySelectorAll("[name=gv]:checked")].map(x => x.value), uu = n.querySelector("[name=uu]:checked")?.value === "1" && gv.length ? 1 : 0, bo = [...n.querySelectorAll("[name=phan]:not(:checked)")].map(x => x.value), nh = n.querySelector("[name=nhom]")?.value ?? m.nhom ?? "", cho = !n.querySelector("[name=cho]").checked ? [] : m.cho.length ? m.cho : ph.length ? ph : ["chinh"]; $("dSua").close(); const giuBo = T.length ? gv : m.thay;
    if (JSON.stringify([giuBo.slice().sort(), uu, bo, nh || null, cho]) === JSON.stringify([m.thay.slice().sort(), m.uu, m.bo, m.nhom, m.cho])) return;
    doi(c => { const x = c.mon.find(y => y.ma === h); if (x.thay.join() !== giuBo.join()) { delete c.khung[h]; c.ghim = c.ghim.filter(y => !LOP[y] || compCua(LOP[y]) !== h); } x.thay = giuBo; delete x.thayCu; x.uu = T.length ? uu : m.uu; x.bo = bo.length < ph.length ? bo : []; x.cho = cho.slice(); x.nhom = nh || null; c.nhom = c.nhom.filter(g => c.mon.some(y => y.nhom === g.id)); if (x.uu && !c.tieuChi.some(t => t.loai === "thay")) c.tieuChi.unshift({ id: idMoi(c), loai: "thay", bat: true }); }, `Sửa môn ${tenMon(h)}.`); };
}
const idMoi = c => { let i = 1; while (c.tieuChi.some(t => t.id === "t" + i)) i++; return "t" + i; };
function moSuaNhom(id) {
  const g = cd.nhom.find(x => x.id === id), trong = m => g ? m.nhom === id : false, n = moHop(g ? "Sửa nhóm tự chọn" : "Tạo nhóm tự chọn", "Trang tự chọn môn nào trong nhóm để TKB tốt nhất.", `<label class="nhan" for="nTen" style="margin-top:0">Tên nhóm</label><input id="nTen" maxlength="40" autocomplete="off" placeholder="Ví dụ: Thể chất" value="${esc(g?.ten || "")}">
  <h3>Các môn trong nhóm</h3>${cd.mon.filter(m => !m.nhom || trong(m)).map(m => `<label class="tick"><input type="checkbox" name="m" value="${esc(m.ma)}"${trong(m) ? " checked" : ""}>${esc(m.ma)} ${esc(tenMon(m.ma))}</label>`).join("")}
  <label class="nhan" for="nChon">Học mấy môn trong nhóm</label><select id="nChon"></select><p class="loi" role="alert"></p><div class="cuoi"><button class="chinh" data-xong>${g ? "Lưu nhóm" : "Tạo nhóm"}</button>${g ? '<button class="xoa" data-bo>Bỏ nhóm, học hết các môn</button>' : ""}</div>`), dem = () => n.querySelectorAll("[name=m]:checked").length;
  const veSo = v => { const k = Math.max(1, dem()); $("nChon").innerHTML = Array.from({ length: k }, (_, i) => `<option>${i + 1}</option>`).join(""); $("nChon").value = Math.min(v || 1, k); }; veSo(g?.chon); n.onchange = e => { if (e.target.name === "m") veSo(+$("nChon").value); };
  n.onclick = e => { if (e.target.closest("[data-bo]")) { $("dSua").close(); return doi(c => { for (const m of c.mon) if (m.nhom === id) m.nhom = null; c.nhom = c.nhom.filter(x => x.id !== id); }, `Bỏ nhóm ${g.ten}, học hết các môn trong nhóm.`); } if (!e.target.closest("[data-xong]")) return; const ds = [...n.querySelectorAll("[name=m]:checked")].map(x => x.value); if (ds.length < 2) { n.querySelector(".loi").textContent = "Chọn ít nhất 2 môn cho nhóm."; return; } const ten = $("nTen").value.trim() || "Tự chọn", chon = +$("nChon").value; $("dSua").close();
    doi(c => { let k = id; if (!g) { let i = 1; while (c.nhom.some(x => x.id === "n" + i)) i++; k = "n" + i; c.nhom.push({ id: k, ten, chon }); } else Object.assign(c.nhom.find(x => x.id === id), { ten, chon }); for (const m of c.mon) m.nhom = ds.includes(m.ma) ? k : m.nhom === k ? null : m.nhom; }, `Nhóm ${ten}: học ${chon} trong ${ds.length} môn.`); };
}
$("bNhom").onclick = () => moSuaNhom(null);

// ---- ô tìm môn
let goi = [], iGoi = 0; const LA_MA = { i: 1, ii: 2, iii: 3, iv: 4, v: 5, vi: 6 }, chiMuc = () => DL.chiMuc ??= Object.entries(DL.mon).map(([ma, [ten]]) => { const w = boDau(ten).split(/[^a-z0-9]+/).filter(Boolean), s = w.map((x, i) => (i && LA_MA[x]) || x); return { ma, ten, k: boDau(ma), t: w.join(" ") + " " + s.join(" "), dau: w.join(" "), vt: s.map(x => /^\d/.test(x) ? x : String(x)[0]).join("") }; });
function timMon(q) { const t = boDau(q).trim().replace(/\s+/g, " "), w = t.split(" ").filter(Boolean); if (!t) return []; const co = new Set(cd.mon.map(m => m.ma)), sl = {}; for (const c of DL.lop) if (c[3] !== "LT" && (!cd.ql.length || cd.ql.includes(c[8] || "Không ghi"))) sl[c[2]] = (sl[c[2]] || 0) + 1; const vt = x => t.length > 1 && !t.includes(" ") && (x.vt === t || (t.length > 2 && x.vt.includes(t))); return chiMuc().filter(x => w.every(z => x.k.includes(z) || x.t.includes(z)) || vt(x)).map(x => ({ ...x, co: co.has(x.ma), sl: sl[x.ma] || 0, d: x.k === t ? 0 : x.vt === t ? 1 : x.k.startsWith(t) ? 2 : x.dau.startsWith(t) ? 3 : (" " + x.t).includes(" " + t) ? 4 : 5 })).sort((a, b) => (a.sl ? 0 : 1) - (b.sl ? 0 : 1) || a.d - b.d || b.sl - a.sl || (a.ma < b.ma ? -1 : 1)).slice(0, 30); }
const nhieuMa = q => { const w = q.toUpperCase().split(/[\s,;|]+/).filter(Boolean); return w.length > 1 && w.every(x => /^[A-Z]{1,6}\d{3,5}[A-Z]{0,3}$/.test(x)) ? w : null; };
function veGoi() {
  const q = $("oTim").value, ul = $("goi"), nh = nhieuMa(q); goi = nh ? [] : timMon(q); iGoi = 0; const mo = !!q.trim(); ul.hidden = !mo; $("oTim").setAttribute("aria-expanded", mo); if (!mo) return;
  if (nh) { const c = nh.filter(x => DL.mon[x]), k = nh.filter(x => !DL.mon[x]); ul.innerHTML = `<li class="khong">${c.length ? `Bấm Enter để thêm ${c.length} môn.` : ""}${k.length ? ` Không có trong file: ${esc(k.join(", "))}.` : ""}</li>`; return; }
  ul.innerHTML = goi.map((x, i) => `<li role="option" id="goi-${i}" data-i="${i}" aria-selected="${i === 0}"><b>${esc(x.ma)}</b><span>${esc(x.ten)}</span><small>${x.co ? "đã thêm" : x.sl ? `${so(x.sl)} lớp` : "CT khác"}</small></li>`).join("") || `<li class="khong">Không có môn nào như vậy trong file kỳ ${esc(ky)}.</li>`; $("oTim").setAttribute("aria-activedescendant", goi.length ? "goi-0" : "");
}
const themVao = (c, ma) => { let k = 0; const dung = c.mon.map(z => z.mau); while (dung.filter(z => z === k).length > Math.floor(c.mon.length / HUE.length)) k = (k + 1) % HUE.length; c.mon.push({ ma, nhom: null, thay: [], uu: 0, bo: [], cho: [], mau: k }); };
function themMon(ds) { const m = ds.filter(x => DL.mon[x] && !monCua(x)); $("oTim").value = ""; veGoi(); if (!m.length) return tin(ds.length ? "Môn này đã có trong danh sách." : ""); doi(c => { for (const x of m) themVao(c, x); }, m.length > 2 ? `Thêm ${m.length} môn.` : `Thêm ${m.map(tenMon).join(", ")}.`); }
const chonGoi = i => { iGoi = (i + goi.length) % goi.length; [...$("goi").children].forEach((li, j) => li.setAttribute("aria-selected", j === iGoi)); $("goi").children[iGoi]?.scrollIntoView({ block: "nearest" }); $("oTim").setAttribute("aria-activedescendant", "goi-" + iGoi); };
$("oTim").oninput = veGoi; $("oTim").onfocus = veGoi; $("oTim").onblur = () => setTimeout(() => { if (document.activeElement !== $("oTim")) { $("goi").hidden = true; $("oTim").setAttribute("aria-expanded", false); } }, 150);
$("oTim").onkeydown = e => { if (e.key === "ArrowDown" && goi.length) { e.preventDefault(); chonGoi(iGoi + 1); } else if (e.key === "ArrowUp" && goi.length) { e.preventDefault(); chonGoi(iGoi - 1); } else if (e.key === "Enter") { e.preventDefault(); const nh = nhieuMa(e.target.value); if (nh) themMon(nh); else if (goi[iGoi]) themMon([goi[iGoi].ma]); } else if (e.key === "Escape") { e.target.value = ""; veGoi(); } };
$("goi").onpointerdown = e => { e.preventDefault(); }; $("goi").onclick = e => { const li = e.target.closest("[data-i]"); if (li) { themMon([goi[+li.dataset.i].ma]); $("oTim").focus(); } };

// ---- bộ môn lưu trên máy, dùng được cho mọi kỳ
const dsBo = () => { const l = kho.lay("bo"); return (Array.isArray(l) ? l : []).filter(b => b && typeof b === "object").slice(0, 40).map(b => { const c = sachCD({ mon: b.mon, nhom: b.nhom }); return { ten: String(b.ten || "").slice(0, 40) || "Bộ môn", ky: String(b.ky || "").slice(0, 12), mon: c.mon, nhom: c.nhom }; }).filter(b => b.mon.length); };
function moBo() {
  const l = dsBo(), n = moHop("Bộ môn đã lưu", "Lưu trên máy này, dùng được cho mọi kỳ. Mỗi bộ gồm môn, nhóm tự chọn và thầy cô.", `${cd.mon.length ? `<form id="fBo" class="mothang"><input id="tenBo" maxlength="40" autocomplete="off" placeholder="Đặt tên, ví dụ: Kỳ 2 năm hai" aria-label="Tên bộ môn"><button class="chinh">Lưu ${cd.mon.length} môn đang chọn</button></form>` : ""}<ul class="kho">${l.map((b, i) => `<li><span><b>${esc(b.ten)}</b><small>${esc(b.mon.map(m => m.ma).join(", "))}${b.ky ? `, lưu ở kỳ ${esc(b.ky)}` : ""}</small></span><button data-dung="${i}">Dùng</button><button data-xoabo="${i}">Xóa</button></li>`).join("") || "<li><span>Chưa có bộ nào.</span></li>"}</ul>`);
  n.onsubmit = e => { e.preventDefault(); const ten = $("tenBo").value.trim() || `Kỳ ${ky}`, m = l.filter(b => b.ten !== ten), c = structuredClone(cd); boHet(c); for (const x of c.mon) x.cho = []; m.unshift({ ten, ky, mon: c.mon, nhom: c.nhom }); if (!kho.ghi("bo", m)) return tin("Trình duyệt không cho lưu."); tin(`Đã lưu bộ "${ten}".`); moBo(); };
  n.onclick = e => { const b = e.target.closest("button"); if (!b) return; if (b.dataset.xoabo) { const x = l[b.dataset.xoabo]; if (b.dataset.chac) { kho.ghi("bo", l.filter(y => y !== x)); return moBo(); } b.dataset.chac = 1; b.textContent = "Bấm lần nữa để xóa"; } if (b.dataset.dung) { const x = l[b.dataset.dung]; $("dSua").close(); doi(c => { for (const m of c.mon) if (!x.mon.some(y => y.ma === m.ma)) boMon(c, m.ma); c.mon = structuredClone(x.mon); c.nhom = structuredClone(x.nhom); if (c.mon.some(m => m.uu) && !c.tieuChi.some(t => t.loai === "thay")) c.tieuChi.unshift({ id: idMoi(c), loai: "thay", bat: true }); }, `Dùng bộ "${x.ten}".`); } };
}
$("bBo").onclick = moBo;

// ---------------------------------------------------------------- cột cài đặt: thứ tự ưu tiên
const hienTC = t => t.loai === "thay" ? cd.mon.some(m => m.uu) : t.loai === "chung" ? cd.banBe.length > 0 : true, TU_THEM = ["thay", "chung"];     // hai loại này trang tự thêm khi cần
let moTC = null;                                                            // the priority whose buttons are showing
function veUuTien() {
  const v = kq?.ok ? xem.cs : null; let hang = 0; const l = cd.tieuChi.filter(hienTC);
  dat($("uutien"), l.map((t, i) => { const L = LOAI[t.loai], ten = L.ten(t), ghi = c => c?.[t.id]?.loai === t.loai ? L.ghi(c[t.id]) : "", a = ghi(v), b = v && ghi(csTruoc), A = a?.split(", ") || [], B = b?.split(", ") || A, k0 = Math.max(0, A.findIndex((x, j) => x !== B[j])), mo = moTC === t.id, nut = (k, chu, tat = "") => `<button id="${k}-${t.id}" data-lam="${k}" aria-label="${chu}: ${esc(ten)}"${tat}>${chu}</button>`; return `<li draggable="true" data-id="${t.id}" class="${t.bat ? "" : "tat"}${mo ? " mo" : ""}"><button class="dongtc" id="dong-${t.id}" data-lam="mo" aria-expanded="${mo}"><i>${t.bat ? ++hang : "–"}</i><span>${esc(ten)}</span><small>${!t.bat ? "đang tắt" : !a ? "" : b && a !== b ? `${esc(B[k0] || b)} → <em>${esc(A[k0])}</em>` : esc(A[0])}</small></button>${mo ? `${A.length > 1 ? `<p>${esc(a)}</p>` : ""}<div class="nut">${nut("len", "Lên", i ? "" : " disabled")}${nut("xuong", "Xuống", i < l.length - 1 ? "" : " disabled")}${L.o.length ? nut("sua", "Sửa") : ""}${nut("bat", t.bat ? "Tắt" : "Bật")}${TU_THEM.includes(t.loai) ? "" : nut("bo", "Bỏ")}</div>` : ""}</li>`; }).join(""));
}
const boTieuChi = id => { const t = cd.tieuChi.find(x => x.id === id); moTC = null; return doi(c => { c.tieuChi = c.tieuChi.filter(x => x.id !== id); }, `Bỏ tiêu chí "${LOAI[t.loai].ten(t)}".`); };
const chuyenCho = (id, den) => { const l = cd.tieuChi.filter(hienTC), t = l.find(x => x.id === id), d = l[den]; if (!d || d === t) return; doi(c => { const x = c.tieuChi.splice(c.tieuChi.findIndex(z => z.id === id), 1)[0], j = c.tieuChi.findIndex(z => z.id === d.id); c.tieuChi.splice(l.indexOf(t) < den ? j + 1 : j, 0, x); }, `Đưa "${LOAI[t.loai].ten(t)}" về thứ ${den + 1}.`); };
{ const ul = $("uutien"); let keo = null; const id = e => e.target.closest("li")?.dataset.id;
  ul.addEventListener("click", e => { const b = e.target.closest("button"); if (!b) return; const k = id(e), t = cd.tieuChi.find(x => x.id === k), viec = b.dataset.lam; if (viec === "mo") { moTC = moTC === k ? null : k; veUuTien(); return $("dong-" + k).focus({ preventScroll: true }); } if (viec === "sua") return moSuaTC(k); if (viec === "bo") return boTieuChi(k); if (viec === "bat") return doi(c => { const x = c.tieuChi.find(x => x.id === k); x.bat = !x.bat; }, `${t.bat ? "Không xét" : "Xét lại"} "${LOAI[t.loai].ten(t)}".`); chuyenCho(k, cd.tieuChi.filter(hienTC).findIndex(x => x.id === k) + (viec === "len" ? -1 : 1)); });
  ul.addEventListener("dragstart", e => { keo = e.target.closest("li"); keo.classList.add("keo"); e.dataTransfer.effectAllowed = "move"; e.dataTransfer.setData("text/plain", keo.dataset.id); });
  ul.addEventListener("dragover", e => { if (!keo) return; e.preventDefault(); const li = e.target.closest("li"); if (!li || li === keo) return; const r = li.getBoundingClientRect(); li[e.clientY < r.top + r.height / 2 ? "before" : "after"](keo); });
  ul.addEventListener("dragend", () => { if (!keo) return; const k = keo.dataset.id, j = [...ul.children].indexOf(keo); keo.classList.remove("keo"); keo = null; if (cd.tieuChi.filter(hienTC).findIndex(t => t.id === k) !== j) chuyenCho(k, j); }); }
const oThu = (ten, chon) => MOI_THU.map(d => `<label><input type="checkbox" name="${ten}" value="${d}"${chon.includes(d) ? " checked" : ""}><span>${thu(d)}</span></label>`).join("");
function moSuaTC(id) {
  const t = cd.tieuChi.find(x => x.id === id), cungLoai = k => t?.loai === k ? t : LOAI[k].moi, o = k => { const g = { ...LOAI[k].moi, ...cungLoai(k) }; return LOAI[k].o.map(f => f === "thu" ? `<span class="nhan">${NHAN_O.thu}${k === "tranh" ? " (bỏ trống là mọi ngày)" : ""}</span><div class="thu">${oThu("thu", g.thu || [])}</div>` : `<label class="nhan" for="tc-${f}">${NHAN_O[f]}</label>${f === "phut" ? `<input id="tc-phut" type="number" min="1" max="14" step="0.5" value="${g.phut / 60}">` : f === "nguong" ? `<input id="tc-nguong" type="number" min="1" max="500" value="${g.nguong}">` : f === "it" || f === "nhieu" ? `<input id="tc-${f}" type="number" min="1" max="12" value="${g[f] || ""}">` : `<input id="tc-${f}" class="gio" inputmode="numeric" maxlength="5" autocomplete="off" value="${gio(g[f])}">`}`).join("") + (LOAI[k].chu ? `<p><small>${LOAI[k].chu}</small></p>` : LOAI[k].o.length ? "" : "<p>Tiêu chí này không có gì để chỉnh.</p>"); };
  const n = moHop(t ? "Sửa tiêu chí" : "Thêm tiêu chí", "", `${t ? `<p><b>${esc(LOAI[t.loai].ten(t))}</b></p>` : `<label class="nhan" for="tcLoai" style="margin-top:0">Muốn gì</label><select id="tcLoai">${Object.keys(LOAI).filter(k => LOAI[k].chon).map(k => `<option value="${k}"${k === "tranh" ? " selected" : ""}>${LOAI[k].chon}</option>`).join("")}</select>`}<div id="tcO">${o(t?.loai || "tranh")}</div><p class="loi" role="alert"></p><div class="cuoi"><button class="chinh" data-xong>${t ? "Lưu" : "Thêm"}</button>${t && !TU_THEM.includes(t.loai) ? '<button class="xoa" data-bo>Bỏ tiêu chí</button>' : ""}</div>`);
  if (!t) $("tcLoai").onchange = e => { $("tcO").innerHTML = o(e.target.value); };
  n.onclick = e => { if (e.target.closest("[data-bo]")) { $("dSua").close(); return boTieuChi(id); } if (!e.target.closest("[data-xong]")) return; const k = t?.loai || $("tcLoai").value, m = { loai: k }, loi = x => { n.querySelector(".loi").textContent = x; };
    if (k === "somon") { for (const f of LOAI[k].o) m[f] = Math.round(+$("tc-" + f).value || 0); if (!m.it && !m.nhieu) return loi("Điền ít nhất một ô."); if (LOAI[k].o.some(f => m[f] < 0 || m[f] > 12)) return loi("Số môn từ 1 đến 12."); if (m.nhieu && m.it > m.nhieu) return loi("Số ít nhất phải không lớn hơn số nhiều nhất."); }
    else for (const f of LOAI[k].o) { if (f === "thu") { m.thu = [...n.querySelectorAll("[name=thu]:checked")].map(x => +x.value); if (!m.thu.length && k !== "tranh") return loi("Chọn ít nhất một thứ."); } else { m[f] = f === "phut" ? Math.round(+$("tc-phut").value * 60) : f === "nguong" ? Math.round(+$("tc-nguong").value) : phutTu($("tc-" + f).value); if (!(m[f] > 0)) return loi(f === "phut" ? "Điền số tiếng." : f === "nguong" ? "Điền số chỗ." : "Điền giờ dạng 17:30."); } } if (k === "tranh" && m.tu >= m.den) return loi("Giờ kết thúc phải sau giờ bắt đầu.");
    $("dSua").close(); doi(c => { if (t) Object.assign(c.tieuChi.find(x => x.id === id), m); else c.tieuChi.push({ id: idMoi(c), bat: true, ...m }); }, t ? `Sửa thành "${LOAI[k].ten(m)}".` : `Thêm "${LOAI[k].ten(m)}" ở cuối danh sách ưu tiên.`); };
}
$("bThemTC").onclick = () => moSuaTC(null);

// ---------------------------------------------------------------- cột cài đặt: giờ bận, lọc lớp, ghim
$("thuBan").innerHTML = oThu("thuBan", []);
const gopBan = l => { const r = []; for (const b of l.slice().sort((a, b) => a.d - b.d || a.s - b.s)) { const x = r.at(-1); if (x && x.d === b.d && b.s <= x.e) x.e = Math.max(x.e, b.e); else r.push({ ...b }); } return r; };
// Bảng buổi nghỉ: mỗi ô là một khoảng giờ bận cố định. Mốc chọn để không lớp nào của trường rơi lọt giữa hai buổi.
const BUOI = [["Sáng", 0, 720], ["Chiều", 720, 1060], ["Tối", 1070, 1440]], phuBan = (d, s, e) => cd.ban.some(b => b.d === d && b.s <= s && b.e >= e);
const truBan = (l, d, s, e) => l.flatMap(b => b.d !== d || b.e <= s || b.s >= e ? [b] : [{ d, s: b.s, e: s }, { d, s: e, e: b.e }].filter(x => x.e - x.s >= 15));
const banLe = () => cd.ban.flatMap(b => BUOI.reduce((l, [, s, e]) => b.s <= s && b.e >= e ? truBan(l, b.d, s, e) : l, [b])).filter(x => x.e - x.s > 10);
function veBan() {
  dat($("bangNghi"), `<tr><td></td>${MOI_THU.map(d => `<th><button data-cot="${d}" title="Nghỉ cả ngày ${thu(d)}">${thu(d)}</button></th>`).join("")}</tr>` + BUOI.map(([ten, s, e], i) => `<tr><th><button data-hang="${i}" title="${ten} nào cũng nghỉ, trừ cuối tuần">${ten}</button></th>${MOI_THU.map(d => { const co = phuBan(d, s, e); return `<td><button data-nghi="${d}.${i}" aria-pressed="${co}" aria-label="Nghỉ ${ten.toLowerCase()} ${thu(d)}">${co ? "nghỉ" : ""}</button></td>`; }).join("")}</tr>`).join(""));
  const G = new Map(); for (const x of banLe()) { const k = x.s + "-" + x.e; G.has(k) ? G.get(k).push(x.d) : G.set(k, [x.d]); }
  const l = [...G].map(([k, d]) => [k, d, `${dsThu(d)} ${k.split("-").map(x => gio(+x)).join("–")}`]); dat($("dsBan"), l.map(([k, d, t]) => `<button data-k="${k}" data-d="${d.join()}" title="Bấm để bỏ">${t} ✕</button>`).join(""));
}
$("bangNghi").onclick = e => {
  const b = e.target.closest("button"); if (!b) return; const { nghi, cot, hang } = b.dataset, o = nghi ? [nghi.split(".").map(Number)] : cot ? BUOI.map((_, i) => [+cot, i]) : MOI_THU.filter(d => d < 7).map(d => [d, +hang]), bo = o.every(([d, i]) => phuBan(d, BUOI[i][1], BUOI[i][2])), ten = nghi ? `${BUOI[o[0][1]][0].toLowerCase()} ${thu(o[0][0])}` : cot ? `cả ngày ${thu(+cot)}` : `${BUOI[+hang][0].toLowerCase()} T2 tới T6`;
  doi(c => { for (const [d, i] of o) c.ban = bo ? truBan(c.ban, d, BUOI[i][1], BUOI[i][2]) : gopBan([...c.ban, { d, s: BUOI[i][1], e: BUOI[i][2] }]); }, `${bo ? "Bỏ nghỉ" : "Nghỉ"} ${ten}.`);
};
$("dsBan").onclick = e => { const b = e.target.closest("button"); if (!b) return; const [x, y] = b.dataset.k.split("-").map(Number); doi(c => { for (const d of b.dataset.d.split(",")) c.ban = truBan(c.ban, +d, x, y); }, `Bỏ giờ bận ${b.textContent.replace(" ✕", "")}.`); };
$("bThemBan").onclick = () => { const d = [...document.querySelectorAll("[name=thuBan]:checked")].map(x => +x.value), s = phutTu($("banTu").value), e = phutTu($("banDen").value); if (!d.length) return tin("Chọn thứ trước đã."); if (!(s < e)) return tin("Giờ kết thúc phải sau giờ bắt đầu."); document.querySelectorAll("[name=thuBan]:checked").forEach(x => x.checked = false); doi(c => { c.ban = gopBan([...c.ban, ...d.map(x => ({ d: x, s, e }))]); }, `Bận ${dsThu(d)} ${gio(s)}–${gio(e)}.`); };
const datTo = on => { toBan = on; $("goiY").hidden = !on; $("bTo").setAttribute("aria-pressed", on); if (on && !RONG.matches) datTab("lich"); if (on && cot.an === "lich") datCot(""); if (kq?.ok) veLich(); };
$("bTo").onclick = () => kq?.ok ? datTo(!toBan) : tin("Có lịch rồi mới tô được."); $("bToXong").onclick = () => datTo(false);

// ---- học chung với bạn
const maTrong = t => [...new Set(String(t).match(/\b\d{5,7}\b/g) || [])];
function veBanBe() {
  $("tBanBe").textContent = cd.banBe.map(b => b.ten).join(", ");
  $("dsBanBe").innerHTML = cd.banBe.map((b, i) => { const c = b.ma.filter(m => LOP[m]), ch = kq?.ok ? xem.ds.filter(u => b.ma.includes(maChinh(u))).length : 0, mon = new Set(c.map(m => LOP[m].hp)).size; return `<li><span><b>${esc(b.ten)}</b><small>${mon ? `trùng ${mon} môn với bạn${kq?.ok ? `, lịch này chung ${ch} lớp` : ""}` : "không trùng môn nào với bạn"}</small></span><button class="nho" data-ban="${i}" aria-label="Sửa ${esc(b.ten)}">⋯</button></li>`; }).join("");
}
function moBanBe(i) {
  const b = cd.banBe[i], n = moHop(b ? "Sửa bạn học chung" : "Thêm bạn học chung", "", `<label class="nhan" for="bbTen">Tên</label><input id="bbTen" maxlength="30" autocomplete="off" value="${esc(b?.ten || "")}"><label class="nhan" for="bbMa">Mã lớp của bạn đó</label><textarea id="bbMa" rows="5" spellcheck="false" placeholder="Dán nguyên danh sách, mỗi dòng một mã cũng được">${esc(b?.ma.join("\n") || "")}</textarea><small>Bạn của bạn lấy danh sách này trên trang của họ: bấm ⋯ ở góc phải, chọn "Chia sẻ hoặc lưu ra file", rồi "Chép mã lớp của mình".</small><p class="loi" role="alert"></p><div class="cuoi"><button class="chinh" data-xong>Lưu</button>${b ? '<button class="xoa" data-bo>Bỏ người này</button>' : ""}</div>`);
  n.onclick = e => { if (e.target.closest("[data-bo]")) { $("dSua").close(); return doi(c => { c.banBe.splice(i, 1); }, `Bỏ ${b.ten} khỏi danh sách học chung.`); } if (!e.target.closest("[data-xong]")) return; const ma = maTrong($("bbMa").value), ten = $("bbTen").value.trim() || `Bạn ${cd.banBe.length + (b ? 0 : 1)}`; if (!ma.length) { n.querySelector(".loi").textContent = "Dán ít nhất một mã lớp, ví dụ 178808."; return; } $("dSua").close(); doi(c => { b ? c.banBe[i] = { ten, ma } : c.banBe.push({ ten, ma }); if (!c.tieuChi.some(t => t.loai === "chung")) c.tieuChi.unshift({ id: idMoi(c), loai: "chung", bat: true }); }, b ? `Sửa ${ten}.` : `Thêm ${ten}, đưa "Học chung với bạn" lên đầu.`); };
}
$("bThemBanBe").onclick = () => cd.banBe.length < 10 ? moBanBe(-1) : tin("Thêm được nhiều nhất 10 người."); $("dsBanBe").onclick = e => { const b = e.target.closest("[data-ban]"); if (b) moBanBe(+b.dataset.ban); };
{ const g = $("luoi"); let k = null; const luc = e => { const r = k.cot.getBoundingClientRect(); return Math.max(DAU, Math.min(1320, DAU + Math.round((e.clientY - r.top) / P / 15) * 15)); };
  g.addEventListener("pointerdown", e => { if (!toBan || e.button) return; const b = e.target.closest(".ban"); if (b) { const x = cd.ban[+b.dataset.ban]; return doi(c => { c.ban = c.ban.filter((_, i) => i !== +b.dataset.ban); }, `Bỏ giờ bận ${thu(x.d)} ${gio(x.s)}–${gio(x.e)}.`); } const cot = e.target.closest(".cot"); if (!cot) return; e.preventDefault(); k = { cot, d: +cot.dataset.d }; k.a = k.b = luc(e); k.o = document.createElement("div"); k.o.className = "ban"; cot.append(k.o); g.setPointerCapture(e.pointerId); });
  g.addEventListener("pointermove", e => { if (!k) return; k.b = luc(e); const s = Math.min(k.a, k.b), t = Math.max(k.a, k.b); k.o.style.top = (s - DAU) * P + "px"; k.o.style.height = (t - s) * P + "px"; k.o.textContent = `${gio(s)}–${gio(t)}`; });
  const tha = () => { if (!k) return; const { d, a, b, o } = k, s = Math.min(a, b), e = Math.max(a, b); k = null; o.remove(); if (e - s >= 15) doi(c => { c.ban = gopBan([...c.ban, { d, s, e }]); }, `Bận ${thu(d)} ${gio(s)}–${gio(e)}.`); }; g.addEventListener("pointerup", tha); g.addEventListener("pointercancel", () => { k?.o.remove(); k = null; }); }
function veLoc() {
  const l = Object.values(LOP).filter(c => c.loai !== "LT" && !c.huy), dem = f => { const d = new Map(); for (const c of l) for (const x of f(c)) d.set(x, (d.get(x) || 0) + 1); return [...d].sort((a, b) => b[1] - a[1]); }, kh = dem(c => c.khoa).sort((a, b) => (a[0] < b[0] ? 1 : -1));
  // mọi chương trình có trong dữ liệu của kỳ, kể cả chương trình không có lớp nào của môn mình; nhiều lớp thì đứng trước
  DL.ct ??= [...DL.lop.reduce((m, c) => m.set(c[8], (m.get(c[8]) || 0) + 1), new Map())].sort((a, b) => b[1] - a[1]).map(x => x[0]).filter(Boolean); const n = new Map(dem(c => [c.ql || "Không ghi"])), ql = [...new Set([...n.keys(), ...DL.ct, ...cd.ql])];
  $("locQL").innerHTML = ql.map(q => `<label><input type="checkbox" value="${esc(q)}"${!cd.ql.length || cd.ql.includes(q) ? " checked" : ""}>${esc(q)}${cd.mon.length ? ` <small>${so(n.get(q) || 0)} lớp</small>` : ""}</label>`).join(""); $("hKhoa").hidden = !kh.length; $("locKhoa").innerHTML = kh.map(([k, n]) => `<label><input type="checkbox" value="${esc(k)}"${cd.boKhoa.includes(k) ? "" : " checked"}>${esc(k)} <small>${so(n)} lớp</small></label>`).join("");
  $("boChuaMo").checked = cd.boChuaMo; if (document.activeElement !== $("boGhi")) $("boGhi").value = cd.boGhi.join(", "); $("tLoc").textContent = [cd.ql.length ? cd.ql.join(", ") : "mọi chương trình", ...(cd.boKhoa.length ? [`bỏ ${cd.boKhoa.join(", ")}`] : []), ...(cd.boChuaMo ? ["bỏ lớp chưa mở"] : [])].join(", ");
}
$("locQL").onchange = () => { const l = [...$("locQL").querySelectorAll("input")], c1 = l.filter(x => x.checked).map(x => x.value); if (!c1.length) { veLoc(); return tin("Phải giữ ít nhất một chương trình."); } const het = c1.length === l.length; doi(c => { c.ql = het ? [] : c1; }, het ? "Tính lớp của mọi chương trình." : `Chương trình: ${c1.join(", ")}.`); };
$("locKhoa").onchange = e => { const k = e.target.value, on = e.target.checked; doi(c => { c.boKhoa = c.boKhoa.filter(x => x !== k); if (!on) c.boKhoa.push(k); }, on ? `Tính cả lớp dành cho ${k}.` : `Bỏ lớp dành riêng cho ${k}.`); };
$("boChuaMo").onchange = e => { const on = e.target.checked; doi(c => { c.boChuaMo = on; }, on ? "Bỏ lớp chưa mở đăng ký." : "Tính cả lớp chưa mở đăng ký."); };
$("boGhi").onchange = e => { const l = e.target.value.split(",").map(x => x.trim()).filter(Boolean); if (l.join() !== cd.boGhi.join()) doi(c => { c.boGhi = l; }, l.length ? `Bỏ lớp có ghi chú chứa: ${l.join(", ")}.` : "Không lọc theo ghi chú."); };
$("fMa").onsubmit = e => { e.preventDefault(); const m = $("oMa").value.trim(), c0 = LOP[m], viec = e.submitter?.value || "ghim", ghim = viec === "ghim"; if (!c0) { const x = m && DL.lop.find(c => c[0] === m); return tin(!m ? "Gõ mã lớp trước đã." : x ? `Lớp ${m} là của môn ${x[2]} ${tenMon(x[2])}, thêm môn đó trước đã.` : `Không có lớp ${m} trong các môn của bạn.`); } const k = compCua(c0);
  if (viec === "cho") { if (c0.huy) return tin(`Lớp ${m} đã bị trường hủy.`); if (cdTinh().daDK.includes(m)) return tin(`Lớp ${m} bạn đánh dấu đã đăng ký rồi.`); $("oMa").value = ""; const giu = cdTinh().daDK.filter(x => LOP[x] && compCua(LOP[x]) === k).at(-1); return doi(c => datCho(c, lopCon(m)), `Chờ chỗ lớp ${m} (${tenComp(k)}).${giu ? ` Vẫn giữ lớp ${giu} đã đăng ký.` : ""}`); } $("oMa").value = ""; doi(c => { if (ghim) { c.hetCho = c.hetCho.filter(x => x !== m); c.ghim = c.ghim.filter(x => !LOP[x] || compCua(LOP[x]) !== k); c.ghim.push(m); delete c.khung[k]; c.cho = cungPhan(c.cho, k); } else { c.ghim = c.ghim.filter(x => x !== m); c.cho = c.cho.filter(x => x !== m); if (!c.hetCho.includes(m)) c.hetCho.push(m); } }, `${ghim ? "Ghim" : "Loại"} lớp ${m} (${tenComp(k)}).`); };
function veGhim() {
  const nut = (l, v, t) => `<button data-loai="${l}" data-v="${esc(v)}" title="Bấm để bỏ">${esc(t)} ✕</button>`, het = cd.hetCho.filter(m => LOP[m]), kh = Object.keys(cd.khung), n = cd.ghim.length + kh.length;
  $("tGhim").textContent = [n ? `${n} ghim` : "", cd.cho.length ? `chờ ${cd.cho.length} lớp` : "", het.length ? `${het.length} hết chỗ` : ""].filter(Boolean).join(", "); $("dau").innerHTML = [...kh.map(k => { const u = kq?.pa?.find(x => x.chu === cd.khung[k]); return nut("khung", k, `Ghim ${tenComp(k)}${u ? " " + khiNao(u) : ""}`); }), ...cd.ghim.map(m => nut("ghim", m, `Ghim ${m}${LOP[m] ? " " + tenComp(compCua(LOP[m])) : ""}`)), ...cd.cho.map(m => nut("cho", m, `Chờ ${m}${LOP[m] ? " " + tenComp(compCua(LOP[m])) : ""}`)), ...het.map(m => nut("het", m, `${m} hết chỗ`)), ...(het.length > 2 ? [nut("tatca", "", "Bỏ mọi dấu hết chỗ")] : [])].join("");
}
$("dau").onclick = e => { const b = e.target.closest("button"); if (!b) return; const { loai: l, v } = b.dataset; if (l === "cho") return thoiChoMa(v); doi(c => { if (l === "khung") delete c.khung[v]; else if (l === "ghim") c.ghim = c.ghim.filter(x => x !== v); else boHet(c, l === "het" ? v : ""); }, l === "tatca" ? "Bỏ mọi dấu hết chỗ." : l === "het" ? `Bỏ dấu hết chỗ của lớp ${v}.` : `Bỏ ghim ${l === "khung" ? tenComp(v) : v}.`); };

// ---------------------------------------------------------------- lớp đã đăng ký: dán mã hoặc dán nguyên bảng của trường
// What the pasted text says: `nhan` is the class kept for each part, `boQua` the codes left out and why, `la` the codes not in this term's data
function docDan(chu) {
  const M = DL.theoMa ??= new Map(DL.lop.map(c => [c[0], c])), { ds, la } = docMaDK(chu, M), L = dungLop(DL.lop, [...new Set([...cd.mon.map(m => m.ma), ...ds.map(x => M.get(x.ma)[2])])], cd.vanHet), con = {}, nhan = new Map(), boQua = [], co = new Set(ds.filter(x => !x.loi).map(x => x.ma));
  for (const c of Object.values(L)) if (!dungRieng(c)) (con[c.kem] ??= []).push(c);
  for (const { ma, loi } of ds) {
    let m = ma; if (loi) { boQua.push([ma, loi]); continue; } const l = con[ma]; if (l) { if (l.some(c => co.has(c.ma))) continue; const x = l.filter(c => !c.huy); if (x.length !== 1 || ds.some(y => y.ma === x[0].ma)) { boQua.push([ma, "là lớp LT, dán thêm mã lớp BT hoặc TH của bạn"]); continue; } m = x[0].ma; }
    const k = compCua(L[m]), cu = nhan.get(k); if (cu && cu !== m) boQua.push([cu, `cùng phần với lớp ${m} ở dưới nên lấy lớp ${m}`]); nhan.set(k, m);
  }
  const cha = new Set(Object.keys(con)), cu = [...new Set([...cd.daDK, ...cd.daTich])].filter(m => L[m] && !cha.has(m)); return { L, nhan: [...nhan.values()], boQua, la, bo: cu.filter(m => !nhan.has(compCua(L[m]))), cu };
}
function moNhapDK() {
  const n = moHop("Nhập lớp đã đăng ký", "Chỉ lưu trên máy này.", `<label class="nhan" for="dkMa" style="margin-top:0">Mã lớp, hoặc nguyên bảng lớp chép từ trang của trường</label><textarea id="dkMa" rows="6" spellcheck="false" placeholder="Ví dụ: 178808 178921 179005"></textarea><small>Ở trang của trường, bôi đen cả bảng lớp đã đăng ký, bấm Ctrl+C rồi sang đây bấm Ctrl+V. Trang chỉ lấy mã lớp, dòng nào chưa đăng ký xong thì bỏ qua.</small><div id="dkXem"></div><div class="cuoi"><button class="chinh" data-xong disabled>Giữ các lớp này</button></div>`), nut = n.querySelector("[data-xong]"); let d = null;
  const xem1 = () => {
    d = docDan($("dkMa").value); const co = new Set(cd.mon.map(m => m.ma)); nut.disabled = !d.nhan.length; nut.textContent = d.nhan.length ? `Giữ ${d.nhan.length} lớp này` : "Giữ các lớp này";
    const dong = m => { const c = d.L[m], k = compCua(c), thay = d.cu.find(x => x !== m && compCua(d.L[x]) === k), ghi = [co.has(c.hp) ? "" : "thêm môn này", d.cu.includes(m) ? "đang đánh dấu rồi" : thay ? `thay cho lớp ${thay}` : "", c.huy ? "trường ghi đã hủy lớp" : ""].filter(Boolean).join(", "); return `<li><span><b>${esc(m)} ${esc(tenComp(k))}</b><small>${esc(c.loai)}, ${esc(khiLop(c))}${ghi ? `, ${esc(ghi)}` : ""}</small></span></li>`; };
    $("dkXem").innerHTML = (d.nhan.length ? `<h3>Nhận ra ${d.nhan.length} lớp</h3><ul class="kho">${d.nhan.map(dong).join("")}</ul>` : "") + (d.boQua.length ? `<h3 class="vang">Bỏ qua ${d.boQua.length} lớp</h3><ul class="kho">${d.boQua.map(([m, l]) => `<li><span><b>${esc(m)}</b> <small>${esc(l)}</small></span></li>`).join("")}</ul>` : "") + (d.la.length ? `<p class="vang">Không có trong TKB kỳ ${esc(ky)}: ${esc(d.la.slice(0, 12).join(", "))}${d.la.length > 12 ? "…" : ""}.</p>` : "") + (d.nhan.length && d.bo.length ? `<label class="tick"><input type="checkbox" id="dkBo">Bỏ dấu ${d.bo.length} lớp đang ghi đã đăng ký mà không có ở trên: ${esc(d.bo.join(", "))}</label>` : "");
  }; $("dkMa").oninput = xem1; $("dkMa").focus();
  n.onclick = e => {
    if (!e.target.closest("[data-xong]") || !d?.nhan.length) return; const { L, nhan, bo } = d, co = new Set(cd.mon.map(m => m.ma)), moi = [...new Set(nhan.map(m => L[m].hp))].filter(h => !co.has(h)), boCu = !!$("dkBo")?.checked; $("dSua").close();
    doi(c => { for (const h of moi) themVao(c, h); if (boCu) for (const m of bo) boDK(c, m, L); for (const m of nhan) ghiDK(c, m, L); }, `Giữ ${nhan.length} lớp đã đăng ký${moi.length ? `, thêm môn ${moi.map(tenMon).join(", ")}` : ""}${boCu ? `, bỏ dấu ${bo.length} lớp` : ""}.`);
  };
}

// ---------------------------------------------------------------- đổi sang lớp khác, có tính trước hậu quả
function moDoi(u) {
  const g = nhomCua(u.hp), ho = new Set([u.comp, ...(g && u.phan === "chinh" ? cd.mon.filter(m => m.nhom === g.id).map(m => m.ma) : [])]), tam = structuredClone(cdTinh()); for (const k of ho) { delete tam.khung[k]; const m = tam.mon.find(x => x.ma === k); if (m) m.thay = []; } for (const t of ["ghim", "cho"]) tam[t] = tam[t].filter(m => !LOP[m] || !ho.has(compCua(LOP[m])));
  const l = luot, { pa } = taoPhuongAn(KY, tam), ds = pa.filter(x => ho.has(x.comp) && !x.xong && coLich(x)).sort((a, b) => a.buoi[0].d - b.buoi[0].d || a.buoi[0].s - b.buoi[0].s).map(x => ({ u: x })), tc = kq.CS.tc, bay = xem.cs, tach = v => { const r = {}; v.forEach((x, i) => (r[kq.CS.cs[i].id] ??= []).push(x)); return r; }, hon = (a, b) => { for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return a[i] - b[i]; return 0; };
  const n = moHop("Đổi " + tenComp(u.comp), "Đang tính thử từng lớp…", '<ul id="dsDoi"></ul>');
  const hien = het => {
    const m = het ? ds.slice().sort((a, b) => (b.ok ? 1 : 0) - (a.ok ? 1 : 0) || (a.ok && b.ok ? hon(a.v, b.v) || b.u.cho - a.u.cho : 0)) : ds; if (het) $("tSua").textContent = "Lớp ít làm xấu TKB nhất ở trên cùng.";
    $("dsDoi").innerHTML = m.map(x => { const c = LOP[x.u.lop[0].at(-1)], dang = xem.ds.some(y => y.chu === x.u.chu), gv = LOP[x.u.lop[0][0]].gv || c.gv, cb = canhBao(x.u), r = dang ? '<p class="ok">Đang dùng</p>' : x.ok === undefined ? "<p>…</p>" : !x.ok ? '<p class="te">Trùng giờ, không xếp được</p>' : `<p class="${x.kem ? "te" : "ok"}">${esc(x.khac || "Các tiêu chí giữ nguyên")}</p>`; return `<li class="pa"><div><h3>${esc(maChinh(x.u))} ${esc(tenComp(x.u.comp))}, ${esc(khiNao(x.u))}</h3><p>${c.con <= 0 ? '<b class="vang">Đã hết chỗ, chọn thì phải chờ</b>' : `Còn ${so(c.con)} chỗ`}${x.u.lop.length > 1 && c.con > 0 ? `, cả ${x.u.lop.length} lớp cùng giờ còn ${so(x.u.cho)}` : ""}${gv ? `, GV ${esc(gv)}` : ""}${cb ? `. <b class="vang">${esc(cb)}</b>` : ""}</p>${r}</div>${dang ? "" : `<button data-i="${ds.indexOf(x)}"${x.ok === false ? " disabled" : ""}>Chọn</button>`}</li>`; }).join("") || "<li><p>Không còn lớp nào khác còn chỗ.</p></li>";
  };
  hien(false); let t0 = performance.now(); const dsCD = ds.map(x => { const c = structuredClone(tam); c.khung[x.u.comp] = x.u.chu; return c; });
  thoPhu.goi("thu", { lop: LOP, ds: dsCD }, (i, r) => { if (l !== luot) return; const x = ds[i]; x.ok = r.ok; if (r.ok) { x.v = r.cs; const v = tach(r.cs), d = tc.find(t => v[t.id].join() !== bay[t.id].join()); x.kem = !!d && hon(v[d.id], bay[d.id]) > 0; x.khac = d ? `${LOAI[d.loai].ten(d)}: ${LOAI[d.loai].ghi(bay[d.id])} → ${LOAI[d.loai].ghi(v[d.id])}` : ""; } if ($("dSua").open && $("dsDoi") && performance.now() - t0 > 250) { hien(false); t0 = performance.now(); } }).then(() => { if (l === luot && $("dsDoi")) hien(true); }).catch(() => {});
  n.onclick = e => { const b = e.target.closest("button[data-i]"); if (!b) return; const x = ds[+b.dataset.i].u; $("dSua").close(); doi(c => { for (const k of ho) if (k === u.comp || k === x.comp) delete c.khung[k]; for (const t of ["ghim", "cho"]) c[t] = c[t].filter(m => !LOP[m] || !ho.has(compCua(LOP[m]))); c.khung[x.comp] = x.chu; }, `Chọn ${tenComp(x.comp)} ${khiNao(x)}.`); };
}

// ---------------------------------------------------------------- nút Đặt lại của từng mục: đưa mục đó về như lúc mới mở trang
const boTC = (c, loai) => { c.tieuChi = c.tieuChi.filter(t => t.loai !== loai); }, khoaTC = t => [t.loai, ...LOAI[t.loai].o.map(f => t[f] ?? "")].join("|"), dangTC = l => l.filter(hienTC).map(t => khoaTC(t) + t.bat).join();
const gocTC = c => [...c.tieuChi.filter(t => TU_THEM.includes(t.loai)).map(t => ({ ...t, bat: true })), ...TC_GOC()];         // tiêu chí trang tự thêm (bạn, thầy cô) thì vẫn cần nên giữ, đưa lên đầu
const gocLoc = () => { const { ql, boKhoa, boChuaMo, boGhi } = CD_GOC(); return { ql: DL?.lop.some(c => ql.includes(c[8])) ? ql : [], boKhoa, boChuaMo, boGhi }; }, dangLoc = c => JSON.stringify([c.ql, c.boKhoa, c.boChuaMo, c.boGhi]);
const DAT_LAI = {                                                           // mỗi mục: đang khác lúc mới mở không, cách đưa về, lời báo
  mon: [c => c.mon.length, null, "Bỏ hết môn, hoặc giữ môn và bỏ phần đã chọn."],
  uu: [c => dangTC(c.tieuChi) !== dangTC(gocTC(c)), c => { const cu = c.tieuChi, r = []; for (const t of gocTC(c)) r.push({ ...t, id: cu.find(x => khoaTC(x) === khoaTC(t))?.id || idMoi({ tieuChi: [...cu, ...r] }) }); c.tieuChi = r; }, "Về 8 tiêu chí gốc."],     // giữ id của tiêu chí cũ để so trước và sau cho đúng
  ban: [c => c.ban.length, c => { c.ban = []; }, "Bỏ hết buổi nghỉ và giờ bận."],
  banbe: [c => c.banBe.length, c => { c.banBe = []; boTC(c, "chung"); }, "Bỏ hết bạn học chung."],
  loc: [c => dangLoc(c) !== dangLoc(gocLoc()), c => Object.assign(c, gocLoc()), "Lọc lớp về như lúc đầu."],
  ghim: [c => c.ghim.length + c.cho.length + c.hetCho.length + Object.keys(c.khung).length, c => { c.ghim = []; c.cho = []; c.khung = {}; boHet(c); }, "Bỏ hết ghim, lớp đang chờ và dấu hết chỗ."],
  dk: [c => c.daTich.length + c.daDK.length + c.hetCho.length, c => { c.daTich = []; c.daDK = []; boHet(c); }, "Bỏ hết dấu đã tích, đã đăng ký và hết chỗ."]
};
const veDatLai = () => document.querySelectorAll("[data-datlai]").forEach(b => { const [khac, , loi] = DAT_LAI[b.dataset.datlai]; b.hidden = !khac(cd); b.title = loi.slice(0, -1); });
function moDatLaiMon() {
  const doiMon = cd.nhom.length || cd.mon.some(m => m.thay.length || m.bo.length || m.cho.length), n = moHop("Đặt lại môn học", "Chọn một trong hai cách. Bấm nhầm thì hoàn tác được.", `<div class="pa"><div><h3>Giữ ${cd.mon.length} môn, bỏ phần đã chọn cho từng môn</h3><p>${doiMon ? "Ai dạy cũng được, học đủ các phần, chỉ xếp lớp còn chỗ, không còn nhóm tự chọn." : "Chưa môn nào chọn thầy cô, nhóm hay bỏ phần nào."}</p></div><button data-giu${doiMon ? "" : " disabled"}>Giữ môn</button></div>
  <div class="pa"><div><h3>Bỏ hết môn</h3><p>Bỏ luôn ghim, dấu hết chỗ và dấu đã đăng ký của các môn đó. Bộ môn đã lưu vẫn còn.</p></div><button data-het>Bỏ hết môn</button></div>`);
  n.onclick = e => { const b = e.target.closest("button"); if (!b) return; $("dSua").close(); if ("giu" in b.dataset) return doi(c => { for (const m of c.mon) { Object.assign(m, { thay: [], uu: 0, bo: [], cho: [], nhom: null }); delete m.thayCu; } c.nhom = []; boTC(c, "thay"); }, `Giữ ${cd.mon.length} môn, bỏ thầy cô và nhóm đã chọn.`); doi(c => { Object.assign(c, { mon: [], nhom: [], khung: {}, ghim: [], daDK: [], daTich: [], hetCho: [], cho: [], vanHet: {} }); boTC(c, "thay"); }, `Bỏ hết ${cd.mon.length} môn.`); };
}
function datLai(k) { const [khac, ve0, loi] = DAT_LAI[k]; if (!khac(cd)) return; if (k === "mon") return moDatLaiMon(); return doi(ve0, loi); }

// ---------------------------------------------------------------- nạp file
// Link TKB: cất trên máy này, không đưa vào link chia sẻ hay file lưu
const CACH_HOI = { frc: 6e5, truong: 6e4 }, nguon = { frc: { link: "", luc: 0, dau: "", loi: "", ma: "", ky: "" }, truong: { link: "", luc: 0, dau: "", loi: "", ma: "", ky: "" } }; { const x = kho.lay("nguon"); for (const l in nguon) { const n = x?.[l]; if (!n) continue; for (const k of ["link", "dau", "ky"]) if (typeof n[k] === "string") nguon[l][k] = n[k].slice(0, 2000); if (Number.isFinite(n.luc)) nguon[l].luc = n.luc; } }
const luuNguon = () => kho.ghi("nguon", nguon), LA_LINK = { frc: x => !!NGUON.diaChiSheet(x), truong: NGUON.laLinkTruong }; let dangLay = null, soMoiCho = false, banTienIch;
function veDuLieu() {
  $("dsKho").innerHTML = dsKy().flatMap(k => ["truong", "frc"].map(l => [k, l, tep.nho.get(k + ":" + l)])).filter(x => x[2]).map(([k, l, f]) => `<li><span>Kỳ ${esc(k)}, ${l === "frc" ? "FRC" : "trường"}<small>số lúc ${khi(f.luc)}, ${so(f.lop.length)} lớp</small></span><button data-xoa="${esc(k)}:${l}">Xóa</button></li>`).join("") || "<li><span>Chưa có gì.</span></li>";
  $("dsNguon").innerHTML = ["frc", "truong"].filter(l => nguon[l].link).map(l => { const n = nguon[l], f = n.ky && tep.nho.get(n.ky + ":" + l), chu = dangLay ? "Đang lấy…" : n.loi ? `Chưa lấy được: ${n.loi}.${n.ma === "dang-nhap" ? " Mở link đó trên Chrome, đăng nhập HUST rồi bấm Cập nhật ngay." : ""}` : n.luc ? `Kiểm tra lúc ${khi(n.luc)}.${f ? ` Số mới nhất của lúc ${khi(f.luc)}.` : ""}` : ""; return `<li><span>Link ${l === "frc" ? "FRC" : "của trường"}<small${n.loi && !dangLay ? ' class="te"' : ""}>${esc(chu)}</small></span><button data-bolink="${l}">Bỏ link</button></li>`; }).join("");
  $("caiTienIch").hidden = banTienIch !== null || !nguon.truong.link; $("bCapNhat").hidden = !nguon.frc.link && !nguon.truong.link; $("bCapNhat").disabled = !!dangLay;
}
const baoLoi = s => document.querySelectorAll(".loi").forEach(x => x.textContent = s), moNap = () => { dongNoi(); baoLoi(""); $("oLink").value = ""; veDuLieu(); if (!$("dNap").open) $("dNap").showModal(); NGUON.coTienIch().then(b => { banTienIch = b; veDuLieu(); }); };
const TEN_NGUON = { frc: "FRC", truong: "trường" };
// Cất các kỳ đọc được từ một file, ghi lại nhịp đầy lớp. cu: bản đang có trước đó.
async function catKy(K, tenFile) {
  const ra = []; for (const x of K) {
    if (x.ky === "?") x.ky = /(20\d\d[1-3])/.exec(tenFile)?.[1] || ky || "không rõ kỳ"; const k = x.ky + ":" + x.loai, cu = tep.nho.get(k); if (cu && cu.luc > x.luc + 6e4) { ra.push({ x, cu, boQua: true }); continue; }
    const n = nhipCua(x.ky); if (ghiNhip(n, x.lop)) await tep.ghi("nhip-" + x.ky, n); ra.push({ x, cu, luuDuoc: await tep.ghi(k, x) });
  } return ra;
}
function nhipCua(k) { let n = tep.nho.get("nhip-" + k); if (!n || typeof n !== "object") { n = {}; for (const l of ["truong", "frc"]) { const f = tep.nho.get(k + ":" + l); if (f) ghiNhip(n, f.lop); } tep.ghi("nhip-" + k, n); } return n; }
// Tới lượt hỏi link l chưa. Đồng hồ máy bị vặn lùi thì coi như tới lượt.
const denLuot = l => { const d = Date.now() - nguon[l].luc; return !!nguon[l].link && (d < 0 || d >= CACH_HOI[l]); };
// Hỏi các link xem có số mới không, mỗi lúc chỉ một lần hỏi. ep: bấm nút nên hỏi ngay, không đợi tới lượt.
async function capNhat(ep) {
  while (dangLay) await dangLay; return dangLay = (async () => {
    const moi = []; let coHoi = false; for (const l of ["frc", "truong"]) {
      const n = nguon[l]; if (ep ? !n.link : !denLuot(l)) continue; coHoi = true; if ($("dNap").open) veDuLieu(); const dau = n.ky && tep.nho.has(n.ky + ":" + l) ? n.dau : "";
      try { let K = null, d = dau; if (l === "frc") { const { chu, dau: m } = await NGUON.taiSheet(n.link); if (m !== dau) { K = await thoDoc.goi("csv", { chu }); d = m; } } else { const t = await NGUON.taiTruong(n.link, dau); if (t) { K = await thoDoc.goi("doc", { buf: t.buf }, null, [t.buf]); d = t.dau; } } if (K) { const r = await catKy(K, n.link); moi.push(...r); n.ky = r[0]?.x.ky || n.ky; } n.dau = d; n.loi = n.ma = ""; } catch (e) { n.loi = e.message; n.ma = e.ma || ""; if (e.ma === "im") banTienIch = null; } n.luc = Date.now();
    }
    if (coHoi) luuNguon(); return moi;
  })().finally(() => { dangLay = null; if ($("dNap").open) veDuLieu(); if (DL) veNguon(); });
}
const napDL = () => { NG = { truong: tep.nho.get(ky + ":truong"), frc: tep.nho.get(ky + ":frc") }; DL = ghepNguon(NG.truong, NG.frc) || null; NHIP = DL ? nhipCua(ky) : {}; };
// Link vừa có số mới. Đang ở màn hình đăng ký nhanh thì chỉ báo, không tự đổi TKB dưới tay người dùng.
async function dungSoMoi(moi, tuBam) {
  const dung = moi.filter(m => !m.boQua); if (!dung.length) return; if (!DL) { moKy(dung.map(m => m.x.ky).sort().at(-1)); datTab(cd.mon.length && !RONG.matches ? "lich" : "mon"); if (linkCho) hoiLink(); return; }
  if (dung.some(m => m.x.ky === ky)) { if (NHANH.mo) { soMoiCho = true; const L = lopCua(ghepNguon(tep.nho.get(ky + ":truong"), tep.nho.get(ky + ":frc"))), co = coCho(L, vuaCoCho(LOP, L)).filter(m => !(LOP[m]?.con > 0)); NHANH.soMoi(soLop(LOP, L, co), co); } else await apDungSoMoi(); }
  const khac = dung.find(m => m.x.ky !== ky && !m.cu); if (khac) { if (tuBam) { moKy(khac.x.ky); datTab(cd.mon.length && !RONG.matches ? "lich" : "mon"); } else { ve(); tin(`Link đã có TKB kỳ ${khac.x.ky}, chọn ở ô cạnh tên trang để dùng.`); } } if (linkCho) hoiLink();
}
async function apDungSoMoi() { soMoiCho = false; const cu = LOP; napDL(); if (!cd.mon.length) { ve(); return tin("Đã lấy số mới."); } const L = lopCua(); nhoCoLai(cu, L); await tinh(`Có số mới: ${soLop(cu, L)}.`); }
for (const f of document.querySelectorAll(".fLink")) f.onsubmit = async e => {
  e.preventDefault(); const o = f.querySelector("input"), v = o.value.trim(), l = Object.keys(LA_LINK).find(x => LA_LINK[x](v)), n = nguon[l], nut = f.querySelector("button"); if (!n) return baoLoi(v ? "Link này không phải Google Sheets của FRC, cũng không phải file Excel trên SharePoint của trường. Mở TKB ra rồi chép nguyên địa chỉ trên trình duyệt." : "Dán link TKB vào ô trên đã.");
  baoLoi(DL ? "" : "Đang lấy TKB…"); nut.disabled = true; while (dangLay) await dangLay; if (v !== n.link) Object.assign(n, { link: v, luc: 0, dau: "", loi: "", ma: "", ky: "" }); luuNguon(); if (l === "truong") banTienIch = await NGUON.coTienIch(); veDuLieu();
  const moi = await capNhat(true), coMoi = moi.some(m => !m.boQua); nut.disabled = false; baoLoi(""); if (coMoi) $("dNap").close(); else if (n.loi && !DL && l === "frc") return baoLoi(`Chưa lấy được: ${n.loi}.`); else if (n.loi) moNap(); o.value = ""; await dungSoMoi(moi, true);
};
$("dsNguon").onclick = async e => { const l = e.target.dataset?.bolink; if (!l) return; while (dangLay) await dangLay; Object.assign(nguon[l], { link: "", luc: 0, dau: "", loi: "", ma: "", ky: "" }); luuNguon(); veDuLieu(); if (DL) veNguon(); tin(`Đã bỏ link ${TEN_NGUON[l]}. Dữ liệu đã lấy về vẫn dùng được.`); };
$("bCapNhat").onclick = async () => { const moi = await capNhat(true); if (moi.some(m => !m.boQua)) { $("dNap").close(); await dungSoMoi(moi, true); } else if (!nguon.frc.loi && !nguon.truong.loi) tin("Chưa có số nào mới hơn."); };
const hoiDinhKy = async () => { if (document.visibilityState === "visible" && !dangLay && !$("dNap").open && (denLuot("frc") || denLuot("truong"))) await dungSoMoi(await capNhat(false), false); };
function soLop(cu, moi, tru = []) {                              // tru: classes the caller already names on their own
  const r = { doi: 0, het: [], mo: [], gio: [], gv: [], bo: [] }, dung = c => c && !c.huy && c.loai !== "LT" && choMinh(c, cd), g = c => c.buoi.map(b => `${b.d}.${b.s}.${b.e}.${b.tuan}.${b.phong}`).sort().join();
  for (const c of Object.values(moi)) { const x = cu[c.ma]; if (!dung(c) || !dung(x)) continue; if (x.dk !== c.dk || x.max !== c.max) r.doi++; if (x.con > 0 && c.con <= 0) r.het.push(c.ma); if (x.con <= 0 && c.con > 0 && !tru.includes(c.ma)) r.mo.push(c.ma); if (g(x) !== g(c)) r.gio.push(c.ma); if (x.gv && x.gv !== c.gv) r.gv.push(c.ma); } for (const c of Object.values(cu)) if (dung(c) && !dung(moi[c.ma])) r.bo.push(c.ma);
  const ke = l => l.length > 6 ? l.slice(0, 6).join(", ") + ` và ${l.length - 6} lớp nữa` : l.join(", "), s = [r.doi ? `${r.doi} lớp đổi sĩ số` : "sĩ số không đổi"]; if (r.het.length) s.push(`vừa hết chỗ: ${ke(r.het)}`); if (r.mo.length) s.push(`có chỗ lại: ${ke(r.mo)}`); if (r.gio.length) s.push(`đổi giờ, tuần hoặc phòng: ${ke(r.gio)}`); if (r.gv.length) s.push(`đổi thầy cô: ${ke(r.gv)}`); if (r.bo.length) s.push(`không còn: ${ke(r.bo)}`); return s.join("; ");
}
function sachFile(x) {
  if (!x || !/^[\w ]{1,12}$/.test(x.ky) || !Array.isArray(x.lop) || (x.loai !== "frc" && x.loai !== "truong")) return null; const S = v => typeof v === "string" ? v.slice(0, 400) : "", N = v => Number.isFinite(v) ? v : 0;
  return { ky: String(x.ky), loai: x.loai, luc: N(x.luc), coGV: x.loai === "frc", coKhoa: !!x.coKhoa, tuanSua: N(x.tuanSua), mon: Object.fromEntries(Object.entries(x.mon || {}).filter(([k, v]) => Array.isArray(v)).map(([k, v]) => [k, [S(v[0]), S(v[1])]])), lop: x.lop.filter(Array.isArray).map(c => [...Array.from({ length: 10 }, (_, i) => S(c[i])), N(c[10]), N(c[11]), (Array.isArray(c[12]) ? c[12] : []).filter(b => Array.isArray(b) && MOI_THU.includes(b[0]) && N(b[1]) < N(b[2])).map(b => [b[0], N(b[1]), N(b[2]), S(b[3]).replace(/[^\d,-]/g, ""), S(b[4]), ...(b[5] ? [1] : [])]), N(c[13])]) };
}
async function napFile(ds) {
  const bao = baoLoi, noi = [], cuHon = []; let den = null, nhan = null;
  for (const f of ds) {
    bao(`Đang đọc ${f.name}…`);
    try {
      if (/\.json$/i.test(f.name)) { const j = JSON.parse(await f.text()); if (!j?.xepTKB || !Array.isArray(j.file)) throw new Error("đây không phải file lưu từ trang này"); for (const y of j.file) { const x = sachFile(y); if (!x) continue; const c = tep.nho.get(x.ky + ":" + x.loai); if (!c || c.luc < x.luc) await tep.ghi(x.ky + ":" + x.loai, x); } den = String(j.ky); nhan = { cd: j.cd, xem: typeof j.xem === "string" ? j.xem : null }; if (!dsKy().includes(den)) throw new Error("file lưu bị thiếu dữ liệu lớp"); continue; }
      if (typeof DecompressionStream !== "function") throw new Error("trình duyệt này cũ quá, cập nhật lên bản mới rồi thử lại"); const buf = await f.arrayBuffer(), K = await thoDoc.goi("doc", { buf }, null, [buf]);
      for (const { x, cu, boQua, luuDuoc } of await catKy(K, f.name)) { const ten = x.loai === "frc" ? "file FRC" : "file trường"; if (boQua) { cuHon.push(`${ten === "file FRC" ? "File FRC" : "File trường"} vừa thả (số lúc ${khi(x.luc)}) cũ hơn bản đang có (${khi(cu.luc)}) nên giữ bản đang có.`); den ??= x.ky; continue; } if (!luuDuoc) cuHon.push("Trình duyệt không cho lưu file, lần sau mở trang phải thả lại."); noi.push(`${ten} kỳ ${x.ky}`); if (!den || K.length === 1 || x.lop.length > (tep.nho.get(den + ":" + x.loai)?.lop.length || 0)) den = x.ky; }
    } catch (e) { return bao(`Chưa nạp được ${f.name}: ${e.message}.`); }
  }
  bao(""); if (!den) return; if ($("dNap").open) $("dNap").close(); const cu = LOP, cungKy = den === ky; moKy(den, nhan, false);
  if (cungKy && !nhan && cd.mon.length) { const L = lopCua(), s = soLop(cu, L); nhoCoLai(cu, L); await tinh([noi.length ? `Đã nạp ${noi.join(" và ")}: ${s}.` : "", ...cuHon].filter(Boolean).join(" ")); } else { await tinh(nhan ? `Đã mở file lưu của kỳ ${den}.` : [noi.length ? `Đã nạp ${noi.join(" và ")}.` : "", ...cuHon].filter(Boolean).join(" ")); if (cd.mon.length && !cungKy) datTab(RONG.matches ? "mon" : "lich"); }
  if (linkCho) hoiLink();
}
function moKy(k, nhan, tinhLuon = true) {                                    // chuyển sang kỳ k; kỳ mới thì giữ thứ tự ưu tiên, giờ bận và cách lọc của kỳ đang xem
  const truoc = ky && ky !== k ? cd : null; ky = k; kho.ghi("ky", k); napDL(); const s = nhan || kho.lay("cd:" + k);
  if (s?.cd) cd = sachCD(s.cd); else { cd = CD_GOC(); if (truoc) { cd.tieuChi = structuredClone(truoc.tieuChi); cd.ban = structuredClone(truoc.ban); cd.ql = truoc.ql.slice(); cd.boGhi = truoc.boGhi.slice(); } } if (!s?.cd && DL && !DL.lop.some(c => cd.ql.includes(c[8]))) cd.ql = [];
  xem = s?.xem ? { khoa: s.xem } : null; lichSu = []; moThe.clear(); { const l = kho.lay("colai:" + k); COLAI = Array.isArray(l) ? l.filter(m => /^\d{4,8}$/.test(m)).slice(0, 200) : []; } if (tinhLuon) return tinh();
}
$("dsKho").onclick = async e => { const k = e.target.dataset?.xoa; if (!k) return; await tep.xoa(k); $("dNap").close(); const con = dsKy(); if (con.includes(ky)) moKy(ky); else if (con.length) moKy(con[0]); else { ky = null; DL = null; NG = {}; kho.xoa("ky"); ve(); } tin("Đã xóa khỏi máy này. Cài đặt môn học vẫn giữ."); };

// ---------------------------------------------------------------- chia sẻ: link và file
const b64 = u8 => { let s = ""; for (let i = 0; i < u8.length; i += 8192) s += String.fromCharCode(...u8.subarray(i, i + 8192)); return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); };
const quaLuong = async (d, L) => new Uint8Array(await new Response(new Blob([d]).stream().pipeThrough(L)).arrayBuffer());
async function taoLink(du) { const c = structuredClone(cd); if (!du) { boHet(c); c.daDK = []; c.ghim = []; c.khung = {}; c.ban = []; c.daTich = []; c.cho = []; c.vanHet = {}; for (const m of c.mon) m.cho = []; c.banBe = []; c.tieuChi = c.tieuChi.filter(t => t.loai !== "chung"); } const d = await quaLuong(new TextEncoder().encode(JSON.stringify({ ky, cd: c, xem: du ? xem?.khoa : undefined })), new CompressionStream("deflate-raw")); return location.origin + location.pathname + "#c=" + b64(d); }
async function docLink() { const m = /^#c=([\w-]{8,60000})$/.exec(location.hash); if (!m) return null; try { const s = atob(m[1].replace(/-/g, "+").replace(/_/g, "/")), d = await quaLuong(Uint8Array.from(s, c => c.charCodeAt()), new DecompressionStream("deflate-raw")); if (d.length > 4e5) return null; const j = JSON.parse(new TextDecoder().decode(d)); return j?.cd ? { ky: String(j.ky || "").slice(0, 12), cd: sachCD(j.cd), xem: typeof j.xem === "string" ? j.xem : null } : null; } catch { return null; } }
function hoiLink() {
  const x = linkCho, ko = !dsKy().includes(x.ky), mota = `${x.cd.mon.length} môn, ${x.cd.tieuChi.filter(t => t.bat).length} tiêu chí`;
  if (ko) { $("choLink").hidden = false; $("choLink").innerHTML = `<b>Link này có sẵn cài đặt cho kỳ ${esc(x.ky)}: ${mota}.</b> Lấy TKB kỳ ${esc(x.ky)} là dùng được.`; if (DL) tin(`Link này là cài đặt cho kỳ ${x.ky}. Thêm TKB kỳ ${x.ky} để dùng.`); return; }
  const dung = () => { linkCho = null; history.replaceState(null, "", location.pathname); const cu = x.ky === ky && cd.mon.length ? JSON.stringify({ cd, xem: xem?.khoa }) : null; moKy(x.ky, x, false); if (cu) lichSu.push(cu); tinh("Đã dùng cài đặt trong link."); datTab(RONG.matches ? "mon" : "lich"); }, dangCo = (x.ky === ky ? cd : kho.lay("cd:" + x.ky)?.cd)?.mon?.length; if (!dangCo) return dung();
  const n = moHop("Dùng cài đặt trong link?", "", `<p>Link có cài đặt cho kỳ ${esc(x.ky)}: ${mota}. Bạn đang có sẵn ${dangCo} môn ở kỳ này, dùng link sẽ thay chỗ đó. Bấm Hoàn tác là lấy lại được.</p><div class="cuoi"><button class="chinh" data-xong>Dùng cài đặt trong link</button><button data-bo>Giữ của mình</button></div>`); n.onclick = e => { if (e.target.closest("[data-xong]")) { $("dSua").close(); dung(); } else if (e.target.closest("[data-bo]")) { linkCho = null; history.replaceState(null, "", location.pathname); $("dSua").close(); } };
}
$("bChia").onclick = () => { dongNoi(); $("dChia").showModal(); }; $("bDung").onclick = () => { dongNoi(); $("dDung").showModal(); }; $("bLinkBan").onclick = async e => { const b = e.currentTarget; chep(await taoLink(false), b); }; $("bLinkMinh").onclick = async e => { const b = e.currentTarget; chep(await taoLink(true), b); };
$("bMaBan").onclick = e => kq?.ok ? chep(xem.ds.map(maChinh).join("\n"), e.currentTarget) : tin("Chưa có TKB nào để lấy mã lớp."); $("bLuuFile").onclick = () => { taiVe(new Blob([JSON.stringify({ xepTKB: 1, ky, cd, xem: xem?.khoa, file: [NG.truong, NG.frc].filter(Boolean) })], { type: "application/json" }), `xep-tkb-${ky}.json`); };

// ---------------------------------------------------------------- đưa lịch sang Google Calendar
function moXuat() {
  dongNoi(); if (!kq?.ok) return;
  const B = xem.ds.flatMap(u => u.lop[0].flatMap(m => LOP[m].buoi.map((b, i) => ({ uid: `${ky}-${m}-${i}`, ten: tenMon(u.hp) + (u.phan === "chinh" ? "" : ` (${u.phan})`), moTa: [`Mã lớp ${m} (${LOP[m].loai})`, LOP[m].gv && `GV ${LOP[m].gv}`].filter(Boolean).join("\n"), phong: b.phong, d: b.d, s: b.s, e: b.e, tuan: dsTuan(b.tuan) })))).filter(b => b.tuan.length); if (!B.length) return tin("Các lớp đang chọn chưa có lịch.");
  const w0 = Math.min(...B.flatMap(b => b.tuan)), nho = kho.lay("tuan:" + ky), cu = nho && nho.tuan === w0 && /^\d{4}-\d\d-\d\d$/.test(nho.ngay) ? nho.ngay : "";
  const n = moHop("Đưa sang Google Calendar", "", `<label class="nhan" for="xNgay">Thứ Hai của tuần ${w0} là ngày nào?</label><input id="xNgay" type="date" value="${cu}"><small>File TKB chỉ ghi số tuần, không ghi ngày. Xem ở kế hoạch học tập của trường. Tuần ${w0} là tuần học đầu tiên trong lịch của bạn.</small><p id="xThu"></p><div class="cuoi"><button class="chinh" data-xong disabled>Tải file lịch</button></div><h3>Rồi làm tiếp</h3><ol class="buoc"><li>Mở <a href="https://calendar.google.com/calendar/u/0/r/settings/export" target="_blank" rel="noopener">trang Nhập của Google Calendar</a> trên máy tính.</li><li>Chọn file vừa tải, chọn lịch muốn thêm vào rồi bấm Nhập.</li></ol><p><small>Nên tạo một lịch riêng, ví dụ "TKB ${esc(ky)}", rồi nhập vào đó. Đổi lớp thì xóa lịch cũ và nhập lại.</small></p>`);
  const xem1 = () => { const v = $("xNgay").value, t = thuHaiCua(v), nut = n.querySelector("[data-xong]"); nut.disabled = !Number.isFinite(t); if (nut.disabled) { $("xThu").textContent = ""; return null; } const moc = { tuan: w0, ngay: new Date(t).toISOString().slice(0, 10) }, l = B.flatMap(b => b.tuan.map(w => ({ b, t: ngayHoc(moc, w, b.d) + b.s * 6e4 }))).sort((a, b) => a.t - b.t), chu = x => { const d = new Date(x.t); return `${x.b.ten}, ${x.b.d === 8 ? "Chủ nhật" : "thứ " + x.b.d} ngày ${d.getUTCDate()}/${d.getUTCMonth() + 1}/${d.getUTCFullYear()} lúc ${gio(x.b.s)}`; }; $("xThu").textContent = `${new Date(Date.parse(v + "T00:00:00Z")).getUTCDay() === 1 ? "" : `Ngày bạn chọn không phải thứ Hai, trang tính theo tuần chứa ngày đó. `}Buổi đầu tiên: ${chu(l[0])}. Buổi cuối: ${chu(l.at(-1))}.`; return moc; };
  $("xNgay").oninput = xem1; xem1();
  n.onclick = e => { if (!e.target.closest("[data-xong]")) return; const moc = xem1(); if (!moc) return; kho.ghi("tuan:" + ky, moc); taiVe(new Blob([taoICS({ ten: `TKB ${ky}`, buoi: B, moc })], { type: "text/calendar" }), `tkb-${ky}.ics`); };
}
$("bXuat").onclick = moXuat;

// ---------------------------------------------------------------- thao tác chung
function taiVe(blob, ten) { const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = ten; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); }
function chuyen(x) { if (!x) return; xem = x; ganXem(); csTruoc = null; vuaDoi = new Set(); tin(""); luu(); ve(); tinhDuPhong(); }
async function chep(t, b) { try { await navigator.clipboard.writeText(t); if (!b || b.dataset.cho) return; const cu = b.textContent; b.dataset.cho = 1; b.textContent = "Đã chép"; setTimeout(() => { b.textContent = cu; delete b.dataset.cho; }, 1100); } catch { tin(t.length > 200 ? "Trình duyệt không cho chép. Dùng Lưu ra file." : `Trình duyệt không cho chép: ${t.replace(/\n/g, ", ")}`); } }
// The three steps share the left column. A narrow screen shows one thing at a time, so the timetable is a step of its own there
const datTab = t => { if (!["mon", "uu", "dk", "lich"].includes(t) || (t === "lich" && RONG.matches)) t = "mon"; document.body.dataset.buoc = t; for (const b of document.querySelectorAll("#buoc button")) b.setAttribute("aria-current", b.dataset.tab === t ? "step" : "false"); kho.ghi("buoc", t); if (!RONG.matches) { scrollTo(0, 0); if (kq?.ok) veLich(); if (DL) veLuuY(); } };
let lucBam = -1e9; document.addEventListener("click", e => {
  const dl = e.target.closest("[data-datlai]"); if (dl) { e.preventDefault(); return datLai(dl.dataset.datlai); }         // nút nằm trong tên mục: không để mục đóng mở theo
  const m = e.target.closest("[data-chep]"); if (m) return chep(m.dataset.chep, m); const d = e.target.closest("[data-dong]"); if (d) return d.closest("dialog")?.close() ?? dongNoi(); if (e.target.matches("dialog")) return e.target.close(); const t = e.target.closest("button[data-tab]"); if (t) { datTab(t.dataset.tab); if (cot.an === "ben") datCot(""); if (t.closest("#trong")) $("oTim").focus(); return; } if (e.target.closest("[data-bo-mon]")) return moBo(); if (e.target.closest("[data-nap]")) return moNap(); if (e.target.closest("[data-nhapdk]")) return moNhapDK(); if (e.target.closest("[data-xuat]")) return moXuat();
  const o = e.target.closest("[data-o]"); if (o && !toBan) return moTheLop(o);
  const v = e.target.closest("[data-viec],[data-lam][data-ma]"); if (!v || e.timeStamp - lucBam < 450) return; lucBam = e.timeStamp; dongNoi();               // chặn bấm đúp trúng luôn lớp vừa trồi lên
  if (v.dataset.lam) return ({ xong: dangKyLop, van: vanHetLop, thoi: thoiChoMa })[v.dataset.lam](v.dataset.ma);
  const u = xem.ds.find(x => x.comp === v.closest("[data-comp]").dataset.comp), k = maChinh(u); if (v.dataset.viec === "doi") return moDoi(u);
  if (v.dataset.viec === "botich") return doi(c => boDK(c, k), `Bỏ tích ${tenComp(u.comp)}.`); if (v.dataset.viec === "xong") return dangKyLop(k); if (v.dataset.viec === "van") return vanHetLop(k);
  if (v.dataset.viec === "het" || v.dataset.viec === "thoi") hetChoLop(u); if (v.dataset.viec === "boxong") doi(c => boDK(c, k), `Bỏ dấu đã đăng ký của ${tenComp(u.comp)}.`);
});
$("tin").onclick = () => tin(""); $("bChep").onclick = e => chep(thuTuDK(xem.ds.filter(u => !dangCho(u))).flatMap(u => u.lop[0].slice().reverse()).join("\n"), e.currentTarget); $("nguon").onclick = moNap;
function hoanTac() { const s = lichSu.pop(); if (!s) return; const x = JSON.parse(s); cd = sachCD(x.cd); xem = xem?.ds ? Object.assign(xem, { khoa: x.xem }) : { khoa: x.xem }; return tinh("Đã hoàn tác."); } $("bHoan").onclick = hoanTac;

// ---------------------------------------------------------------- hai cột trên màn hình rộng: kéo vạch để chỉnh độ rộng, ẩn bớt cột. Nhớ trên máy này, không theo link hay file lưu
const COT = { rong: 400, it: 340, lich: 520 }, cot = { an: "", w: 0 };                       // an: the hidden column, "ben" or "lich"
{ const x = kho.lay("cot"), w = typeof x?.w === "number" ? x.w : x?.w?.tc; if (x?.an === "ben" || x?.an === "lich") cot.an = x.an; if (w >= COT.it && w < 4000) cot.w = w; }
// Chưa xếp được lịch thì lời giải thích nằm ở cột lịch, nên lúc đó cột lịch luôn hiện
const cotAn = () => !RONG.matches || (cot.an === "lich" && !kq?.ok) ? "" : cot.an;
function xepCot() { const an = cotAn(), h = $("hai"); $("ben").hidden = an === "ben"; $("lich").hidden = an === "lich"; h.querySelector(".vach").hidden = !!an; for (const b of h.querySelectorAll(".dai")) b.hidden = b.dataset.hien !== an; h.style.setProperty("--w", (cot.w || COT.rong) + "px"); document.body.style.setProperty("--trai", !DL || !RONG.matches || an === "lich" ? "0px" : an ? "42px" : $("ben").offsetWidth + "px"); }
function datCot(an) { cot.an = an; kho.ghi("cot", cot); xepCot(); if (kq?.ok) veLich(); }
$("hai").addEventListener("click", e => { const b = e.target.closest("[data-an],[data-hien]"); if (!b) return; const { an, hien } = b.dataset; datCot(an || ""); document.querySelector(an ? `[data-hien=${an}]` : `[data-an=${hien}]`).focus({ preventScroll: true }); });
{ const v = document.querySelector(".vach"); let keo = null, hen = 0;
  const goc = x => ({ x, w: $("ben").offsetWidth, max: $("hai").offsetWidth - COT.lich }), datRong = (g, w) => { cot.w = Math.round(Math.max(COT.it, Math.min(g.max, w))); xepCot(); cancelAnimationFrame(hen); hen = requestAnimationFrame(() => { if (kq?.ok) veLich(); }); };
  v.onpointerdown = e => { if (e.button || e.target.closest("button")) return; v.setPointerCapture(e.pointerId); keo = goc(e.clientX); v.classList.add("keo"); }; v.onpointermove = e => { if (keo && e.clientX !== keo.x) datRong(keo, keo.w + e.clientX - keo.x); }; v.onpointerup = v.onpointercancel = () => { if (!keo) return; keo = null; v.classList.remove("keo"); kho.ghi("cot", cot); };
  const veGoc = () => { cot.w = 0; kho.ghi("cot", cot); xepCot(); if (kq?.ok) veLich(); }; v.ondblclick = e => { if (!e.target.closest("button")) veGoc(); };
  v.onkeydown = e => { if (e.target !== v) return; const d = { ArrowLeft: -20, ArrowRight: 20 }[e.key]; if (e.key === "Enter") veGoc(); else if (d) { const g = goc(0); datRong(g, g.w + d); kho.ghi("cot", cot); } else return; e.preventDefault(); }; }
RONG.onchange = () => { if (RONG.matches && document.body.dataset.buoc === "lich") datTab("mon"); xepCot(); if (kq?.ok) veLich(); if (DL) veLuuY(); };
let henVe = 0; addEventListener("resize", () => { clearTimeout(henVe); henVe = setTimeout(() => { xepCot(); if (kq?.ok) veLich(); }, 120); });
document.addEventListener("change", e => { if (e.target.matches(".gio")) { const p = phutTu(e.target.value); if (p >= 0) e.target.value = gio(p); } });
$("sTKB").onchange = e => chuyen(dsTKB.find(x => x.ma === e.target.value)); $("bTruoc").onclick = () => chuyen(dsTKB[dsTKB.indexOf(xem) - 1]); $("bSau").onclick = () => chuyen(dsTKB[dsTKB.indexOf(xem) + 1]); $("sKy").onchange = e => moKy(e.target.value);
document.querySelectorAll(".oFile").forEach(o => o.onchange = e => { const l = [...e.target.files]; e.target.value = ""; if (l.length) napFile(l); });
const coFile = e => [...e.dataTransfer?.types || []].includes("Files"); addEventListener("dragover", e => { if (!coFile(e)) return; e.preventDefault(); document.body.classList.add("keoFile"); if (DL && !$("dNap").open) { document.querySelectorAll("dialog[open]").forEach(d => d.close()); moNap(); } }); addEventListener("dragleave", e => { if (!e.relatedTarget) document.body.classList.remove("keoFile"); });
addEventListener("drop", e => { if (!coFile(e)) return; e.preventDefault(); document.body.classList.remove("keoFile"); const l = [...e.dataTransfer.files]; if (l.length) napFile(l); }); addEventListener("paste", e => { const l = [...e.clipboardData?.files || []]; if (l.length && !(e.target.matches?.("textarea") && e.clipboardData.types.includes("text/plain"))) { e.preventDefault(); napFile(l); } });

// ---------------------------------------------------------------- màn hình đăng ký nhanh (nhanh.js)
const NHANH = dungNhanh({
  el: $("nhanh"), esc, gio, tenMon, tenComp, khiNao, chiTiet, maChinh, chinh, nhomDK, daTich, chuDuPhong, baoLop, hetChoLop, dangCho, duocCho, choTiep, vanHetLop, ghiDK, baoHet, nutMa, doi, hoanTac, veHong, apDungSoMoi, mauCua,
  get cd() { return cd; }, get kq() { return kq; }, get xem() { return xem; }, get LOP() { return LOP; }, get ky() { return ky; }, get DP() { return DP; }, get coSoMoi() { return soMoiCho; }, get lichSu() { return lichSu.length; },
  xongThat, layGio: () => { const t = kho.lay("mo:" + ky); return Number.isFinite(t) ? t : null; }, ghiGio: t => { t ? kho.ghi("mo:" + ky, t) : kho.xoa("mo:" + ky); veDem(); },
  khiDong: () => { ve(); if (soMoiCho) apDungSoMoi(); }
});
$("bNhanh").onclick = () => { if (kq?.ok) { tin(""); NHANH.moRa(); } };
const veDem = () => { const t = kho.lay("mo:" + ky), c = Number.isFinite(t) ? chuDem(t - Date.now()) : ""; $("demNho").textContent = c ? `mở sau ${c}` : ""; };

// ---------------------------------------------------------------- mở trang
(async () => {
  await tep.tatCa(); linkCho = await docLink(); addEventListener("hashchange", async () => { linkCho = await docLink(); if (linkCho) hoiLink(); }); const l = dsKy(), k = kho.lay("ky"); datTab(kho.lay("buoc")); xepCot();
  if (l.length) { await moKy(l.includes(k) ? k : l[0]); } else ve(); if (linkCho) hoiLink(); veDem(); setInterval(() => { if (DL) veNguon(); veDem(); }, 30000); setInterval(hoiDinhKy, 5000); document.addEventListener("visibilitychange", hoiDinhKy); hoiDinhKy(); document.fonts?.ready.then(() => { if (kq?.ok) veLich(); });
  if ("serviceWorker" in navigator && location.protocol === "https:") navigator.serviceWorker.register("sw.js").catch(() => {});
})();
window.TRANG = { get dangTinh() { return thoChinh.cho.size > 0; }, get cd() { return cd; }, get kq() { return kq; }, get xem() { return xem; }, get ds() { return dsTKB; }, get LOP() { return LOP; }, get ky() { return ky; }, get DL() { return DL; }, get nhip() { return NHIP; }, get duPhong() { return DP; }, get nguon() { return nguon; }, napFile, taoLink, capNhat, dungSoMoi };
}
