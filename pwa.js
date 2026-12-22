"use strict";
(() => {
  let installPrompt = null;
  const panel = document.createElement("section");
  panel.className = "pwaPanel";
  panel.innerHTML = '<div><strong>Mezmur app</strong><p id="pwaStatus" role="status">Install the app or download recordings for offline listening.</p></div><div class="pwaActions"><button id="installApp" type="button">Install app</button><button id="downloadAudio" type="button">Download offline audio</button></div>';
  document.querySelector(".hero").after(panel);
  const status = document.getElementById("pwaStatus");
  const install = document.getElementById("installApp");
  const download = document.getElementById("downloadAudio");
  const supported = "serviceWorker" in navigator && window.isSecureContext;
  let ready = null;
  if (supported) {
    ready = navigator.serviceWorker.register("./sw.js").then(() => navigator.serviceWorker.ready);
    ready.catch(() => { status.textContent = "Offline setup failed. Check your connection and hosting settings."; download.disabled = true; });
  } else {
    download.disabled = true;
    status.textContent = "Open this app over HTTPS or localhost to enable installation and offline listening.";
  }
  window.addEventListener("beforeinstallprompt", event => {
    event.preventDefault(); installPrompt = event;
  });
  window.addEventListener("appinstalled", () => {
    installPrompt = null; install.hidden = true; status.textContent = "Mezmur is installed.";
  });
  if (matchMedia("(display-mode: standalone)").matches || navigator.standalone) install.hidden = true;
  install.onclick = async () => {
    if (installPrompt) {
      const prompt = installPrompt; installPrompt = null;
      await prompt.prompt(); return;
    }
    status.textContent = "On iPhone or iPad, open Share and choose Add to Home Screen. On other devices, look for Install app in your browser menu.";
  };
  download.onclick = async () => {
    if (!ready) return;
    download.disabled = true;
    try {
      await ready;
      const cache = await caches.open("mezmur-media-v1");
      const urls = [...new Set(songs.filter(s => s.audio).map(s => new URL(s.audio, document.baseURI).href))];
      let done = 0;
      for (const url of urls) {
        status.textContent = "Preparing offline audio: " + done + " of " + urls.length;
        if (!(await cache.match(url))) {
          const response = await fetch(url);
          if (!response.ok || response.status !== 200) throw new Error("Download failed");
          await cache.put(url, response);
        }
        done++;
      }
      status.textContent = "Offline audio ready: " + done + " recordings.";
      download.textContent = "Check offline audio";
    } catch {
      status.textContent = "Download interrupted. Check your connection and available storage, then try again.";
    } finally { download.disabled = false; }
  };
})();
