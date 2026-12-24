// Chạy nền: đọc file và tính TKB, để trang không bị đứng.
"use strict";
importScripts("du-lieu.js" + location.search, "giai.js" + location.search);
onmessage = async e => {
  const { id, viec } = e.data;
  try {
    if (viec === "doc") postMessage({ id, kq: chuanHoa(await docXlsx(e.data.buf)) });
    if (viec === "giai") postMessage({ id, kq: traLoi(e.data) });
    if (viec === "thu") { e.data.ds.forEach((cd, i) => postMessage({ id, i, kq: traLoi({ lop: e.data.lop, cd, tuy: { toiDa: 1, ms: 700, msCuoi: 700 }, gon: true }) })); postMessage({ id, kq: true }); }
  } catch (loi) { postMessage({ id, loi: loi.message }); }
};
