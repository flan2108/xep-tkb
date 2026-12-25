// Chạy nền: đọc file và tính TKB, để trang không bị đứng.
"use strict";
importScripts("du-lieu.js" + location.search, "giai.js" + location.search);
onmessage = async e => {
  const { id, viec } = e.data;
  try {
    if (viec === "doc") postMessage({ id, kq: chuanHoa(await docXlsx(e.data.buf)) });
    if (viec === "csv") postMessage({ id, kq: chuanHoa(docCSV(e.data.chu)) });
    if (viec === "giai") postMessage({ id, kq: traLoi(e.data) });
    if (viec === "duphong") { for (let i = 0; i < e.data.ds.length; i++) postMessage({ id, i, kq: duPhong(e.data, e.data.ds[i]) }); postMessage({ id, kq: true }); }
    if (viec === "thu") { e.data.ds.forEach((cd, i) => postMessage({ id, i, kq: traLoi({ lop: e.data.lop, cd, tuy: { toiDa: 1, ms: [150, 400, 400] }, gon: true }) })); postMessage({ id, kq: true }); }
  } catch (loi) { postMessage({ id, loi: loi.message }); }
};
