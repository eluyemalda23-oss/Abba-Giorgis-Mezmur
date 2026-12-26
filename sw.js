"use strict";
const SHELL = "mezmur-shell-v46";
const MEDIA = "mezmur-media-v1";
const FILES = [
  "./index.html",
  "./style.css",
  "./app.js",
  "./songs.js",
  "./photos.js",
  "./pwa.js",
  "./manifest.webmanifest",
  "./icons/header-art.png",
  "./icons/church-badge.png",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./photos/george-art-1.png",
  "./photos/george-art-2.png",
  "./photos/george-art-3.png",
  "./photos/george-art-4.png"
];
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
