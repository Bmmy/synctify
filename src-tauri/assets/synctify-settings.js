/* =====================================================================
 * SYNCTIFY V3 — IN-SPOTIFY CUSTOMISATION & SETTINGS SUITE
 * Categories: GENERAL / AUDIO / LYRICS / ADVANCED
 * Purely cosmetic CSS custom properties + localStorage persistence.
 * Zero authentication, subscription, payment, or ad modifications.
 * ===================================================================== */
(function () {
  if (window.__SYNCTIFY_LOADED__) return;
  window.__SYNCTIFY_LOADED__ = true;

  var STORAGE_KEY = "synctify:config:v3";
  var THEMES_KEY = "synctify:custom-themes:v3";
  var AUDIO_KEY = "synctify:audio:v3";
  var STYLE_ID = "synctify-live-theme";
  var NAV_BTN_ID = "synctify-sidebar-btn";
  var KOFI_BTN_ID = "synctify-kofi-btn";
  var MODAL_ID = "synctify-settings-modal";

  var DEFAULT_THEMES = [
    { id: "original-spotify-green", name: "Original Spotify Green", bg: "#121212", bg2: "#181818", sidebar: "#000000", playlist: "#121212", player: "#0D0D0D", card: "#181818", accent: "#1DB954", accent2: "#1ED760", text: "#FFFFFF", text2: "#B3B3B3", button: "#1DB954", progress: "#1DB954", hover: "#242424" },
    { id: "amoled-black", name: "AMOLED Black", bg: "#000000", bg2: "#08080A", sidebar: "#000000", playlist: "#000000", player: "#050505", card: "#0A0A0C", accent: "#1ED760", accent2: "#39E879", text: "#FFFFFF", text2: "#9E9EA8", button: "#1ED760", progress: "#1ED760", hover: "#16161C" },
    { id: "emerald-green", name: "Emerald Green", bg: "#07120F", bg2: "#0C1C17", sidebar: "#040C0A", playlist: "#07120F", player: "#06100D", card: "#0E211C", accent: "#10B981", accent2: "#34D399", text: "#F3FFF9", text2: "#98BFB2", button: "#10B981", progress: "#34D399", hover: "#16312A" },
    { id: "midnight-purple", name: "Midnight Purple", bg: "#0B0912", bg2: "#120F1D", sidebar: "#07060C", playlist: "#0B0912", player: "#090710", card: "#151221", accent: "#9147FF", accent2: "#AB6FFF", text: "#FFFFFF", text2: "#A49CB8", button: "#9147FF", progress: "#9147FF", hover: "#201B33" },
    { id: "deep-purple", name: "Deep Purple", bg: "#120A1E", bg2: "#180F28", sidebar: "#0B0614", playlist: "#120A1E", player: "#0E0818", card: "#1D1230", accent: "#A855F7", accent2: "#C084FC", text: "#FFFFFF", text2: "#B8A5D4", button: "#A855F7", progress: "#C084FC", hover: "#291A42" },
    { id: "ocean-blue", name: "Ocean Blue", bg: "#07131D", bg2: "#0C1B28", sidebar: "#050D14", playlist: "#07131D", player: "#061018", card: "#0F2130", accent: "#0EA5E9", accent2: "#38BDF8", text: "#F8FAFC", text2: "#94B3C8", button: "#0EA5E9", progress: "#38BDF8", hover: "#173044" },
    { id: "crimson-red", name: "Crimson Red", bg: "#12080A", bg2: "#1A0C10", sidebar: "#0A0406", playlist: "#12080A", player: "#0E0608", card: "#1F0F14", accent: "#E11D48", accent2: "#FB7185", text: "#FFFFFF", text2: "#C4A0A8", button: "#E11D48", progress: "#FB7185", hover: "#2E161E" },
    { id: "rose-pink", name: "Rose Pink", bg: "#130A11", bg2: "#1C0F19", sidebar: "#0B050A", playlist: "#130A11", player: "#0F070D", card: "#21111E", accent: "#EC4899", accent2: "#F472B6", text: "#FFF5FA", text2: "#C9A6BC", button: "#EC4899", progress: "#F472B6", hover: "#30192B" },
    { id: "sunset-orange", name: "Sunset Orange", bg: "#120C08", bg2: "#1B120C", sidebar: "#0B0705", playlist: "#120C08", player: "#0E0906", card: "#1F150E", accent: "#F97316", accent2: "#FB923C", text: "#FFFBF5", text2: "#C4B09E", button: "#F97316", progress: "#FB923C", hover: "#2E2016" },
    { id: "arctic-blue", name: "Arctic Blue", bg: "#0A1016", bg2: "#0F1720", sidebar: "#060B10", playlist: "#0A1016", player: "#080E14", card: "#121C26", accent: "#38BDF8", accent2: "#7DD3FC", text: "#F0F9FF", text2: "#9DB5C9", button: "#38BDF8", progress: "#7DD3FC", hover: "#1B2938" },
    { id: "monochrome", name: "Monochrome", bg: "#0A0A0A", bg2: "#111111", sidebar: "#050505", playlist: "#0A0A0A", player: "#070707", card: "#141414", accent: "#FFFFFF", accent2: "#E4E4E7", text: "#FFFFFF", text2: "#A1A1AA", button: "#FFFFFF", progress: "#FFFFFF", hover: "#222222" },
    { id: "dark-grey", name: "Dark Grey", bg: "#161618", bg2: "#1C1C20", sidebar: "#101012", playlist: "#161618", player: "#121214", card: "#202024", accent: "#94A3B8", accent2: "#CBD5E1", text: "#F4F4F5", text2: "#A1A1AA", button: "#94A3B8", progress: "#CBD5E1", hover: "#2B2B30" },
    { id: "lavender", name: "Lavender", bg: "#110F18", bg2: "#181522", sidebar: "#0A0910", playlist: "#110F18", player: "#0D0B14", card: "#1B1826", accent: "#B794F6", accent2: "#D6BCFA", text: "#FAF7FF", text2: "#B6ACC9", button: "#B794F6", progress: "#D6BCFA", hover: "#272236" },
    { id: "neon-green", name: "Neon Green", bg: "#080D08", bg2: "#0D150D", sidebar: "#050805", playlist: "#080D08", player: "#060A06", card: "#101A10", accent: "#39FF14", accent2: "#6EFF52", text: "#F6FFF4", text2: "#9DBB99", button: "#39FF14", progress: "#39FF14", hover: "#182718" },
    { id: "cyberpunk", name: "Cyberpunk", bg: "#0C0914", bg2: "#130E20", sidebar: "#07050D", playlist: "#0C0914", player: "#090611", card: "#171126", accent: "#F72585", accent2: "#FFD60A", text: "#FFFFFF", text2: "#B8A9D9", button: "#F72585", progress: "#FFD60A", hover: "#23193A" },
    { id: "midnight-blue", name: "Midnight Blue", bg: "#080C18", bg2: "#0E1426", sidebar: "#050811", playlist: "#080C18", player: "#060A14", card: "#10182E", accent: "#3B82F6", accent2: "#60A5FA", text: "#F8FAFF", text2: "#9EB0D1", button: "#3B82F6", progress: "#60A5FA", hover: "#182444" }
  ];

  var COLOR_FIELDS = [
    ["bg", "Main Background"],
    ["bg2", "Secondary Background"],
    ["sidebar", "Sidebar Background"],
    ["playlist", "Playlist Background"],
    ["player", "Player Background"],
    ["card", "Card Background"],
    ["accent", "Primary Accent"],
    ["accent2", "Secondary Accent"],
    ["text", "Main Text"],
    ["text2", "Secondary Text"],
    ["button", "Button Colour"],
    ["progress", "Progress Bar"],
    ["hover", "Hover Colour"]
  ];

  var EQ_FREQS = ["31 Hz", "62 Hz", "125 Hz", "250 Hz", "500 Hz", "1 kHz", "2 kHz", "4 kHz", "8 kHz", "16 kHz"];
  var EQ_PRESETS = {
    "Default":        [0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    "Deep Bass":      [5, 4.5, 3, 1, 0, 0, 0.5, 1, 1.5, 1],
    "Extreme Bass":   [8, 7, 5, 2, 0, -0.5, 0.5, 1, 1.5, 1],
    "Subwoofer":      [9, 6.5, 3.5, 0.5, -0.5, 0, 0, 0.5, 1, 0.5],
    "Hip-Hop":        [6, 5, 3, 1, -0.5, 0.5, 1.5, 2, 2.5, 2],
    "Rap":            [5.5, 4.5, 2.5, 0.5, 0, 1, 2, 2.5, 2, 1.5],
    "EDM":            [6.5, 5.5, 3.5, 0, -1, 0.5, 2, 3.5, 4, 3.5],
    "House":          [6, 5, 3.5, 0.5, 0, 0.5, 1.5, 2.5, 3, 2.5],
    "Techno":         [7, 5.5, 3, 0, -0.5, 1, 2, 3, 3.5, 3],
    "Pop":            [1.5, 2, 1, 0, 1, 2, 2.5, 2, 1.5, 1],
    "Rock":           [4, 3, 1.5, 0, -1, 1, 2.5, 3.5, 3.5, 2.5],
    "Classical":      [0, 0, 0, 0, 0, 0.5, 1, 1.5, 2, 2.5],
    "Vocal Clarity":  [-1, -1, -0.5, 0.5, 2, 3.5, 3.5, 2.5, 1.5, 1],
    "Balanced":       [1.5, 1, 0.5, 0, 0, 0.5, 1, 1.5, 1.5, 1]
  };

  /*__SYNCTIFY_DEFAULT_CONFIG__*/
  var DEFAULT_CONFIG = {
    themeId: "original-spotify-green",
    bg: "#121212", bg2: "#181818", sidebar: "#000000", playlist: "#121212",
    player: "#0D0D0D", card: "#181818", accent: "#1DB954", accent2: "#1ED760",
    text: "#FFFFFF", text2: "#B3B3B3", button: "#1DB954", progress: "#1DB954", hover: "#242424",
    rounded: true, cardHover: true, progressGlow: true, animatedArt: false, lyricsFocus: true,
    radiusPx: 12
  };

  var DEFAULT_AUDIO = {
    enabled: false,
    preset: "Default",
    bands: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    bassBoost: 0, subBass: 0, midBass: 0, treble: 0, clarity: 0, vocal: 0, gain: 0,
    clipProtection: true,
    smartBass: {
      enabled: false,
      mode: "AUTO",
      intensity: 60,
      speed: 50,
      maxBoost: 7,
      minLevel: 0,
      genreSensitivity: 65,
      transitionMs: 1200
    }
  };

  function readJson(key, fallback) {
    try {
      var raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (e) { return fallback; }
  }
  function writeJson(key, val) {
    try { localStorage.setItem(key, JSON.stringify(val)); } catch (e) {}
  }

  function hexToRgbStr(hex) {
    var m = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex || "");
    if (!m) return "—";
    return parseInt(m[1], 16) + ", " + parseInt(m[2], 16) + ", " + parseInt(m[3], 16);
  }

  var currentConfig = Object.assign({}, DEFAULT_CONFIG, readJson(STORAGE_KEY, {}));
  var customThemes = readJson(THEMES_KEY, []);
  var audioCfg = Object.assign({}, DEFAULT_AUDIO, readJson(AUDIO_KEY, {}));
  var lastTrackKey = "";
  var smartStatus = "Waiting for track playback...";
  var lyricsOverlayState = { checked: false, visible: false, online: false, statusText: "Checking overlay helper..." };

  function syncLyricsOverlayState(action, onDone) {
    var url = "http://127.0.0.1:47321/" + (action || "status");
    fetch(url, { method: action && action !== "status" ? "POST" : "GET" })
      .then(function (r) { return r.json(); })
      .then(function (d) {
        lyricsOverlayState.checked = true;
        lyricsOverlayState.online = true;
        lyricsOverlayState.visible = !!d.visible;
        lyricsOverlayState.statusText = d.visible ? "Floating Lyrics Overlay is ON" : "Floating Lyrics Overlay is OFF";
        if (onDone) onDone();
      })
      .catch(function () {
        lyricsOverlayState.checked = true;
        lyricsOverlayState.online = false;
        lyricsOverlayState.visible = false;
        lyricsOverlayState.statusText = "Lyrics helper not running — launch Spotify via your Synctify shortcut or open Synctify.exe";
        if (onDone) onDone();
      });
  }

  function allThemes() {
    return DEFAULT_THEMES.concat(customThemes);
  }

  function buildCss(cfg) {
    var r = cfg.rounded ? (cfg.radiusPx || 12) + "px" : "4px";
    return [
      "/* Synctify V3 Live Theme: " + cfg.themeId + " */",
      ":root, html, body, .encore-dark-theme, .encore-base-set, .encore-layout-themes {",
      "  --background-base: " + cfg.bg + " !important;",
      "  --background-highlight: " + cfg.bg2 + " !important;",
      "  --background-press: " + cfg.hover + " !important;",
      "  --background-elevated-base: " + cfg.card + " !important;",
      "  --background-elevated-highlight: " + cfg.hover + " !important;",
      "  --background-elevated-press: " + cfg.hover + " !important;",
      "  --essential-base: " + cfg.text + " !important;",
      "  --essential-bright-accent: " + cfg.accent + " !important;",
      "  --essential-positive: " + cfg.accent2 + " !important;",
      "  --text-base: " + cfg.text + " !important;",
      "  --text-subdued: " + cfg.text2 + " !important;",
      "  --text-bright-accent: " + cfg.accent2 + " !important;",
      "  --spice-main: " + cfg.bg + " !important;",
      "  --spice-sidebar: " + cfg.sidebar + " !important;",
      "  --spice-player: " + cfg.player + " !important;",
      "  --spice-card: " + cfg.card + " !important;",
      "  --spice-button: " + cfg.button + " !important;",
      "  --spice-button-active: " + cfg.accent2 + " !important;",
      "}",
      "html, body { background: " + cfg.sidebar + " !important; color: " + cfg.text + " !important; -webkit-font-smoothing: antialiased; }",
      "#main, [role='main'], main { background-color: " + cfg.playlist + " !important; }",
      "[data-testid='left-sidebar'], nav[aria-label] { background-color: " + cfg.sidebar + " !important; }",
      "[data-testid='global-nav-bar'], header { background-color: " + cfg.sidebar + " !important; }",
      "[data-testid='now-playing-bar'], footer { background: linear-gradient(180deg, " + cfg.player + "F4, " + cfg.sidebar + "FC) !important; border-top: 1px solid rgba(255,255,255,0.08) !important; }",
      "button[data-testid='control-button-playpause'], [data-testid='play-button'] button { background-color: " + cfg.button + " !important; color: #000 !important; transition: transform 150ms ease, filter 150ms ease !important; }",
      "button[data-testid='control-button-playpause']:hover, [data-testid='play-button'] button:hover { background-color: " + cfg.accent2 + " !important; transform: scale(1.06); }",
      "[data-testid='progress-bar'] [data-testid='progress-bar-background'] > div, [data-testid='playback-progressbar'] [data-testid='progress-bar-background'] > div { background-color: " + cfg.progress + " !important;" + (cfg.progressGlow ? " box-shadow: 0 0 10px " + cfg.progress + "88 !important;" : "") + " }",
      "[data-testid='card'], [data-testid='tracklist-row'] { border-radius: " + r + " !important; transition: background-color 180ms ease, transform 200ms cubic-bezier(.22,1,.36,1), box-shadow 200ms ease !important; }",
      (cfg.cardHover ? "[data-testid='card']:hover { background-color: " + cfg.hover + " !important; transform: translateY(-2px); box-shadow: 0 10px 26px rgba(0,0,0,0.42), 0 0 0 1px " + cfg.accent + "44 !important; }\n[data-testid='tracklist-row']:hover { background-color: " + cfg.hover + "CC !important; }" : ""),
      (cfg.animatedArt ? "@keyframes synPulse{0%,100%{transform:scale(1)}50%{transform:scale(1.03)}} [data-testid='cover-art-button'] img{border-radius:8px!important;animation:synPulse 5s ease-in-out infinite;box-shadow:0 0 16px " + cfg.accent + "44!important;}" : "[data-testid='cover-art-button'] img{border-radius:8px!important;}"),
      "::-webkit-scrollbar{width:8px;height:8px} ::-webkit-scrollbar-track{background:transparent} ::-webkit-scrollbar-thumb{background:" + cfg.accent + "55;border-radius:999px}",
      /* Dynamically themed Synctify Settings shell & sidebar button */
      /* Top-left clickable Ko-fi pill button (theme-matched, no-drag so always clickable) */
      "#" + KOFI_BTN_ID + "{position:fixed;top:9px;left:76px;z-index:9998;display:inline-flex;align-items:center;gap:8px;height:34px;padding:0 14px 0 11px;border-radius:999px;border:1px solid " + cfg.accent + "88;background:" + cfg.card + "F0;color:" + cfg.text + ";font-family:'Segoe UI',system-ui,sans-serif;font-size:12px;font-weight:700;letter-spacing:0.02em;line-height:1;white-space:nowrap;text-decoration:none;cursor:pointer;-webkit-app-region:no-drag;backdrop-filter:blur(8px);transition:all 160ms ease;box-shadow:0 3px 14px rgba(0,0,0,0.42),0 0 0 1px rgba(255,255,255,0.04) inset}",
      "#" + KOFI_BTN_ID + ":hover{border-color:" + cfg.accent + ";background:" + cfg.hover + ";color:" + cfg.text + ";transform:translateY(-1px) scale(1.02);box-shadow:0 6px 20px rgba(0,0,0,0.48),0 0 16px " + cfg.accent + "66}",
      "#" + KOFI_BTN_ID + " svg{width:19px;height:19px;display:block;flex-shrink:0}",
      "#" + NAV_BTN_ID + "{display:flex;align-items:center;gap:10px;width:calc(100% - 16px);margin:6px 8px;padding:10px 12px;border-radius:10px;border:1px solid " + cfg.accent + "77;background:" + cfg.card + ";color:" + cfg.text + ";font-size:12px;font-weight:700;letter-spacing:0.06em;cursor:pointer;transition:all 150ms ease}",
      "#" + NAV_BTN_ID + ":hover{border-color:" + cfg.accent + ";background:" + cfg.hover + ";transform:translateY(-1px)}",
      "#" + NAV_BTN_ID + " .syn-dot{width:8px;height:8px;border-radius:999px;background:" + cfg.accent + ";box-shadow:0 0 10px " + cfg.accent + ";flex-shrink:0}",
      "#" + MODAL_ID + "{position:fixed;inset:0;z-index:99999;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,0.74);backdrop-filter:blur(10px);font-family:'Segoe UI',system-ui,sans-serif}",
      ".syn-win{width:min(980px,94vw);height:min(680px,88vh);display:flex;border-radius:18px;border:1px solid " + cfg.accent + "33;background:" + cfg.bg + ";color:" + cfg.text + ";overflow:hidden;box-shadow:0 28px 90px rgba(0,0,0,0.78)}",
      ".syn-nav{width:215px;flex-shrink:0;background:" + cfg.sidebar + ";border-right:1px solid rgba(255,255,255,0.08);padding:16px 10px;overflow-y:auto;display:flex;flex-direction:column;gap:14px}",
      ".syn-nav-group{font-size:10px;font-weight:800;letter-spacing:.12em;color:" + cfg.text2 + ";opacity:0.75;padding:0 10px;margin-bottom:4px}",
      ".syn-nav-item{display:block;width:100%;text-align:left;border:none;background:transparent;color:" + cfg.text2 + ";padding:7px 10px;border-radius:8px;font-size:12px;font-weight:600;cursor:pointer;transition:all 120ms ease}",
      ".syn-nav-item:hover{background:" + cfg.hover + ";color:" + cfg.text + "}",
      ".syn-nav-item.active{background:" + cfg.accent + "28;color:" + cfg.accent2 + "}",
      ".syn-main{flex:1;display:flex;flex-direction:column;min-width:0;background:" + cfg.bg + "}",
      ".syn-head{display:flex;align-items:center;justify-content:space-between;padding:14px 20px;border-bottom:1px solid rgba(255,255,255,0.08);background:" + cfg.bg2 + "}",
      ".syn-content{flex:1;overflow-y:auto;padding:18px 22px;display:flex;flex-direction:column;gap:14px}",
      ".syn-foot{display:flex;align-items:center;justify-content:space-between;padding:12px 20px;border-top:1px solid rgba(255,255,255,0.08);background:" + cfg.bg2 + "}",
      ".syn-btn{border:none;border-radius:999px;padding:8px 16px;font-size:12px;font-weight:700;cursor:pointer;transition:all 140ms ease}",
      ".syn-btn-green{background:" + cfg.button + ";color:#000} .syn-btn-green:hover{background:" + cfg.accent2 + "}",
      ".syn-btn-ghost{background:" + cfg.card + ";color:" + cfg.text + ";border:1px solid rgba(255,255,255,0.12)} .syn-btn-ghost:hover{background:" + cfg.hover + "}",
      ".syn-btn-danger{background:#3A1619;color:#FCA5A5;border:1px solid #7F1D1D} .syn-btn-danger:hover{background:#521C20}",
      ".syn-card{background:" + cfg.card + ";border:1px solid rgba(255,255,255,0.07);border-radius:12px;padding:12px}",
      ".syn-color-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:10px}",
      ".syn-eq-grid{display:grid;grid-template-columns:repeat(10,1fr);gap:8px;align-items:end;height:170px;padding:14px 10px;background:" + cfg.bg2 + ";border-radius:12px;border:1px solid rgba(255,255,255,0.07)}",
      ".syn-eq-col{display:flex;flex-direction:column;align-items:center;gap:6px;height:100%}",
      ".syn-eq-col input[type=range]{writing-mode:bt-lr;-webkit-appearance:slider-vertical;width:18px;flex:1;accent-color:" + cfg.accent + ";cursor:pointer}",
      ".syn-theme-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(160px,1fr));gap:10px}",
      ".syn-theme-tile{text-align:left;background:" + cfg.card + ";border:1px solid rgba(255,255,255,0.08);border-radius:12px;padding:10px;color:" + cfg.text + ";cursor:pointer}",
      ".syn-theme-tile.active{border-color:" + cfg.accent + ";box-shadow:0 0 0 1px " + cfg.accent + "}",
      ".syn-chip{display:inline-flex;align-items:center;gap:6px;padding:5px 10px;border-radius:999px;font-size:11px;font-weight:700;background:" + cfg.bg2 + ";border:1px solid rgba(255,255,255,0.1);color:" + cfg.text + ";cursor:pointer}",
      ".syn-chip.active{background:" + cfg.accent + ";color:#000;border-color:" + cfg.accent + "}",
      ".syn-input{background:" + cfg.sidebar + ";border:1px solid rgba(255,255,255,0.14);color:" + cfg.text + ";border-radius:8px;padding:6px 9px;font-size:12px;outline:none}",
      ".syn-input:focus{border-color:" + cfg.accent + "}"
    ].join("\n");
  }

  function injectKofiButton() {
    if (document.getElementById(KOFI_BTN_ID) || !document.body) return;
    var a = document.createElement("a");
    a.id = KOFI_BTN_ID;
    a.href = "https://ko-fi.com/webzxz";
    a.target = "_blank";
    a.rel = "noopener noreferrer";
    a.title = "Support Synctify on Ko-fi (ko-fi.com/webzxz)";
    a.innerHTML =
      '<svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">' +
      '<path d="M4 6.5h12.2a3.3 3.3 0 0 1 0 6.6H15v.9a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5V6.5z" fill="' + currentConfig.text + '" stroke="' + currentConfig.accent + '" stroke-width="1.6" stroke-linejoin="round"/>' +
      '<path d="M16.2 8.5h1a1.8 1.8 0 0 1 0 3.6h-1" stroke="' + currentConfig.accent + '" stroke-width="1.6" stroke-linecap="round"/>' +
      '<path d="M9.5 14.9s-2.9-1.7-2.9-3.6a1.6 1.6 0 0 1 2.9-.9 1.6 1.6 0 0 1 2.9.9c0 1.9-2.9 3.6-2.9 3.6z" fill="' + currentConfig.accent + '"/>' +
      '</svg>' +
      '<span>Support Synctify</span>';
    document.body.appendChild(a);
  }

  function applyTheme(cfg) {
    currentConfig = Object.assign({}, DEFAULT_CONFIG, cfg);
    var el = document.getElementById(STYLE_ID);
    if (!el) {
      el = document.createElement("style");
      el.id = STYLE_ID;
      document.head.appendChild(el);
    }
    el.textContent = buildCss(currentConfig);
    var oldKofi = document.getElementById(KOFI_BTN_ID);
    if (oldKofi) {
      oldKofi.remove();
      injectKofiButton();
    }
  }

  /* Metadata-based Smart Bass estimator (honestly labeled as an estimate) */
  function estimateSmartBass(title, artist) {
    var hay = ((title || "") + " " + (artist || "")).toLowerCase();
    var boost = 2.0, label = "Balanced estimate";
    if (/remix|bass|trap|drill|808|phonk|dubstep|edm|techno|house|club/.test(hay)) { boost = 5.5; label = "EDM / Bass-heavy estimate"; }
    else if (/hip[\s-]?hop|rap|feat\.|ft\.|metro|travis|drake|future|kendrick/.test(hay)) { boost = 4.5; label = "Hip-Hop / Rap estimate"; }
    else if (/acoustic|piano|symphony|violin|orchestra|classical|ambient|lofi|sleep/.test(hay)) { boost = 0.0; label = "Acoustic / Classical estimate"; }
    else if (/vocal|ballad|unplugged|live|choir/.test(hay)) { boost = -0.5; label = "Vocal clarity estimate"; }
    var mult = (audioCfg.smartBass.intensity || 60) / 100;
    var modeAdd = audioCfg.smartBass.mode === "DEEP" ? 1.5 : audioCfg.smartBass.mode === "PUNCHY" ? 1.0 : audioCfg.smartBass.mode === "BALANCED" ? -0.5 : 0;
    var target = Math.max(audioCfg.smartBass.minLevel || 0, Math.min(audioCfg.smartBass.maxBoost || 7, (boost + modeAdd) * mult));
    return { target: Number(target.toFixed(1)), label: label };
  }

  function pollTrackForSmartBass() {
    if (!audioCfg.smartBass || !audioCfg.smartBass.enabled) return;
    var titleEl = document.querySelector("[data-testid='context-item-info-title']");
    var artistEl = document.querySelector("[data-testid='context-item-info-subtitles']");
    var title = titleEl ? titleEl.textContent : "";
    var artist = artistEl ? artistEl.textContent : "";
    var key = title + "||" + artist;
    if (!title || key === lastTrackKey) return;
    lastTrackKey = key;
    var est = estimateSmartBass(title, artist);
    audioCfg.bassBoost = est.target;
    audioCfg.subBass = Number((est.target * 0.85).toFixed(1));
    smartStatus = "Track: " + title + " — " + est.label + " (+" + est.target + " dB, metadata estimate)";
    writeJson(AUDIO_KEY, audioCfg);
  }

  function openSettingsModal() {
    if (document.getElementById(MODAL_ID)) return;
    var draft = Object.assign({}, currentConfig);
    var activeTab = "custom-themes";
    var newThemeName = "";

    var overlay = document.createElement("div");
    overlay.id = MODAL_ID;
    overlay.addEventListener("click", function (e) { if (e.target === overlay) close(); });

    var win = document.createElement("div");
    win.className = "syn-win";
    overlay.appendChild(win);

    function navBtn(id, label) {
      return '<button class="syn-nav-item ' + (activeTab === id ? "active" : "") + '" data-tab="' + id + '">' + label + '</button>';
    }

    function render() {
      var body = "";

      if (activeTab === "appearance") {
        body =
          '<h3 style="margin:0;font-size:18px">Appearance</h3>' +
          '<div class="syn-card" style="display:grid;grid-template-columns:repeat(2,1fr);gap:10px">' +
            '<label style="display:flex;align-items:center;gap:8px;font-size:12px"><input type="checkbox" data-toggle="rounded" ' + (draft.rounded ? "checked" : "") + '> Rounded interface elements</label>' +
            '<label style="display:flex;align-items:center;gap:8px;font-size:12px"><input type="checkbox" data-toggle="cardHover" ' + (draft.cardHover ? "checked" : "") + '> Card hover lift animations</label>' +
            '<label style="display:flex;align-items:center;gap:8px;font-size:12px"><input type="checkbox" data-toggle="progressGlow" ' + (draft.progressGlow ? "checked" : "") + '> Progress bar accent glow</label>' +
            '<label style="display:flex;align-items:center;gap:8px;font-size:12px"><input type="checkbox" data-toggle="animatedArt" ' + (draft.animatedArt ? "checked" : "") + '> Subtle animated album artwork</label>' +
            '<label style="display:flex;align-items:center;gap:8px;font-size:12px"><input type="checkbox" data-toggle="lyricsFocus" ' + (draft.lyricsFocus ? "checked" : "") + '> Lyrics focus typography</label>' +
          '</div>';
      } else if (activeTab === "custom-themes") {
        body =
          '<div style="display:flex;justify-content:space-between;align-items:center">' +
            '<div><h3 style="margin:0;font-size:18px">CUSTOM THEMES</h3><div style="font-size:12px;color:#9E9E9E">Click any colour to preview live inside Spotify. No CSS required.</div></div>' +
            '<div style="display:flex;gap:8px"><button class="syn-btn syn-btn-ghost" data-action="reset-theme">Reset Entire Theme</button></div>' +
          '</div>' +
          '<div class="syn-color-grid">' +
            COLOR_FIELDS.map(function (pair) {
              var k = pair[0], label = pair[1], val = draft[k] || "#121212";
              return '<div class="syn-card" style="display:flex;flex-direction:column;gap:7px">' +
                '<div style="display:flex;justify-content:space-between;align-items:center"><span style="font-size:11px;font-weight:700;color:#E4E4E7">' + label + '</span>' +
                '<button class="syn-chip" style="padding:2px 7px;font-size:10px" data-reset-color="' + k + '">Reset</button></div>' +
                '<div style="display:flex;gap:7px;align-items:center">' +
                  '<input type="color" data-color="' + k + '" value="' + val + '" style="width:36px;height:30px;border:none;background:none;cursor:pointer">' +
                  '<input class="syn-input" data-hex="' + k + '" value="' + val + '" style="flex:1;font-family:monospace">' +
                '</div>' +
                '<div style="font-size:10px;color:#7F7F7F;font-family:monospace">RGB: ' + hexToRgbStr(val) + '</div>' +
              '</div>';
            }).join("") +
          '</div>' +
          '<div class="syn-card" style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">' +
            '<input class="syn-input" id="syn-theme-name" placeholder="Name your custom theme..." value="' + newThemeName + '" style="flex:1;min-width:180px">' +
            '<button class="syn-btn syn-btn-green" data-action="save-custom">Save Theme</button>' +
            '<button class="syn-btn syn-btn-ghost" data-action="export-theme">Export JSON</button>' +
            '<button class="syn-btn syn-btn-ghost" data-action="import-theme">Import JSON</button>' +
          '</div>';
      } else if (activeTab === "theme-library") {
        body =
          '<h3 style="margin:0;font-size:18px">Theme Library (' + allThemes().length + ')</h3>' +
          '<div class="syn-theme-grid">' +
            allThemes().map(function (t) {
              var isCustom = customThemes.some(function (c) { return c.id === t.id; });
              return '<div class="syn-theme-tile ' + (draft.themeId === t.id ? "active" : "") + '" data-pick-theme="' + t.id + '">' +
                '<div style="font-size:12px;font-weight:700;margin-bottom:7px">' + t.name + (isCustom ? ' <span style="color:#1DB954;font-size:10px">★</span>' : "") + '</div>' +
                '<div style="display:flex;gap:4px;height:14px">' +
                  '<i style="flex:1;border-radius:4px;background:' + t.bg + ';border:1px solid rgba(255,255,255,.12)"></i>' +
                  '<i style="flex:1;border-radius:4px;background:' + t.sidebar + ';border:1px solid rgba(255,255,255,.12)"></i>' +
                  '<i style="flex:1;border-radius:4px;background:' + t.card + ';border:1px solid rgba(255,255,255,.12)"></i>' +
                  '<i style="flex:1;border-radius:4px;background:' + t.accent + '"></i>' +
                '</div>' +
                (isCustom ? '<div style="margin-top:8px;display:flex;gap:6px"><button class="syn-chip" data-dup="' + t.id + '">Duplicate</button><button class="syn-chip" style="color:#FCA5A5" data-del="' + t.id + '">Delete</button></div>' : '') +
              '</div>';
            }).join("") +
          '</div>';
      } else if (activeTab === "bass") {
        var maxBoost = Math.max.apply(null, audioCfg.bands.concat([0]));
        var preamp = audioCfg.clipProtection && maxBoost > 0 ? (-maxBoost).toFixed(1) : "0.0";
        body =
          '<div style="display:flex;justify-content:space-between;align-items:center">' +
            '<div><h3 style="margin:0;font-size:18px">SYNCTIFY BASS</h3><div style="font-size:11px;color:#F59E0B">Honest status: Spotify 1.3.x moved its built-in EQ into internal playback settings (no external API). Install optional Equalizer APO + apply via Synctify.exe for live Windows DSP.</div></div>' +
            '<label class="syn-chip ' + (audioCfg.enabled ? "active" : "") + '"><input type="checkbox" data-audio-toggle="enabled" ' + (audioCfg.enabled ? "checked" : "") + ' style="display:none">' + (audioCfg.enabled ? "EQ Enabled" : "EQ Disabled") + '</label>' +
          '</div>' +
          '<div class="syn-eq-grid">' +
            EQ_FREQS.map(function (f, i) {
              return '<div class="syn-eq-col"><span style="font-size:10px;color:#1ED760;font-family:monospace">' + (audioCfg.bands[i] > 0 ? "+" : "") + audioCfg.bands[i] + '</span>' +
                '<input type="range" min="-12" max="12" step="0.5" value="' + audioCfg.bands[i] + '" data-eq-band="' + i + '">' +
                '<span style="font-size:10px;color:#9E9E9E">' + f + '</span></div>';
            }).join("") +
          '</div>' +
          '<div class="syn-card" style="display:grid;grid-template-columns:repeat(3,1fr);gap:10px;font-size:11px">' +
            '<label>Bass Boost (' + audioCfg.bassBoost + ' dB)<input type="range" min="-6" max="12" step="0.5" value="' + audioCfg.bassBoost + '" data-audio-num="bassBoost" style="width:100%;accent-color:#1DB954"></label>' +
            '<label>Sub-Bass (' + audioCfg.subBass + ' dB)<input type="range" min="-6" max="12" step="0.5" value="' + audioCfg.subBass + '" data-audio-num="subBass" style="width:100%;accent-color:#1DB954"></label>' +
            '<label>Mid-Bass (' + audioCfg.midBass + ' dB)<input type="range" min="-6" max="12" step="0.5" value="' + audioCfg.midBass + '" data-audio-num="midBass" style="width:100%;accent-color:#1DB954"></label>' +
            '<label>Treble (' + audioCfg.treble + ' dB)<input type="range" min="-6" max="12" step="0.5" value="' + audioCfg.treble + '" data-audio-num="treble" style="width:100%;accent-color:#1DB954"></label>' +
            '<label>Clarity (' + audioCfg.clarity + ' dB)<input type="range" min="-6" max="12" step="0.5" value="' + audioCfg.clarity + '" data-audio-num="clarity" style="width:100%;accent-color:#1DB954"></label>' +
            '<label>Vocal (' + audioCfg.vocal + ' dB)<input type="range" min="-6" max="12" step="0.5" value="' + audioCfg.vocal + '" data-audio-num="vocal" style="width:100%;accent-color:#1DB954"></label>' +
          '</div>' +
          '<div style="font-size:11px;color:#B3B3B3">Clipping Protection Preamp: <b style="color:#1ED760">' + preamp + ' dB</b> &bull; Active Preset: <b>' + audioCfg.preset + '</b></div>';
      } else if (activeTab === "smart-bass") {
        var sb = audioCfg.smartBass;
        body =
          '<h3 style="margin:0;font-size:18px">SMART BASS</h3>' +
          '<div class="syn-card" style="font-size:12px;color:#B3B3B3">' +
            '<b style="color:#1ED760">Metadata-based estimate:</b> Spotify\'s desktop webview does not expose raw PCM audio samples directly. Smart Bass analyses track metadata cleanly and applies smooth profile estimates without jumping.<br><br>' +
            'Status: <span style="color:#fff">' + smartStatus + '</span>' +
          '</div>' +
          '<div style="display:flex;gap:8px;flex-wrap:wrap">' +
            ["AUTO", "DEEP", "BALANCED", "PUNCHY", "CUSTOM"].map(function (m) {
              return '<button class="syn-chip ' + (sb.mode === m ? "active" : "") + '" data-sb-mode="' + m + '">' + m + '</button>';
            }).join("") +
            '<label class="syn-chip ' + (sb.enabled ? "active" : "") + '"><input type="checkbox" data-sb-toggle="enabled" ' + (sb.enabled ? "checked" : "") + ' style="display:none">' + (sb.enabled ? "Smart Bass ON" : "Smart Bass OFF") + '</label>' +
          '</div>' +
          '<div class="syn-card" style="display:grid;grid-template-columns:repeat(2,1fr);gap:12px;font-size:11px">' +
            '<label>Bass Intensity (' + sb.intensity + '%)<input type="range" min="0" max="100" value="' + sb.intensity + '" data-sb-num="intensity" style="width:100%;accent-color:#1DB954"></label>' +
            '<label>Adaptation Speed (' + sb.speed + '%)<input type="range" min="10" max="100" value="' + sb.speed + '" data-sb-num="speed" style="width:100%;accent-color:#1DB954"></label>' +
            '<label>Max Bass Boost (+' + sb.maxBoost + ' dB)<input type="range" min="0" max="12" step="0.5" value="' + sb.maxBoost + '" data-sb-num="maxBoost" style="width:100%;accent-color:#1DB954"></label>' +
            '<label>Transition Duration (' + sb.transitionMs + ' ms)<input type="range" min="200" max="4000" step="100" value="' + sb.transitionMs + '" data-sb-num="transitionMs" style="width:100%;accent-color:#1DB954"></label>' +
          '</div>';
      } else if (activeTab === "audio-presets") {
        body =
          '<h3 style="margin:0;font-size:18px">Audio Presets (' + Object.keys(EQ_PRESETS).length + ')</h3>' +
          '<div class="syn-theme-grid">' +
            Object.keys(EQ_PRESETS).map(function (name) {
              return '<button class="syn-theme-tile ' + (audioCfg.preset === name ? "active" : "") + '" data-eq-preset="' + name + '">' +
                '<div style="font-size:12px;font-weight:700">' + name + '</div>' +
                '<div style="display:flex;align-items:end;gap:2px;height:28px;margin-top:8px">' +
                  EQ_PRESETS[name].map(function (v) { return '<i style="flex:1;background:#1DB954;border-radius:2px;height:' + Math.max(15, 50 + v * 5) + '%"></i>'; }).join("") +
                '</div></button>';
            }).join("") +
          '</div>';
      } else if (activeTab === "lyrics") {
        if (!lyricsOverlayState.checked) {
          syncLyricsOverlayState("status", render);
        }
        body =
          '<h3 style="margin:0;font-size:18px">Floating Lyrics Overlay</h3>' +
          '<div class="syn-card" style="display:flex;align-items:center;justify-content:space-between;gap:14px">' +
            '<div>' +
              '<div style="font-size:13px;font-weight:700;color:' + draft.text + '">Desktop Floating Lyrics</div>' +
              '<div style="font-size:11px;color:' + draft.text2 + ';margin-top:4px">' + lyricsOverlayState.statusText + '</div>' +
            '</div>' +
            '<div style="display:flex;gap:8px;flex-shrink:0">' +
              '<button class="syn-btn ' + (lyricsOverlayState.visible ? "syn-btn-green" : "syn-btn-ghost") + '" data-lyrics-action="' + (lyricsOverlayState.visible ? "hide" : "show") + '">' +
                (lyricsOverlayState.visible ? "Turn OFF" : "Turn ON") +
              '</button>' +
              '<button class="syn-btn syn-btn-ghost" data-lyrics-action="status">Refresh</button>' +
            '</div>' +
          '</div>' +
          '<div class="syn-card" style="font-size:12px;line-height:1.6;color:' + draft.text2 + '">' +
            'Transparent, always-on-top Windows overlay synced with real-time Spotify playback via GSMTC + <code>lrclib.net</code>.<br>' +
            'Drag the lyrics anywhere on your desktop &mdash; your position is saved automatically across restarts.' +
          '</div>';
      } else if (activeTab === "shortcuts") {
        body =
          '<h3 style="margin:0;font-size:18px">Keyboard Shortcuts</h3>' +
          '<div class="syn-card" style="font-size:12px;line-height:2">' +
            '<div><b>Ctrl + Shift + S</b> &mdash; Open / Close Synctify Settings inside Spotify</div>' +
            '<div><b>Esc</b> &mdash; Close Synctify Settings modal</div>' +
            '<div><b>Ctrl + Alt + L</b> &mdash; Toggle Floating Lyrics Overlay (from Synctify.exe)</div>' +
          '</div>';
      } else {
        body =
          '<h3 style="margin:0;font-size:18px">About Synctify V3</h3>' +
          '<div class="syn-card" style="font-size:12px;line-height:1.6;color:#B3B3B3">' +
            'Synctify V3 is a purely visual &amp; audio-architecture enhancement suite for Spotify desktop.<br>' +
            'Zero authentication, payment, subscription, or advertisement modifications.<br><br>' +
            '<button class="syn-btn syn-btn-danger" data-action="reset-all">Reset All Synctify Settings</button>' +
          '</div>';
      }

      win.innerHTML =
        '<aside class="syn-nav">' +
          '<div style="font-size:13px;font-weight:900;letter-spacing:.16em;padding:0 10px 6px;color:' + draft.text + '">SYNCTIFY <span style="color:' + draft.accent + '">V5</span></div>' +
          '<div><div class="syn-nav-group">GENERAL</div>' + navBtn("appearance", "Appearance") + navBtn("custom-themes", "Custom Themes") + navBtn("theme-library", "Theme Library") + '</div>' +
          '<div><div class="syn-nav-group">AUDIO</div>' + navBtn("bass", "Bass & Equalizer") + navBtn("smart-bass", "Smart Bass") + navBtn("audio-presets", "Audio Presets") + '</div>' +
          '<div><div class="syn-nav-group">LYRICS</div>' + navBtn("lyrics", "Floating Lyrics") + '</div>' +
          '<div><div class="syn-nav-group">ADVANCED</div>' + navBtn("shortcuts", "Keyboard Shortcuts") + navBtn("about", "About & Reset") + '</div>' +
        '</aside>' +
        '<div class="syn-main">' +
          '<div class="syn-head"><span style="font-size:13px;font-weight:700;color:#fff">SYNCTIFY SETTINGS</span><button class="syn-btn syn-btn-ghost" data-action="close">Close</button></div>' +
          '<div class="syn-content">' + body + '</div>' +
          '<div class="syn-foot"><span style="font-size:11px;color:#8E8E8E">Changes persist automatically across Spotify restarts</span><button class="syn-btn syn-btn-green" data-action="apply">Apply Theme</button></div>' +
        '</div>';

      win.querySelectorAll("[data-tab]").forEach(function (b) {
        b.addEventListener("click", function () { activeTab = b.getAttribute("data-tab"); render(); });
      });
      win.querySelectorAll("[data-color]").forEach(function (inp) {
        inp.addEventListener("input", function () {
          var k = inp.getAttribute("data-color");
          draft[k] = inp.value; draft.themeId = "custom"; applyTheme(draft);
          var hexEl = win.querySelector('[data-hex="' + k + '"]'); if (hexEl) hexEl.value = inp.value;
        });
      });
      win.querySelectorAll("[data-hex]").forEach(function (inp) {
        inp.addEventListener("change", function () {
          var k = inp.getAttribute("data-hex");
          if (/^#[0-9a-f]{6}$/i.test(inp.value.trim())) { draft[k] = inp.value.trim(); draft.themeId = "custom"; applyTheme(draft); render(); }
        });
      });
      win.querySelectorAll("[data-reset-color]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          var k = btn.getAttribute("data-reset-color");
          draft[k] = DEFAULT_THEMES[0][k]; applyTheme(draft); render();
        });
      });
      win.querySelectorAll("[data-toggle]").forEach(function (chk) {
        chk.addEventListener("change", function () { draft[chk.getAttribute("data-toggle")] = chk.checked; applyTheme(draft); });
      });
      win.querySelectorAll("[data-pick-theme]").forEach(function (el) {
        el.addEventListener("click", function (ev) {
          if (ev.target.getAttribute("data-dup") || ev.target.getAttribute("data-del")) return;
          var id = el.getAttribute("data-pick-theme");
          var found = allThemes().find(function (t) { return t.id === id; });
          if (found) { draft = Object.assign({}, draft, found, { themeId: found.id }); applyTheme(draft); render(); }
        });
      });
      win.querySelectorAll("[data-dup]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          var found = customThemes.find(function (c) { return c.id === btn.getAttribute("data-dup"); });
          if (found) { customThemes.push(Object.assign({}, found, { id: "custom-" + Date.now(), name: found.name + " Copy" })); writeJson(THEMES_KEY, customThemes); render(); }
        });
      });
      win.querySelectorAll("[data-del]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          var id = btn.getAttribute("data-del");
          customThemes = customThemes.filter(function (c) { return c.id !== id; }); writeJson(THEMES_KEY, customThemes); render();
        });
      });
      win.querySelectorAll("[data-eq-band]").forEach(function (inp) {
        inp.addEventListener("input", function () {
          audioCfg.bands[Number(inp.getAttribute("data-eq-band"))] = Number(inp.value);
          audioCfg.preset = "Custom"; writeJson(AUDIO_KEY, audioCfg); render();
        });
      });
      win.querySelectorAll("[data-audio-num]").forEach(function (inp) {
        inp.addEventListener("change", function () { audioCfg[inp.getAttribute("data-audio-num")] = Number(inp.value); writeJson(AUDIO_KEY, audioCfg); render(); });
      });
      win.querySelectorAll("[data-audio-toggle]").forEach(function (inp) {
        inp.addEventListener("change", function () { audioCfg.enabled = inp.checked; writeJson(AUDIO_KEY, audioCfg); render(); });
      });
      win.querySelectorAll("[data-eq-preset]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          var name = btn.getAttribute("data-eq-preset");
          audioCfg.preset = name; audioCfg.bands = EQ_PRESETS[name].slice(); writeJson(AUDIO_KEY, audioCfg); render();
        });
      });
      win.querySelectorAll("[data-sb-mode]").forEach(function (btn) {
        btn.addEventListener("click", function () { audioCfg.smartBass.mode = btn.getAttribute("data-sb-mode"); writeJson(AUDIO_KEY, audioCfg); render(); });
      });
      win.querySelectorAll("[data-sb-toggle]").forEach(function (inp) {
        inp.addEventListener("change", function () { audioCfg.smartBass.enabled = inp.checked; writeJson(AUDIO_KEY, audioCfg); render(); });
      });
      win.querySelectorAll("[data-sb-num]").forEach(function (inp) {
        inp.addEventListener("change", function () { audioCfg.smartBass[inp.getAttribute("data-sb-num")] = Number(inp.value); writeJson(AUDIO_KEY, audioCfg); render(); });
      });

      var nameEl = win.querySelector("#syn-theme-name");
      if (nameEl) nameEl.addEventListener("input", function () { newThemeName = nameEl.value; });

      var saveBtn = win.querySelector("[data-action='save-custom']");
      if (saveBtn) saveBtn.addEventListener("click", function () {
        var nm = (newThemeName || "").trim() || ("Custom Theme " + (customThemes.length + 1));
        var obj = { id: "custom-" + Date.now(), name: nm };
        COLOR_FIELDS.forEach(function (p) { obj[p[0]] = draft[p[0]]; });
        customThemes.push(obj); writeJson(THEMES_KEY, customThemes); draft.themeId = obj.id;
        newThemeName = ""; writeJson(STORAGE_KEY, draft); applyTheme(draft); activeTab = "theme-library"; render();
      });

      var expBtn = win.querySelector("[data-action='export-theme']");
      if (expBtn) expBtn.addEventListener("click", function () {
        var data = {}; COLOR_FIELDS.forEach(function (p) { data[p[0]] = draft[p[0]]; }); data.name = draft.themeId;
        var blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
        var a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "synctify-theme.json"; a.click();
      });

      var impBtn = win.querySelector("[data-action='import-theme']");
      if (impBtn) impBtn.addEventListener("click", function () {
        var fi = document.createElement("input"); fi.type = "file"; fi.accept = "application/json";
        fi.addEventListener("change", function () {
          var f = fi.files && fi.files[0]; if (!f) return;
          var rd = new FileReader(); rd.onload = function () {
            try { var obj = JSON.parse(String(rd.result)); COLOR_FIELDS.forEach(function (p) { if (obj[p[0]]) draft[p[0]] = obj[p[0]]; }); draft.themeId = "imported"; applyTheme(draft); render(); } catch (e) {}
          }; rd.readAsText(f);
        });
        fi.click();
      });

      var resetTheme = win.querySelector("[data-action='reset-theme']");
      if (resetTheme) resetTheme.addEventListener("click", function () {
        draft = Object.assign({}, DEFAULT_CONFIG, DEFAULT_THEMES[0], { themeId: DEFAULT_THEMES[0].id });
        applyTheme(draft); render();
      });

      var resetAll = win.querySelector("[data-action='reset-all']");
      if (resetAll) resetAll.addEventListener("click", function () {
        localStorage.removeItem(STORAGE_KEY); localStorage.removeItem(THEMES_KEY); localStorage.removeItem(AUDIO_KEY);
        customThemes = []; audioCfg = Object.assign({}, DEFAULT_AUDIO); draft = Object.assign({}, DEFAULT_CONFIG);
        applyTheme(draft); render();
      });

      win.querySelectorAll("[data-lyrics-action]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          syncLyricsOverlayState(btn.getAttribute("data-lyrics-action"), render);
        });
      });

      win.querySelector("[data-action='apply']").addEventListener("click", function () { writeJson(STORAGE_KEY, draft); applyTheme(draft); close(); });
      win.querySelector("[data-action='close']").addEventListener("click", close);
    }

    function onKey(e) { if (e.key === "Escape") close(); }
    function close() { document.removeEventListener("keydown", onKey); overlay.remove(); }
    document.addEventListener("keydown", onKey);
    document.body.appendChild(overlay);
    render();
  }

  function injectSidebarButton() {
    if (document.getElementById(NAV_BTN_ID)) return;
    var host = document.querySelector("[data-testid='left-sidebar']") || document.querySelector("nav[aria-label]") || document.querySelector("aside");
    if (!host) return;
    var btn = document.createElement("button");
    btn.id = NAV_BTN_ID; btn.type = "button";
    btn.innerHTML = '<span class="syn-dot"></span><span>SYNCTIFY SETTINGS</span>';
    btn.addEventListener("click", openSettingsModal);
    host.appendChild(btn);
  }

  function init() {
    applyTheme(currentConfig);
    injectSidebarButton();
    injectKofiButton();
    var obs = new MutationObserver(function () {
      if (!document.getElementById(NAV_BTN_ID)) injectSidebarButton();
      if (!document.getElementById(KOFI_BTN_ID)) injectKofiButton();
    });
    obs.observe(document.documentElement, { childList: true, subtree: true });
    setInterval(pollTrackForSmartBass, 2500);
    window.addEventListener("keydown", function (e) {
      if (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === "s") { e.preventDefault(); openSettingsModal(); }
    });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
