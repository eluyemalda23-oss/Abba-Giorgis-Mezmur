MEZMUR — INSTALLABLE WEB APP

Local testing
1. Install Node.js if it is not already installed.
2. Open a terminal in this folder and run: node serve.cjs
3. Visit http://localhost:8080 in your browser.
4. Use Install app where supported. On iPhone, use Safari Share > Add to Home Screen.
5. Select Download offline audio while online to save all included recordings.
   The app shell is cached automatically after the first successful visit.
   Offline audio requires available browser storage. Browsers may remove stored data.

Publish
Upload the contents of this folder to a static HTTPS host, such as GitHub Pages,
Cloudflare Pages or Netlify. Keep the folder structure and filenames unchanged.
No build step is required. Serve .webmanifest as application/manifest+json and
.m4a as audio/mp4. The included local server is for testing only.

The app needs HTTPS or localhost for installation and offline support.
Opening index.html directly still opens the player, but PWA features will not work.
External fonts require a connection. Offline text uses the device's available fonts.

Collection
13 lyric entries and 12 included recordings. One entry has no matching audio.
Add the missing recording and update its audio field in songs.js to enable playback.
Only publish recordings you have permission to distribute.
