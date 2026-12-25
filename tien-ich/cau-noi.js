// Passes requests from the Xếp TKB page to the extension's background script, and the answers back.
"use strict";

addEventListener("message", e => {
  const m = e.data;
  if (e.source !== window || e.origin !== location.origin || m?.xepTKB !== "hoi" || typeof m.id !== "string") return;
  const dap = x => window.postMessage({ xepTKB: "dap", id: m.id, ...x }, location.origin);
  chrome.runtime.sendMessage({ viec: m.viec, link: m.link }).then(
    x => dap(x || { loi: "tiện ích không hiểu yêu cầu", ma: "khac" }),
    () => dap({ loi: "tiện ích vừa được cập nhật, tải lại trang này", ma: "tai-lai" }));
});
