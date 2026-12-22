"use strict";
const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");
const root = __dirname;
const types = {".html":"text/html; charset=utf-8",".css":"text/css; charset=utf-8",".js":"text/javascript; charset=utf-8",".json":"application/json",".webmanifest":"application/manifest+json",".png":"image/png",".m4a":"audio/mp4",".mp3":"audio/mpeg"};
http.createServer((req,res) => {
  let pathname;
  try { pathname = decodeURIComponent(new URL(req.url, "http://localhost").pathname); }
  catch { res.writeHead(400).end(); return; }
  const file = path.resolve(root, "." + (pathname === "/" ? "/index.html" : pathname));
  if (!file.startsWith(root + path.sep) || !["GET","HEAD"].includes(req.method)) { res.writeHead(403).end(); return; }
  fs.stat(file, (err, stat) => {
    if (err || !stat.isFile()) { res.writeHead(404).end(); return; }
    const headers = {"Content-Type":types[path.extname(file)] || "application/octet-stream","Accept-Ranges":"bytes"};
    let start = 0, end = stat.size - 1, status = 200;
    if (req.headers.range) {
      const match = /^bytes=(\d+)-(\d*)$/.exec(req.headers.range);
      if (!match) { res.writeHead(416, {"Content-Range":"bytes */" + stat.size}).end(); return; }
      start = Number(match[1]); end = match[2] ? Math.min(Number(match[2]), end) : end;
      if (start > end || start >= stat.size) { res.writeHead(416, {"Content-Range":"bytes */" + stat.size}).end(); return; }
      status = 206; headers["Content-Range"] = "bytes " + start + "-" + end + "/" + stat.size;
    }
    headers["Content-Length"] = end - start + 1;
    res.writeHead(status, headers);
    if (req.method === "HEAD" || !stat.size) res.end();
    else fs.createReadStream(file, {start,end}).pipe(res);
  });
}).listen(8080, "127.0.0.1", () => console.log("Open http://localhost:8080"));
