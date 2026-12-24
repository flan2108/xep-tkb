// Giữ một bản của trang trên máy để mở được khi mất mạng. Có mạng thì luôn lấy bản mới nhất.
const KHO = "xep-tkb-1";
self.addEventListener("install", e => { self.skipWaiting(); });
self.addEventListener("activate", e => { e.waitUntil((async () => { for (const k of await caches.keys()) if (k.startsWith("xep-tkb-") && k !== KHO) await caches.delete(k); await self.clients.claim(); })()); });
self.addEventListener("fetch", e => {
  const u = new URL(e.request.url); if (e.request.method !== "GET" || u.origin !== location.origin || !u.pathname.startsWith(new URL("./", location).pathname)) return;
  e.respondWith((async () => {
    const c = await caches.open(KHO), khoa = u.origin + u.pathname;                                             // bỏ phần ?v= để mỗi file chỉ giữ một bản
    try { const r = await fetch(e.request, { cache: "no-cache" }); if (r.ok) c.put(khoa, r.clone()); return r; } catch { return (await c.match(khoa)) || (e.request.mode === "navigate" && (await c.match(new URL("./", location).href))) || Response.error(); }
  })());
});
