// Downloads the school's timetable workbook with the HUST sign-in already present in Chrome.
// It only ever reads: HEAD or GET on one SharePoint link that the user pasted into the Xếp TKB page.
"use strict";

const TRANG = "https://flan2108.github.io/xep-tkb/";
const LINK = /^https:\/\/husteduvn-my\.sharepoint\.com\/:x:\/[^\s"'<>]+$/;
const TOI_DA = 30 * 1024 * 1024;

function diaChi(link) {
  if (typeof link !== "string" || !LINK.test(link)) throw loi("link", "link này không phải file Excel trên SharePoint của trường");
  const u = new URL(link);
  if (!u.pathname.startsWith("/:x:/")) throw loi("link", "link này không phải file Excel trên SharePoint của trường");   // "/:x:/../..." would lead elsewhere
  u.hash = "";
  u.search = "?download=1";
  return u.href;
}

const loi = (ma, chu) => Object.assign(new Error(chu), { ma });

async function goi(link, method) {
  let r;
  try {
    r = await fetch(diaChi(link), { method, credentials: "include", cache: "no-store" });
  } catch (e) {
    if (e.ma) throw e;
    // Without a HUST sign-in SharePoint redirects to Microsoft's login page, which the browser refuses to read
    throw navigator.onLine === false ? loi("mang", "máy đang mất mạng") : loi("dang-nhap", "Chrome chưa đăng nhập tài khoản HUST");
  }
  if (r.status === 401 || r.status === 403) throw loi("dang-nhap", "tài khoản đang đăng nhập không mở được file này");
  if (r.status === 404) throw loi("link", "file này không còn ở link đó");
  if (!r.ok) throw loi("http", `trường trả lời lỗi ${r.status}`);
  if ((r.headers.get("content-type") || "").includes("text/html")) throw loi("dang-nhap", "Chrome chưa đăng nhập tài khoản HUST");
  return r;
}

const dauVet = r => [r.headers.get("last-modified"), r.headers.get("etag")].filter(Boolean).join(" ");

function b64(u8) {
  let s = "";
  for (let i = 0; i < u8.length; i += 8192) s += String.fromCharCode(...u8.subarray(i, i + 8192));
  return btoa(s);
}

const VIEC = {
  chao: async () => ({ ban: chrome.runtime.getManifest().version }),
  xem: async link => ({ dau: dauVet(await goi(link, "HEAD")) }),
  tai: async link => {
    const r = await goi(link, "GET");
    const u8 = new Uint8Array(await r.arrayBuffer());
    if (u8.length > TOI_DA) throw loi("link", "file quá lớn");
    return { b64: b64(u8), dau: dauVet(r) };
  }
};

chrome.runtime.onMessage.addListener((m, nguoiGui, tra) => {
  if (nguoiGui.id !== chrome.runtime.id || !nguoiGui.url?.startsWith(TRANG) || !Object.hasOwn(VIEC, m?.viec)) return false;
  VIEC[m.viec](m.link).then(kq => tra({ kq }), e => tra({ loi: e.message, ma: e.ma || "khac" }));
  return true;   // answer comes later
});
