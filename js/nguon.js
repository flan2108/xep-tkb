// Where timetables come from when the user gives a link instead of a file.
//   - Google Sheets (FRC): any page may read it, so the browser downloads it directly.
//   - The school's SharePoint file: needs the user's own HUST sign-in, so the small Chrome extension in tien-ich/ downloads it.
// This file only downloads. Parsing, saving and showing stay in du-lieu.js and app.js.
"use strict";

const NGUON = (() => {
  // Google link -> address that returns the sheet as CSV, or null when it is not such a link
  function diaChiSheet(link) {
    const id = /^https:\/\/(?:docs|drive)\.google\.com\/(?:[^?#]*\/)?d\/([\w-]{20,})/.exec(String(link).trim())?.[1];
    if (!id) return null;
    const gid = /[#?&]gid=(\d+)/.exec(link)?.[1];
    return `https://docs.google.com/spreadsheets/d/${id}/gviz/tq?tqx=out:csv${gid ? "&gid=" + gid : ""}`;
  }

  // The extension accepts exactly this kind of link, see tien-ich/nen.js
  const laLinkTruong = link => /^https:\/\/husteduvn-my\.sharepoint\.com\/:x:\/[^\s"'<>]+$/.test(String(link).trim());

  // Short fingerprint to tell whether the sheet changed since last time
  function dauVet(chu) {
    let h = 5381;
    for (let i = 0; i < chu.length; i++) h = (h * 33 ^ chu.charCodeAt(i)) >>> 0;
    return chu.length + "-" + h.toString(36);
  }

  async function taiSheet(link) {
    const url = diaChiSheet(link);
    if (!url) throw new Error("đây không phải link Google Sheets");
    let r;
    try {
      r = await fetch(url, { credentials: "omit", cache: "no-store" });
    } catch {
      throw new Error(navigator.onLine === false ? "máy đang mất mạng" : "không đọc được, kiểm tra link có mở cho mọi người xem không");
    }
    if (!r.ok) throw new Error(`Google trả lời lỗi ${r.status}`);
    const chu = await r.text();
    return { chu, dau: dauVet(chu) };
  }

  // ---- extension: talk through window.postMessage to tien-ich/cau-noi.js
  let dem = 0;
  function hoiTienIch(viec, link, cho) {
    return new Promise((xong, sai) => {
      const id = `${Date.now()}-${++dem}`;
      const nghe = e => {
        if (e.source !== window || e.origin !== location.origin || e.data?.xepTKB !== "dap" || e.data.id !== id) return;
        dong();
        e.data.loi ? sai(Object.assign(new Error(e.data.loi), { ma: e.data.ma })) : xong(e.data.kq);
      };
      const hen = setTimeout(() => { dong(); sai(Object.assign(new Error("tiện ích không trả lời, tải lại trang rồi thử lại"), { ma: "cham" })); }, cho);
      const dong = () => { clearTimeout(hen); removeEventListener("message", nghe); };
      addEventListener("message", nghe);
      window.postMessage({ xepTKB: "hoi", id, viec, link }, location.origin);
    });
  }

  // Version of the installed extension, or null
  const coTienIch = () => hoiTienIch("chao", "", 2000).then(k => k.ban, () => null);

  // cu: fingerprint of the copy we already have. Returns null when the school has not saved a new one.
  async function taiTruong(link, cu) {
    if (!await coTienIch()) throw Object.assign(new Error("chưa cài tiện ích Chrome"), { ma: "im" });
    const { dau } = await hoiTienIch("xem", link, 20000);
    if (dau && dau === cu) return null;
    const { b64, dau: moi } = await hoiTienIch("tai", link, 90000);
    const s = atob(b64), u8 = new Uint8Array(s.length);
    for (let i = 0; i < s.length; i++) u8[i] = s.charCodeAt(i);
    if (u8[0] !== 0x50 || u8[1] !== 0x4B) throw Object.assign(new Error("trường không trả về file Excel"), { ma: "dang-nhap" });
    return { buf: u8.buffer, dau: moi || dau };
  }

  return { diaChiSheet, laLinkTruong, taiSheet, taiTruong, coTienIch };
})();
