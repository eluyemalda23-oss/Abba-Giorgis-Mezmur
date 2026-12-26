"use strict";
const SHELL = "mezmur-shell-v44";
const MEDIA = "mezmur-media-v1";
const FILES = ["./photos/section-cover-1.png","./photos/section-cover-2.png","./photos/section-cover-3.png","./photos/section-cover-4.png","./photos/section-cover-5.png","./photos/section-cover-6.png","./photos/section-cover-7.png","./photos/section-cover-8.png","./photos/section-cover-9.png","./photos/section-cover-10.png","./photos/section-cover-11.png","./photos.js","./photos/pdf-14.jpg","./photos/pdf-15.jpg","./photos/pdf-1456.jpg","./photos/pdf-1480.jpg","./photos/pdf-1497.jpg","./photos/pdf-1498.jpg","./photos/pdf-1512.jpg","./photos/pdf-1526.jpg","./photos/pdf-1527.jpg","./photos/pdf-1544.jpg","./photos/pdf-1545.jpg","./photos/pdf-1550.jpg","./photos/pdf-1569.jpg","./photos/pdf-1570.jpg","./photos/pdf-1585.jpg","./photos/pdf-1594.jpg","./photos/pdf-1595.jpg","./photos/pdf-1599.jpg","./photos/pdf-1600.jpg","./photos/pdf-1614.jpg","./photos/pdf-1625.jpg","./photos/pdf-1631.jpg","./photos/pdf-1635.jpg","./photos/pdf-1638.jpg","./photos/pdf-1645.jpg","./photos/pdf-1651.jpg","./photos/pdf-1652.jpg","./photos/pdf-1655.jpg","./photos/pdf-1656.jpg","./photos/pdf-1657.jpg","./photos/pdf-1664.jpg","./photos/pdf-1669.jpg","./photos/pdf-1672.jpg","./photos/pdf-1680.jpg","./photos/pdf-1681.jpg","./photos/pdf-1682.jpg","./photos/pdf-1687.jpg","./photos/pdf-1688.jpg","./photos/pdf-1689.jpg","./photos/pdf-1690.jpg","./photos/pdf-1691.jpg","./photos/pdf-1713.jpg","./photos/pdf-1714.jpg","./photos/pdf-1718.jpg","./", "./index.html", "./style.css", "./songs.js", "./app.js", "./pwa.js",
  "./manifest.webmanifest", "./icons/header-art.png", "./icons/church-badge.png", "./icons/icon-192.png", "./icons/icon-512.png"];
FILES.push(...[1,2,3,4].map(n => "./photos/george-art-" + n + ".png"));
self.addEventListener("install", event => {
  event.waitUntil(caches.open(SHELL).then(cache => cache.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys
    .filter(key => key.startsWith("mezmur-shell-") && key !== SHELL)
    .map(key => caches.delete(key)))).then(() => self.clients.claim()));
});
async function mediaResponse(request, cached) {
  const range = request.headers.get("range");
  if (!range) return cached;
  const bytes = await cached.arrayBuffer();
  const match = /^bytes=(\d*)-(\d*)$/.exec(range);
  if (!match || (!match[1] && !match[2])) return new Response(null, {status:416, headers:{"Content-Range":"bytes */" + bytes.byteLength}});
  let start, end;
  if (!match[1]) { start = Math.max(0, bytes.byteLength - Number(match[2])); end = bytes.byteLength - 1; }
  else { start = Number(match[1]); end = match[2] ? Math.min(Number(match[2]), bytes.byteLength - 1) : bytes.byteLength - 1; }
  if (start > end || start >= bytes.byteLength) return new Response(null, {status:416, headers:{"Content-Range":"bytes */" + bytes.byteLength}});
  return new Response(bytes.slice(start, end + 1), {status:206, headers:{
    "Content-Type": cached.headers.get("Content-Type") || "audio/mp4",
    "Content-Length": String(end - start + 1), "Accept-Ranges":"bytes",
    "Content-Range":"bytes " + start + "-" + end + "/" + bytes.byteLength
  }});
}
self.addEventListener("fetch", event => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin || !url.href.startsWith(self.registration.scope)) return;
  if (/\.(m4a|mp3|aac|ogg|wav)$/i.test(url.pathname)) {
    event.respondWith((async () => {
      const cache = await caches.open(MEDIA);
      const cached = await cache.match(url.href);
      return cached ? mediaResponse(request, cached) : fetch(request);
    })());
    return;
  }
  event.respondWith((async () => {
    const cache = await caches.open(SHELL);
    if (request.mode === "navigate") {
      try { return await fetch(request); }
      catch { return (await cache.match("./index.html")) || Response.error(); }
    }
    return (await cache.match(request)) || fetch(request);
  })());
});
