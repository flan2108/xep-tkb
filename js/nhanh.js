// Fast registration screen: one big class code at a time, already copied, driven by the keyboard.
// It never touches the school's registration site. The student pastes the code there, ticks the row, and comes back.
// Everything it needs from the page arrives through `A`, see the call in app.js.
"use strict";

// "2 ngày 04:05:12" while waiting, "" once the time has passed
function chuDem(ms) {
  if (!(ms > 0)) return "";
  const s = Math.ceil(ms / 1000), n = Math.floor(s / 86400), p = x => String(x).padStart(2, "0");
  return `${n ? n + " ngày " : ""}${p(Math.floor(s % 86400 / 3600))}:${p(Math.floor(s % 3600 / 60))}:${p(s % 60)}`;
}

function dungNhanh(A) {
  const el = A.el, { esc } = A;
  let mo = false, hien = null, buoc = "tich", ban = false, vuaChep = "", loiChep = false, boQua = new Set(), hong = new Set(), tinMoi = "", coLai = [], suaGio = false, lech = 0, dem = 0;

  // ---- what is left to do
  const nhom = () => A.kq?.ok ? A.nhomDK(A.xem.ds.filter(u => !A.xongThat(u))) : [];
  const chuaTich = () => nhom().flatMap(g => g.ds).filter(u => !A.daTich(u));
  const conLai = () => { const l = chuaTich().filter(u => !A.dangCho(u)); return [...l.filter(u => !boQua.has(u.comp)), ...l.filter(u => boQua.has(u.comp))]; };
  const dangDoi = () => chuaTich().filter(A.dangCho);           // full classes the student is waiting for, they never hold up the others
  const daTich = () => nhom().flatMap(g => g.ds).filter(A.daTich);
  const nay = () => { const l = [...conLai(), ...dangDoi()]; return l.find(u => u.comp === hien) || l[0]; };

  async function chep(ma) {
    try { await navigator.clipboard.writeText(ma); vuaChep = ma; loiChep = false; } catch { vuaChep = ""; loiChep = true; }
  }
  // Copies the code now on screen unless it is already in the clipboard
  async function chepNay() {
    const u = buoc === "tich" && A.kq?.ok && nay();
    if (u && vuaChep !== A.maChinh(u)) await chep(A.maChinh(u));
    ve();
  }

  // ---- actions
  async function lam(f) {
    if (ban) return;
    ban = true;
    try { await f(); } finally { ban = false; }
    if (mo) await chepNay();
  }
  const tich = () => lam(async () => {
    const u = nay(); if (!u) return;
    const l = conLai(), sau = l[l.indexOf(u) + 1] || l.find(x => x !== u);
    if (sau) await chep(A.maChinh(sau));                       // copy first, the recalculation cannot change the next class
    hien = sau?.comp || null; boQua.delete(u.comp);
    await A.doi(c => { for (const m of u.lop[0]) if (!c.daTich.includes(m)) c.daTich.push(m); }, `Đã tích ${A.tenComp(u.comp)}.`);
    if (!conLai().length) { buoc = "gui"; hong.clear(); }
  });
  const hetCho = () => lam(async () => {
    const u = nay(); if (!u) return;
    if (!A.dangCho(u) && A.duocCho(u)) {                       // full again: it goes back to the waiting ones
      const sau = conLai().find(x => x !== u); if (sau) await chep(A.maChinh(sau));
      hien = sau?.comp || null; await A.vanHetLop(A.maChinh(u));
      if (!conLai().length && daTich().length) { buoc = "gui"; hong.clear(); }
      return;
    }
    const thay = A.DP.get(u.comp)?.[0];
    if (thay?.ma) await chep(thay.ma);                         // the backup was worked out beforehand
    hien = thay?.comp || u.comp;
    await A.hetChoLop(u);
  });
  const deSau = () => lam(async () => {
    const u = nay(), l = conLai(); if (!u || l.length < 2) return;
    boQua.delete(u.comp); boQua.add(u.comp); hien = l.find(x => x !== u && !boQua.has(x.comp))?.comp || l.find(x => x !== u).comp;
  });
  const chepLai = () => lam(async () => { const u = nay(); if (u) await chep(A.maChinh(u)); });
  const lui = () => lam(async () => { if (A.lichSu) { buoc = "tich"; await A.hoanTac(); } });
  const sangGui = () => { if (daTich().length) { buoc = "gui"; hong.clear(); ve(); } };
  const veTich = () => { buoc = "tich"; chepNay(); };
  const xongDot = () => lam(async () => {
    const l = daTich(), het = l.filter(u => hong.has(u.comp));
    buoc = "tich"; hien = het[0]?.comp || null; hong.clear();
    await A.doi(c => {
      c.daTich = [];
      for (const u of l) if (het.includes(u)) A.baoHet(c, u); else A.ghiDK(c, A.maChinh(u));
    }, het.length ? `Đăng ký được ${l.length - het.length} lớp, ${het.length} lớp hết chỗ.` : `Đã đăng ký ${l.length} lớp.`);
    if (!conLai().some(u => u.comp === hien)) hien = null;     // it went back to waiting, so go on with the classes that have seats
  });

  // ---- opening time and countdown
  const gioThat = () => Date.now() + lech;
  async function doLech() {                                     // compare this computer's clock with the web server's
    try {
      const t0 = Date.now(), r = await fetch(location.pathname, { method: "HEAD", cache: "no-store" }), t1 = Date.now(), d = Date.parse(r.headers.get("date"));
      const x = d + 500 - (t0 + t1) / 2;
      lech = Number.isFinite(x) && Math.abs(x) > 2000 ? x : 0;
    } catch { lech = 0; }
  }
  const pad = n => String(n).padStart(2, "0"), oGio = t => { const d = new Date(t); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`; };
  function veDem() {
    const o = el.querySelector(".dem"), t = A.layGio(); if (!o || suaGio) return;
    if (!t) { o.innerHTML = `<button data-v="gio">Đặt giờ mở để đếm ngược</button>`; return; }
    const d = new Date(t), luc = `${pad(d.getHours())}:${pad(d.getMinutes())} ngày ${d.getDate()}/${d.getMonth() + 1}`, c = chuDem(t - gioThat());
    o.innerHTML = `<span>${c ? `Mở lúc ${luc}, còn` : `Mở từ ${luc}`}</span><b>${c || "Đang mở"}</b><button data-v="gio">Đổi giờ</button>${lech ? `<small>Đồng hồ máy bạn ${lech > 0 ? "chậm" : "nhanh"} ${Math.round(Math.abs(lech) / 1000)} giây, đã tính bù.</small>` : ""}`;
  }

  // ---- drawing
  const nut = (v, chu, phim, lop = "") => `<button data-v="${v}" class="${lop}">${chu}<kbd>${phim}</kbd></button>`;
  function bang() {
    if (!A.kq?.ok) return `<div class="khung"><div class="hong"></div><div class="phim">${nut("lui", "Hoàn tác", "Z")}</div></div>`;
    const l = conLai(), t = daTich(), u = nay();
    const xau = t.filter(x => hong.has(x.comp)), doi = xau.filter(A.choTiep).length, chuXong = [xau.length > doi ? `tìm lớp thay cho ${xau.length - doi} lớp` : "", doi ? `chờ tiếp ${doi} lớp` : ""].filter(Boolean).join(", ");
    if (buoc === "gui" && t.length) return `<div class="khung gui">
      <h2>Giờ thì gửi đăng ký</h2>
      <ol><li>Sang trang của trường, xem đã tích đủ ${t.length} lớp chưa.</li><li>Bấm "Xác nhận đăng ký", gõ mã 6 số trong Google Authenticator.</li><li>Quay lại đây, lớp nào trường báo hết chỗ thì bấm vào lớp đó.</li></ol>
      <ul>${t.map(x => `<li><button data-kq="${esc(x.comp)}" aria-pressed="${hong.has(x.comp)}"><b>${esc(A.maChinh(x))}</b><span>${esc(A.tenComp(x.comp))}</span><em>${hong.has(x.comp) ? "Hết chỗ" : "Thành công"}</em></button></li>`).join("")}</ul>
      <div class="phim">${nut("xong", chuXong ? `Xong, ${chuXong}` : "Trường báo thành công hết", "Enter", "to")}${l.length ? nut("ve", "Tích thêm lớp khác", "Esc") : nut("lui", "Hoàn tác", "Z")}</div></div>`;
    if (!u) return `<div class="khung gui"><h2>Đã đăng ký đủ ${A.xem.ds.length} lớp</h2><p>Vào mục lớp đã đăng ký trên trang của trường kiểm tra lại một lần cho chắc.</p><div class="phim">${nut("dong", "Về trang chính", "Esc", "to")}${nut("lui", "Hoàn tác", "Z")}</div></div>`;
    const ma = A.maChinh(u), bao = `<div class="bao">${vuaChep !== ma && loiChep ? '<span class="baodo">Chưa chép được mã này, bấm C để chép</span>' : ""}${A.baoLop(u)}</div>`;
    if (A.dangCho(u)) return `<div class="khung">
      <p class="tt">${l.length ? "" : "Các lớp còn chỗ xong rồi. "}Lớp này đang chờ chỗ. ${vuaChep === ma ? "Đã chép mã." : ""}</p>
      <div class="giua"><h2>${esc(A.tenMon(u.hp))}</h2><button class="so" data-v="chep" title="Bấm để chép">${esc(ma)}</button>${bao}
        <p>${esc(A.chinh(u).loai)}. ${esc(A.chiTiet(u))}</p>
        <p class="nhat">Dán mã vào ô tìm của trường để xem số chỗ. Có người hủy thì tích ngay, rồi bấm Enter ở đây.</p>
        <p class="dp" data-dp="${esc(u.comp)}" data-gon="2">${A.chuDuPhong(u.comp, 2)}</p></div>
      <div class="phim">${nut("tich", "Đã tích", "Enter", "to")}${nut("het", "Thôi chờ", "X")}${nut("chep", "Chép lại", "C")}${nut("lui", "Hoàn tác", "Z")}</div></div>`;
    const cungMon = A.xem.ds.some(x => x.hp === u.hp && x !== u && x.phan === "chinh"), loai = A.chinh(u).loai;
    return `<div class="khung">
      <p class="tt">Lớp ${t.length + 1} trong ${t.length + l.length}. ${vuaChep === ma ? "Đã chép mã, chỉ việc dán." : ""}</p>
      <div class="giua"><h2>${esc(A.tenMon(u.hp))}</h2><button class="so" data-v="chep" title="Bấm để chép">${esc(ma)}</button>${bao}
        <p>${esc(loai)}${u.phan !== "chinh" && cungMon ? ", tích lớp này trước lớp chính" : ""}. ${esc(A.chiTiet(u))}</p>
        <p class="nhat">Dán vào ô tìm mã lớp của trường, bấm Enter, rồi tích ô đầu dòng.</p>
        <p class="dp" data-dp="${esc(u.comp)}" data-gon="2">${A.chuDuPhong(u.comp, 2)}</p></div>
      <div class="phim">${nut("tich", "Đã tích", "Enter", "to")}${nut("het", A.duocCho(u) ? "Vẫn hết chỗ" : "Hết chỗ", "X")}${nut("chep", "Chép lại", "C")}${l.length > 1 ? nut("sau", "Để sau", "S") : ""}${nut("lui", "Hoàn tác", "Z")}</div></div>`;
  }
  function danhSach() {
    const u = buoc === "tich" && A.kq?.ok ? nay() : null, t = daTich().length;
    const dong = x => `<li class="${A.daTich(x) ? "tich" : ""}${x === u ? " nay" : ""}"><button data-hien="${esc(x.comp)}"${A.daTich(x) ? " disabled" : ""}><b>${esc(A.maChinh(x))}</b><span>${esc(A.chinh(x).loai)}${A.daTich(x) ? ", đã tích" : A.dangCho(x) ? ", đang chờ chỗ" : boQua.has(x.comp) ? ", để sau" : `, còn ${A.chinh(x).con}`}</span></button>${A.daTich(x) ? "" : `<small data-dp="${esc(x.comp)}" data-gon="1">${A.chuDuPhong(x.comp, 1)}</small>`}</li>`;
    const khoi = loc => { const l = nhom().map(g => ({ ...g, ds: g.ds.filter(loc) })).filter(g => g.ds.length); return l.length ? `<ol>${l.map(g => `<li style="--h:${A.mauCua(g.hp)}"><h4>${esc(A.tenMon(g.hp))}</h4><ul>${g.ds.map(dong).join("")}</ul></li>`).join("")}</ol>` : ""; }, a = khoi(x => !A.dangCho(x)), b = khoi(A.dangCho);
    return `${a ? `<h3>Tích hết rồi gửi một lần</h3>${a}` : ""}${b ? `<h3 class="muccho">Đang chờ chỗ</h3>${b}` : ""}${t && buoc !== "gui" ? `<button class="gui" data-v="gui">Gửi luôn ${t} lớp đã tích</button>` : ""}`;
  }
  function ve() {
    if (!mo) return;
    const u = A.kq?.ok && nay(), mau = !A.kq?.ok ? 30 : buoc === "gui" && daTich().length ? 90 : u ? A.mauCua(u.hp) : 150;      // the screen takes the colour of the class, so moving on to the next one is hard to miss
    el.innerHTML = `<div class="tren"><h1>Đăng ký nhanh</h1><div class="dem">${suaGio ? `<form><label for="nGio">Giờ mở đăng ký</label><input id="nGio" type="datetime-local" value="${A.layGio() ? oGio(A.layGio()) : ""}"><button>Lưu</button></form>` : ""}</div>${tinMoi ? `<p class="somoi">${coLai.length ? `Lớp bạn chờ có chỗ lại: ${coLai.slice(0, 4).map(A.nutMa).join(", ")}. ` : ""}${esc(tinMoi)} <button data-v="somoi">Dùng số mới<kbd>N</kbd></button></p>` : ""}<button data-v="dong">Đóng</button></div><main style="--h:${mau}">${bang()}</main><aside>${A.kq?.ok ? danhSach() : ""}</aside>`;
    veDem();
    const h = el.querySelector(".hong"); if (h) A.veHong(h);
    if (!el.contains(document.activeElement)) el.focus({ preventScroll: true });
  }

  // ---- input
  const VIEC = { tich, het: hetCho, chep: chepLai, sau: deSau, lui, gui: sangGui, ve: veTich, xong: xongDot, dong, gio: () => { suaGio = true; ve(); el.querySelector("#nGio").focus(); }, somoi: () => lam(async () => { tinMoi = ""; await A.apDungSoMoi(); }) };
  el.addEventListener("click", e => {
    const b = e.target.closest("button"); if (!b) return;
    if (b.dataset.v) { e.preventDefault(); return VIEC[b.dataset.v](); }
    if (b.dataset.chep) { vuaChep = b.dataset.chep; setTimeout(ve, 1200); return; }        // copied by the page's own handler
    if (b.dataset.hien) { hien = b.dataset.hien; boQua.delete(hien); buoc = "tich"; return chepNay(); }
    if (b.dataset.kq) { const k = b.dataset.kq; hong.has(k) ? hong.delete(k) : hong.add(k); ve(); }
  });
  el.addEventListener("submit", e => { e.preventDefault(); const t = new Date(el.querySelector("#nGio").value).getTime(); suaGio = false; A.ghiGio(Number.isFinite(t) ? t : null); ve(); });
  document.addEventListener("keydown", e => {
    if (!mo || e.altKey || e.metaKey || document.querySelector("dialog[open]")) return;
    if (e.target.matches?.("input,textarea,select")) { if (e.key === "Escape") { suaGio = false; ve(); } return; }
    const k = e.key.toLowerCase(), gui = buoc === "gui" && daTich().length > 0;
    if (e.ctrlKey && k !== "z") return;
    const v = k === "escape" ? gui && conLai().length ? "ve" : "dong" : k === "z" ? "lui" : k === "n" && tinMoi ? "somoi" : !A.kq?.ok ? null : k === "enter" ? gui ? "xong" : nay() ? "tich" : "dong" : gui || !nay() ? null : { x: "het", c: "chep", s: "sau" }[k];
    if (!v) return;
    e.preventDefault(); if (!e.repeat) VIEC[v]();
  }, true);

  // The page underneath stays drawn but must not take the keyboard
  const che = bat => { document.body.classList.toggle("nhanh", bat); document.querySelectorAll("body > main, body > header").forEach(x => x.inert = bat); };
  function dong() { mo = false; el.hidden = true; el.innerHTML = ""; che(false); clearInterval(dem); tinMoi = ""; A.khiDong(); }
  return {
    get mo() { return mo; }, ve,
    soMoi(chu, cho = []) { tinMoi = `Có số mới: ${chu}.`; coLai = cho; ve(); },
    moRa() {
      mo = true; hien = null; buoc = "tich"; boQua = new Set(); hong = new Set(); vuaChep = ""; suaGio = false; el.hidden = false; che(true);
      if (!conLai().length && daTich().length) buoc = "gui";
      ve(); chepNay(); dem = setInterval(veDem, 250); doLech().then(veDem);
    }
  };
}
