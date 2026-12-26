"use strict";

/* ==========================================================================
   መዝሙር · Ethiopian Orthodox Hymns — player and library
   Data lives in songs.js. Everything here runs locally in the browser.
   ========================================================================== */

(() => {
  const $ = id => document.getElementById(id);
  const audio = $("audio");
  const root = document.documentElement;

  /* ---------- Safe storage (works even if the browser blocks it) ---------- */
  const store = {
    get(key, fallback) {
      try {
        const raw = localStorage.getItem(key);
        return raw === null ? fallback : JSON.parse(raw);
      } catch { return fallback; }
    },
    set(key, value) {
      try { localStorage.setItem(key, JSON.stringify(value)); } catch {}
    }
  };

  /* ---------- Settings ---------- */
  const RATES = [0.75, 1, 1.25, 1.5];
  const LYRIC_SCALES = [0.9, 1, 1.15, 1.3, 1.5];
  const SKIP_SECONDS = 15;
  const NUDGE_SECONDS = 5;

  const clamp = (n, min, max) => Math.min(max, Math.max(min, n));
  const num = (v, fallback) => (typeof v === "number" && Number.isFinite(v) ? v : fallback);

  /* ---------- Library (cleaned copy of the data in songs.js) ---------- */
  const library = songs.map((s, i) => {
    const title = String(s.title || "").trim();
    const artist = String(s.artist || "").trim();
    const lyrics = (Array.isArray(s.lyrics) ? s.lyrics : [])
      .map(stanza => (Array.isArray(stanza) ? stanza : [stanza]).map(line => String(line).trim()));
    return {
      index: i,
      number: i + 1,
      id: String(s.id || title || "hymn-" + (i + 1)),
      section: s.section,
      page: s.page,
      title,
      artist,
      audio: s.audio ? String(s.audio).trim() : "",
      lyrics,
      search: [title, artist, (songSections.find(g => g.id === s.section) || {}).title || "", ...lyrics.flat()].join(" ").toLocaleLowerCase()
    };
  });
  const byId = new Map(library.map(s => [s.id, s]));

  function loadFavorites() {
    const saved = store.get("mezmur-favorites-v2", null);
    if (Array.isArray(saved)) return new Set(saved.filter(id => byId.has(id)));
    // Older versions saved hymn positions; convert them once.
    const legacy = store.get("mezmur-favorites", []);
    const set = new Set();
    if (Array.isArray(legacy)) legacy.forEach(i => { if (Number.isInteger(i) && library[i]) set.add(library[i].id); });
    return set;
  }

  /* ---------- State ---------- */
  const savedRepeat = store.get("mezmur-repeat", "off");
  const savedRate = store.get("mezmur-rate", 1);
  const state = {
    current: 0,
    detailExpanded: true,
    filter: "all",
    section: "",
    query: "",
    favorites: loadFavorites(),
    shuffle: store.get("mezmur-shuffle", false) === true,
    repeat: ["off", "all", "one"].includes(savedRepeat) ? savedRepeat : "off",
    rate: RATES.includes(savedRate) ? savedRate : 1,
    volume: clamp(num(store.get("mezmur-volume", 1), 1), 0, 1),
    muted: false,
    lyricSize: clamp(Math.round(num(store.get("mezmur-lyric-size", 1), 1)), 0, LYRIC_SCALES.length - 1),
    history: []
  };
  let shuffleBag = [];
  let pendingSeek = 0;
  let seeking = false;
  let lastSaved = 0;
  let toastTimer = 0;
  let themeChoice = store.get("mezmur-theme", null);

  /* ---------- Small helpers ---------- */
  const setIcon = (button, name) => button.querySelector("use").setAttribute("href", "#i-" + name);

  function format(t) {
    if (!Number.isFinite(t) || t < 0) return "0:00";
    const h = Math.floor(t / 3600), m = Math.floor((t % 3600) / 60), s = Math.floor(t % 60);
    return h ? `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}` : `${m}:${String(s).padStart(2, "0")}`;
  }

  function toast(message) {
    const el = $("toast");
    el.textContent = message;
    el.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove("show"), 2200);
  }

  function setStatus(message) { $("status").textContent = message; }

  /* Wrap matches of the search text in <mark> */
  function highlight(text, q) {
    const frag = document.createDocumentFragment();
    const lower = text.toLocaleLowerCase();
    if (!q || lower.length !== text.length) { frag.append(text); return frag; }
    let from = 0, at;
    while ((at = lower.indexOf(q, from)) !== -1) {
      if (at > from) frag.append(text.slice(from, at));
      const mark = document.createElement("mark");
      mark.textContent = text.slice(at, at + q.length);
      frag.append(mark);
      from = at + q.length;
    }
    frag.append(text.slice(from));
    return frag;
  }

  /* ---------- Theme ---------- */
  const darkQuery = window.matchMedia ? window.matchMedia("(prefers-color-scheme: dark)") : null;
  const effectiveTheme = () => themeChoice === "dark" || themeChoice === "light"
    ? themeChoice
    : (darkQuery && darkQuery.matches ? "dark" : "light");

  function applyTheme() {
    const theme = effectiveTheme();
    root.dataset.theme = theme;
    setIcon($("theme"), theme === "dark" ? "sun" : "moon");
    $("theme").setAttribute("aria-label", theme === "dark" ? "Switch to light mode" : "Switch to dark mode");
  }

  /* ---------- Queue and navigation ---------- */
  const isQueued = s => s.audio && (state.filter === "all" || state.favorites.has(s.id));

  function queue() {
    const q = library.filter(isQueued);
    return q.length ? q : library.filter(s => s.audio);
  }

  function nextShuffle(auto) {
    const current = library[state.current];
    const pool = queue().filter(s => s !== current);
    if (!pool.length) return auto ? null : current;
    shuffleBag = shuffleBag.filter(s => pool.includes(s));
    if (!shuffleBag.length) {
      if (auto && state.repeat !== "all") return null;
      shuffleBag = pool.slice();
    }
    return shuffleBag.splice(Math.floor(Math.random() * shuffleBag.length), 1)[0] || null;
  }

  /* auto = true when a hymn finished by itself */
  function pickNext(auto) {
    const q = queue();
    if (!q.length) return null;
    if (state.shuffle) return nextShuffle(auto);
    const pos = q.indexOf(library[state.current]);
    const following = q[pos + 1];
    if (following) return following;
    return auto && state.repeat !== "all" ? null : q[0];
  }

  function next() {
    const song = pickNext(false);
    if (song) selectSong(song.index, { autoplay: true });
  }

  function previous() {
    if (audio.currentTime > 3) { audio.currentTime = 0; return; }
    if (state.shuffle && state.history.length) {
      selectSong(state.history.pop(), { autoplay: true, push: false });
      return;
    }
    const q = queue();
    if (!q.length) return;
    const pos = q.indexOf(library[state.current]);
    const target = pos > 0 ? q[pos - 1] : q[q.length - 1];
    selectSong(target.index, { autoplay: true });
  }

  /* ---------- Library list ---------- */
  function snippet(song, q) {
    if (!q || song.title.toLocaleLowerCase().includes(q) || song.artist.toLocaleLowerCase().includes(q)) return null;
    return song.lyrics.flat().find(line => line.toLocaleLowerCase().includes(q)) || null;
  }



  function buildRow(song, q) {
    const row = document.createElement("div");
    row.className = "row" + (song.index === state.current ? " active" : "");
    row.setAttribute("role", "listitem");
    row.dataset.id = song.id;

    const choose = document.createElement("button");
    choose.type = "button";
    choose.className = "choose";
    choose.setAttribute("aria-controls", "detail");
    choose.setAttribute("aria-expanded", String(song.index === state.current && state.detailExpanded));
    if (song.index === state.current) choose.setAttribute("aria-current", "true");

    const badge = document.createElement("span");
    badge.className = "num";
    const digits = document.createElement("span");
    digits.className = "digits";
    digits.textContent = String(song.number).padStart(2, "0");
    const eq = document.createElement("span");
    eq.className = "eq";
    eq.setAttribute("aria-hidden", "true");
    eq.append(document.createElement("i"), document.createElement("i"), document.createElement("i"));
    badge.append(digits, eq);

    const info = document.createElement("span");
    info.className = "info";
    const name = document.createElement("span");
    name.className = "name";
    name.append(highlight(song.title, q));
    const sub = document.createElement("span");
    sub.className = "sub";
    const line = snippet(song, q);
    if (line) sub.append("“", highlight(line, q), "”");
    else sub.append(highlight((songSections.find(g => g.id === song.section) || {}).title || song.artist, q));
    if (!song.audio) {
      const tag = document.createElement("span");
      tag.className = "noaudio";
      tag.textContent = "No audio";
      sub.append(" ", tag);
    }
    info.append(name, sub);
    choose.append(badge, info);
    choose.addEventListener("click", () => {
      if (song.index === state.current) {
        state.detailExpanded = !state.detailExpanded;
        renderList();
        const activeChoose = $("list").querySelector(".row.active .choose");
        if (activeChoose) activeChoose.focus({ preventScroll: true });
      } else {
        selectSong(song.index, { autoplay: true });
      }
    });

    const saved = state.favorites.has(song.id);
    const heart = document.createElement("button");
    heart.type = "button";
    heart.className = "heart" + (saved ? " on" : "");
    heart.setAttribute("aria-pressed", String(saved));
    heart.setAttribute("aria-label", (saved ? "Remove from favorites: " : "Add to favorites: ") + song.title);
    heart.innerHTML = `<svg class="icon" aria-hidden="true"><use href="#i-${saved ? "heart-fill" : "heart"}"/></svg>`;
    heart.addEventListener("click", () => toggleFavorite(song, { refocus: true }));

    row.append(choose, heart);
    const entry = document.createElement("div");
    entry.className = "hymnEntry";
    entry.append(row);
    if (song.index === state.current && state.detailExpanded) {
      const panel = $("detail");
      if (panel) {
        panel.hidden = false;
        entry.append(panel);
      }
    }
    return entry;
  }

  function renderList({ focusId = null } = {}) {
    const q = state.query;
    const list = $("list");
    const panel = $("detail");
    if (panel) {
      // Keep the single, fully functional player alive while rebuilding the list.
      document.querySelector(".workspace").append(panel);
      panel.hidden = true;
    }
    list.replaceChildren();
    const rows = library.filter(s =>
      (state.filter === "all" || state.favorites.has(s.id)) && (state.section === "" || String(s.section) === state.section) && (!q || s.search.includes(q)));
    const groups = new Map();
    rows.forEach(song => {
      if (!groups.has(song.section)) groups.set(song.section, []);
      groups.get(song.section).push(song);
    });
    for (const [id, songsInSection] of groups) {
      const section = songSections.find(g => g.id === id);
      const group = document.createElement("details");
      group.className = "sectionGroup";
      const summary = document.createElement("summary");
      summary.textContent = (section ? section.title : "መዝሙሮች") + " · " + songsInSection.length;
      group.append(summary);
      const content = document.createElement("div");
      content.className = "sectionSongs";
      group.append(content);
      let mounted = false;
      const mount = () => {
        if (mounted) return;
        mounted = true;
        if (section && section.intro) {
          const intro = document.createElement("p");
          intro.className = "sectionIntro";
          intro.textContent = section.intro;
          content.append(intro);
        }
        songsInSection.forEach(song => content.append(buildRow(song, q)));
      };
      group.addEventListener("toggle", () => { if (group.open) mount(); });
      group.open = !!q || state.section !== "" || songsInSection.some(song => song.index === state.current);
      if (group.open) mount();
      list.append(group);
    }

    const filtered = q || state.filter !== "all";
    $("count").textContent = filtered
      ? `${rows.length} of ${library.length}`
      : `${library.length} ${library.length === 1 ? "hymn" : "hymns"}`;

    const empty = $("empty");
    empty.hidden = rows.length > 0;
    if (!rows.length) {
      $("emptyText").textContent = q
        ? `No hymns match “${$("search").value.trim()}”.`
        : "No favorites yet. Tap the heart on any hymn to keep it here.";
    }
    $("favCount").textContent = String(state.favorites.size);
    list.classList.toggle("is-playing", !audio.paused);

    if (focusId) {
      const row = [...list.querySelectorAll(".row")].find(r => r.dataset.id === focusId);
      const target = row ? row.querySelector(".heart") : $("fav");
      if (target) target.focus();
    }
    ensureActiveVisible();
  }

  /* Scroll the list box (not the whole page) so the active hymn is visible */
  function ensureActiveVisible() {
    const list = $("list");
    const active = list.querySelector(".row.active");
    if (!active || list.scrollHeight <= list.clientHeight) return;
    const top = active.offsetTop - list.offsetTop;
    if (top < list.scrollTop) list.scrollTop = top - 8;
    else if (top + active.offsetHeight > list.scrollTop + list.clientHeight) {
      list.scrollTop = top + active.offsetHeight - list.clientHeight + 8;
    }
  }

  /* ---------- Favorites ---------- */
  function toggleFavorite(song, { refocus = false } = {}) {
    const adding = !state.favorites.has(song.id);
    if (adding) state.favorites.add(song.id); else state.favorites.delete(song.id);
    store.set("mezmur-favorites-v2", [...state.favorites]);
    shuffleBag = [];
    renderList({ focusId: refocus ? song.id : null });
    updateFavoriteUI();
    toast(adding ? "Added to favorites" : "Removed from favorites");
  }

  function updateFavoriteUI() {
    const saved = state.favorites.has(library[state.current].id);
    $("saveText").textContent = saved ? "Saved to favorites" : "Add to favorites";
    $("save").setAttribute("aria-pressed", String(saved));
    $("save").classList.toggle("on", saved);
    setIcon($("save"), saved ? "heart-fill" : "heart");
    $("favCount").textContent = String(state.favorites.size);
  }

  function filterFavorites(on) {
    state.filter = on ? "favorites" : "all";
    shuffleBag = [];
    for (const [id, active] of [["all", !on], ["fav", on]]) {
      $(id).classList.toggle("selected", active);
      $(id).setAttribute("aria-pressed", String(active));
    }
    renderList();
  }

  /* ---------- Selecting a hymn ---------- */
  function renderLyrics(song) {
    const box = $("lyrics");
    box.replaceChildren();
    if (!song.lyrics.length) {
      const p = document.createElement("p");
      p.className = "stanza muted";
      p.textContent = "Lyrics are not available for this hymn yet.";
      box.append(p);
      return;
    }
    song.lyrics.forEach(stanza => {
      const p = document.createElement("p");
      p.className = "stanza";
      stanza.forEach((line, n) => {
        if (n) p.append(document.createElement("br"));
        p.append(document.createTextNode(line));
      });
      box.append(p);
    });
  }

  function renderPhoto(song) {
    const gallery = $("photoGallery"), cover = $("songCover");
    gallery.replaceChildren();
    const photos = [...(photoSections[song.section] || [])]
      .sort((a,b) => Math.abs(a.page - (song.page || 44)) - Math.abs(b.page - (song.page || 44)));
    const sectionSongs = library.filter(s => s.section === song.section);
    const position = sectionSongs.findIndex(s => s.index === song.index);
    const photo = photos.length ? photos[Math.max(0, position) % photos.length] : null;
    cover.src = photo ? photo.src : "icons/header-art.png";
    cover.alt = "የመዝሙሩ ምስል";
    cover.closest(".artworkCover").hidden = false;
  }
  function selectSong(index, { autoplay = false, startAt = 0, push = true, initial = false } = {}) {
    const song = library[index];
    if (!song) return;
    if (push && index !== state.current) {
      state.history.push(state.current);
      if (state.history.length > 100) state.history.shift();
    }
    state.current = index;
    state.detailExpanded = true;
    shuffleBag = shuffleBag.filter(s => s !== song);
    audio.pause();

    renderPhoto(song);
    $("title").textContent = song.title;
    $("artist").textContent = song.artist;
    $("miniTitle").textContent = song.title;
    $("miniArtist").textContent = song.artist;
    renderLyrics(song);
    $("detail").scrollTop = 0;

    pendingSeek = startAt;
    if (song.audio) {
      audio.src = song.audio;
      audio.defaultPlaybackRate = state.rate;
      audio.playbackRate = state.rate;
    } else {
      audio.removeAttribute("src");
      audio.load();
    }
    setStatus(song.audio ? "" : "Audio is not available for this hymn yet.");

    const hasAudio = !!song.audio;
    ["play", "back", "forward", "seek", "miniPlay"].forEach(id => { $(id).disabled = !hasAudio; });
    const canNavigate = queue().length > 0;
    ["prev", "next", "miniNext"].forEach(id => { $(id).disabled = !canNavigate; });
    $("seek").max = 100;
    $("seek").value = 0;

    updateProgress();
    updatePlay();
    updateFavoriteUI();
    updateMediaSession(song);
    renderList();
    if (!initial) {
      saveProgress(true);
      try { history.replaceState(null, "", "#hymn-" + song.number); } catch {}
    }
    if (autoplay && hasAudio) start();
  }

  /* ---------- Playback ---------- */
  function start() {
    if (!library[state.current].audio) return;
    const attempt = audio.play();
    if (attempt && attempt.catch) {
      attempt.catch(err => {
        if (err && err.name === "AbortError") return;
        setStatus("Playback could not start. Press play to try again.");
      });
    }
  }

  function togglePlay() { if (audio.paused) start(); else audio.pause(); }

  function jump(delta) {
    if (Number.isFinite(audio.duration)) {
      audio.currentTime = clamp(audio.currentTime + delta, 0, audio.duration);
    }
  }

  function updatePlay() {
    const playing = !audio.paused;
    for (const id of ["play", "miniPlay"]) {
      setIcon($(id), playing ? "pause" : "play");
      $(id).setAttribute("aria-label", playing ? "Pause" : "Play");
    }
    $("list").classList.toggle("is-playing", playing);
    document.title = (playing ? "▶ " : "") + library[state.current].title + " · መዝሙር";
    if ("mediaSession" in navigator) navigator.mediaSession.playbackState = playing ? "playing" : "paused";
  }

  function updateProgress() {
    const duration = Number.isFinite(audio.duration) ? audio.duration : 0;
    const shown = seeking ? Number($("seek").value) : (audio.currentTime || 0);
    const pct = duration ? clamp((shown / duration) * 100, 0, 100) : 0;
    if (!seeking) $("seek").value = shown;
    $("seek").style.setProperty("--pct", pct + "%");
    $("seek").setAttribute("aria-valuetext", `${format(shown)} of ${format(duration)}`);
    $("elapsed").textContent = format(shown);
    $("duration").textContent = format(duration);
    $("miniFill").style.width = pct + "%";
  }

  /* Remember where the listener stopped */
  function saveProgress(reset = false) {
    if (pendingSeek && !reset) return;
    store.set("mezmur-last", {
      id: library[state.current].id,
      t: reset ? 0 : Math.floor(audio.currentTime || 0)
    });
  }

  /* ---------- Shuffle, repeat, speed, volume ---------- */
  function updateModes() {
    $("shuffle").setAttribute("aria-pressed", String(state.shuffle));
    $("repeat").setAttribute("aria-pressed", String(state.repeat !== "off"));
    setIcon($("repeat"), state.repeat === "one" ? "repeat-one" : "repeat");
    const label = { off: "Repeat off", all: "Repeat all", one: "Repeat one" }[state.repeat];
    $("repeatLabel").textContent = label;
    $("repeat").setAttribute("aria-label", label + ". Press to change.");
    audio.loop = state.repeat === "one";
  }

  function toggleShuffle() {
    state.shuffle = !state.shuffle;
    shuffleBag = [];
    store.set("mezmur-shuffle", state.shuffle);
    updateModes();
    toast(state.shuffle ? "Shuffle on" : "Shuffle off");
  }

  function cycleRepeat() {
    state.repeat = { off: "all", all: "one", one: "off" }[state.repeat];
    store.set("mezmur-repeat", state.repeat);
    updateModes();
    toast({ off: "Repeat off", all: "Repeat all hymns", one: "Repeat this hymn" }[state.repeat]);
  }

  function applyRate() {
    audio.defaultPlaybackRate = state.rate;
    audio.playbackRate = state.rate;
    $("rate").value = String(state.rate);
  }

  function applyVolume() {
    audio.volume = state.volume;
    audio.muted = state.muted;
    const shown = state.muted ? 0 : state.volume;
    $("volume").value = shown;
    $("volume").style.setProperty("--pct", shown * 100 + "%");
    const silent = state.muted || state.volume === 0;
    setIcon($("mute"), silent ? "volume-off" : "volume");
    $("mute").setAttribute("aria-label", silent ? "Unmute" : "Mute");
  }

  function toggleMute() {
    if (state.volume === 0) { state.volume = 0.7; state.muted = false; }
    else state.muted = !state.muted;
    store.set("mezmur-volume", state.volume);
    applyVolume();
  }

  function changeVolume(delta) {
    state.volume = clamp(Math.round((state.volume + delta) * 20) / 20, 0, 1);
    state.muted = false;
    store.set("mezmur-volume", state.volume);
    applyVolume();
  }

  /* ---------- Lyrics tools ---------- */
  function applyLyricSize() {
    root.style.setProperty("--lyric-scale", LYRIC_SCALES[state.lyricSize]);
    $("smaller").disabled = state.lyricSize === 0;
    $("larger").disabled = state.lyricSize === LYRIC_SCALES.length - 1;
  }

  function resizeLyrics(step) {
    state.lyricSize = clamp(state.lyricSize + step, 0, LYRIC_SCALES.length - 1);
    store.set("mezmur-lyric-size", state.lyricSize);
    applyLyricSize();
  }

  function lyricsAsText() {
    const song = library[state.current];
    const head = [song.title, song.artist].filter(Boolean).join("\n");
    return head + "\n\n" + song.lyrics.map(stanza => stanza.join("\n")).join("\n\n");
  }

  async function copyLyrics() {
    const text = lyricsAsText();
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const area = document.createElement("textarea");
      area.value = text;
      area.setAttribute("readonly", "");
      area.style.cssText = "position:fixed;opacity:0;top:0;left:0";
      document.body.append(area);
      area.select();
      let ok = false;
      try { ok = document.execCommand("copy"); } catch {}
      area.remove();
      if (!ok) { toast("Could not copy. Select the text and copy it manually."); return; }
    }
    toast("Lyrics copied");
  }

  /* ---------- Lock screen and media key controls ---------- */
  function updateMediaSession(song) {
    if (!("mediaSession" in navigator) || typeof MediaMetadata === "undefined") return;
    navigator.mediaSession.metadata = new MediaMetadata({
      title: song.title,
      artist: song.artist,
      album: "መዝሙር · Ethiopian Orthodox Hymns"
    });
  }

  function updatePosition() {
    if (!("mediaSession" in navigator) || !navigator.mediaSession.setPositionState) return;
    if (!Number.isFinite(audio.duration) || audio.duration <= 0) return;
    try {
      navigator.mediaSession.setPositionState({
        duration: audio.duration,
        playbackRate: audio.playbackRate || 1,
        position: clamp(audio.currentTime, 0, audio.duration)
      });
    } catch {}
  }

  function bindMediaSession() {
    if (!("mediaSession" in navigator)) return;
    const set = (action, handler) => { try { navigator.mediaSession.setActionHandler(action, handler); } catch {} };
    set("play", start);
    set("pause", () => audio.pause());
    set("previoustrack", previous);
    set("nexttrack", next);
    set("seekbackward", d => jump(-((d && d.seekOffset) || SKIP_SECONDS)));
    set("seekforward", d => jump((d && d.seekOffset) || SKIP_SECONDS));
    set("seekto", d => { if (d && typeof d.seekTime === "number") audio.currentTime = d.seekTime; });
  }

  /* ---------- Wiring: buttons ---------- */
  $("play").addEventListener("click", togglePlay);
  $("miniPlay").addEventListener("click", togglePlay);
  $("prev").addEventListener("click", previous);
  $("next").addEventListener("click", next);
  $("miniNext").addEventListener("click", next);
  $("back").addEventListener("click", () => jump(-SKIP_SECONDS));
  $("forward").addEventListener("click", () => jump(SKIP_SECONDS));
  $("shuffle").addEventListener("click", toggleShuffle);
  $("repeat").addEventListener("click", cycleRepeat);
  $("mute").addEventListener("click", toggleMute);
  $("save").addEventListener("click", () => toggleFavorite(library[state.current]));
  $("smaller").addEventListener("click", () => resizeLyrics(-1));
  $("larger").addEventListener("click", () => resizeLyrics(1));
  $("copy").addEventListener("click", copyLyrics);
  $("print").addEventListener("click", () => window.print());
  $("all").addEventListener("click", () => filterFavorites(false));
  $("fav").addEventListener("click", () => filterFavorites(true));
  $("miniInfo").addEventListener("click", () => window.scrollTo({ top: 0, behavior: "smooth" }));
  $("theme").addEventListener("click", () => {
    themeChoice = effectiveTheme() === "dark" ? "light" : "dark";
    store.set("mezmur-theme", themeChoice);
    applyTheme();
  });
  $("helpBtn").addEventListener("click", () => {
    const dialog = $("help");
    if (typeof dialog.showModal === "function") dialog.showModal();
  });
  $("helpClose").addEventListener("click", () => $("help").close());

  $("rate").addEventListener("change", () => {
    const rate = Number($("rate").value);
    state.rate = RATES.includes(rate) ? rate : 1;
    store.set("mezmur-rate", state.rate);
    applyRate();
  });

  $("volume").addEventListener("input", () => {
    state.volume = clamp(Number($("volume").value), 0, 1);
    state.muted = false;
    store.set("mezmur-volume", state.volume);
    applyVolume();
  });

  /* ---------- Wiring: search ---------- */
  function onSearch() {
    state.query = $("search").value.trim().toLocaleLowerCase();
    $("clear").hidden = !$("search").value;
    renderList();
  }
  for (const section of songSections) {
    const option = document.createElement("option");
    option.value = String(section.id); option.textContent = section.title;
    $("sectionSelect").append(option);
  }
  $("sectionSelect").addEventListener("change", () => {
    state.section = $("sectionSelect").value;
    $("search").value = ""; state.query = "";
    if (state.section !== "") {
      filterFavorites(false);
      const first = library.find(song => String(song.section) === state.section);
      if (first) selectSong(first.index);
      else renderList();
    } else renderList();
  });
  $("search").addEventListener("input", onSearch);
  $("search").addEventListener("keydown", e => {
    if (e.key === "Escape" && $("search").value) { e.preventDefault(); $("search").value = ""; onSearch(); }
  });
  $("clear").addEventListener("click", () => { $("search").value = ""; onSearch(); $("search").focus(); });

  /* ---------- Wiring: seek bar ---------- */
  $("seek").addEventListener("pointerdown", () => { seeking = true; });
  $("seek").addEventListener("input", () => {
    seeking = true;
    if (Number.isFinite(audio.duration)) audio.currentTime = Number($("seek").value);
    updateProgress();
  });
  $("seek").addEventListener("change", () => { seeking = false; updateProgress(); });
  window.addEventListener("pointerup", () => { if (seeking) { seeking = false; updateProgress(); } });

  /* ---------- Wiring: audio events ---------- */
  audio.addEventListener("play", () => { updatePlay(); setStatus(""); updatePosition(); });
  audio.addEventListener("pause", () => { updatePlay(); updatePosition(); });
  audio.addEventListener("waiting", () => $("play").classList.add("loading"));
  audio.addEventListener("playing", () => $("play").classList.remove("loading"));
  audio.addEventListener("canplay", () => $("play").classList.remove("loading"));
  audio.addEventListener("ratechange", updatePosition);
  audio.addEventListener("seeked", updatePosition);

  audio.addEventListener("loadedmetadata", () => {
    $("seek").max = audio.duration;
    if (pendingSeek > 0 && pendingSeek < audio.duration - 3) audio.currentTime = pendingSeek;
    pendingSeek = 0;
    updateProgress();
    updatePosition();
  });

  audio.addEventListener("timeupdate", () => {
    updateProgress();
    const now = Date.now();
    if (now - lastSaved > 2000) { lastSaved = now; saveProgress(); }
  });

  audio.addEventListener("ended", () => {
    saveProgress(true);
    const following = pickNext(true);
    if (following) selectSong(following.index, { autoplay: true });
    else updatePlay();
  });

  audio.addEventListener("error", () => {
    $("play").classList.remove("loading");
    if (library[state.current].audio) {
      setStatus("This audio file could not be loaded. Make sure the “mezmur” folder is next to index.html.");
    }
  });

  window.addEventListener("pagehide", () => saveProgress());

  /* ---------- Wiring: keyboard shortcuts ---------- */
  document.addEventListener("keydown", e => {
    if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey) return;
    if ($("help").open) return;
    const t = e.target;
    const tag = t && t.tagName;
    const isRange = tag === "INPUT" && t.type === "range";
    if (tag === "TEXTAREA" || tag === "SELECT" || (tag === "INPUT" && !isRange)) return;
    const onButton = tag === "BUTTON";
    const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    let handled = true;

    switch (key) {
      case " ": if (onButton) { handled = false; break; } togglePlay(); break;
      case "k": togglePlay(); break;
      case "ArrowRight": if (isRange) { handled = false; break; } jump(NUDGE_SECONDS); break;
      case "ArrowLeft": if (isRange) { handled = false; break; } jump(-NUDGE_SECONDS); break;
      case "ArrowUp": if (isRange) { handled = false; break; } changeVolume(0.1); break;
      case "ArrowDown": if (isRange) { handled = false; break; } changeVolume(-0.1); break;
      case "l": jump(SKIP_SECONDS); break;
      case "j": jump(-SKIP_SECONDS); break;
      case "n": next(); break;
      case "p": previous(); break;
      case "s": toggleShuffle(); break;
      case "r": cycleRepeat(); break;
      case "m": toggleMute(); break;
      case "f": toggleFavorite(library[state.current]); break;
      case "/": $("search").focus(); $("search").select(); break;
      case "?": $("helpBtn").click(); break;
      default: handled = false;
    }
    if (handled) e.preventDefault();
  });

  /* ---------- Share a hymn by its link (#hymn-3) ---------- */
  function hymnFromHash() {
    const match = /^#hymn-(\d+)$/.exec(location.hash);
    return match ? library[Number(match[1]) - 1] || null : null;
  }
  window.addEventListener("hashchange", () => {
    const song = hymnFromHash();
    if (song && song.index !== state.current) selectSong(song.index);
  });

  /* ---------- Mini player (phones): show it when the main player scrolls away ---------- */
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(([entry]) => {
      $("mini").classList.toggle("show", !entry.isIntersecting);
    }).observe(document.querySelector(".controls"));
  }

  /* ---------- Start ---------- */
  function init() {
    applyTheme();
    if (darkQuery && darkQuery.addEventListener) darkQuery.addEventListener("change", applyTheme);
    applyVolume();
    applyRate();
    applyLyricSize();
    updateModes();
    bindMediaSession();

    $("statCount").textContent = String(library.length);
    $("statAudio").textContent = String(library.filter(s => s.audio).length);

    if (!library.length) {
      $("empty").hidden = false;
      $("emptyText").textContent = "No hymns have been added yet. Add them in songs.js.";
      return;
    }

    const fromHash = hymnFromHash();
    const last = store.get("mezmur-last", null);
    const remembered = last && byId.get(last.id);
    const first = fromHash || remembered || library.find(s => s.audio) || library[0];
    const resumeAt = !fromHash && remembered && remembered === first ? num(last.t, 0) : 0;
    selectSong(first.index, { push: false, startAt: resumeAt, initial: true });
  }

  init();
})();
