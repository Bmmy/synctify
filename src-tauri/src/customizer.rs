use crate::backup;
use crate::config::{self, SynctifyConfig};
use crate::logger;
use crate::shortcuts;
use crate::spotify;
use chrono::Local;
use regex::Regex;
use serde::{Deserialize, Serialize};
use std::fs::{self, File};
use std::io::{Read, Write};
use std::path::{Path, PathBuf};
use tauri::{AppHandle, Emitter};
use zip::write::SimpleFileOptions;
use zip::{CompressionMethod, ZipArchive, ZipWriter};

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct InstallProgressEvent {
    pub stage_id: String,
    pub label: String,
    pub status: String, // "pending" | "active" | "done" | "error"
    pub progress: u8,   // 0..100
    pub detail: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct InstallResult {
    pub success: bool,
    pub spotify_version: Option<String>,
    pub backup_id: Option<String>,
    pub css_bytes: usize,
    pub spicetify_exported: bool,
    pub installed_at: String,
    pub message: String,
    pub applied_features: Vec<String>,
    pub failed_features: Vec<String>,
    pub shortcuts_updated: usize,
    pub config_saved: bool,
    pub verification_passed: bool,
}

fn emit_stage(app: &AppHandle, stage_id: &str, label: &str, status: &str, progress: u8, detail: &str) {
    let payload = InstallProgressEvent {
        stage_id: stage_id.to_string(),
        label: label.to_string(),
        status: status.to_string(),
        progress,
        detail: detail.to_string(),
    };
    let _ = app.emit("install-progress", payload);
}

fn theme_palette(preset: &str) -> (&'static str, &'static str, &'static str, &'static str, &'static str, &'static str, &'static str, &'static str, &'static str, &'static str) {
    // (accent, accentHover, bg, sidebar, player, card, elevated, text, subtext, border)
    match preset {
        "amoled-black" => ("#1ED760", "#39E879", "#000000", "#000000", "#050505", "#0A0A0C", "#141418", "#FFFFFF", "#9E9EA8", "rgba(255,255,255,0.08)"),
        "midnight-purple" => ("#9147FF", "#AB6FFF", "#0B0912", "#07060C", "#090710", "#151221", "#201B33", "#FFFFFF", "#A49CB8", "rgba(145,71,255,0.18)"),
        "deep-purple" => ("#A855F7", "#C084FC", "#120A1E", "#0B0614", "#0E0818", "#1D1230", "#291A42", "#FFFFFF", "#B8A5D4", "rgba(168,85,247,0.20)"),
        "ocean-blue" => ("#0EA5E9", "#38BDF8", "#07131D", "#050D14", "#061018", "#0F2130", "#173044", "#F8FAFC", "#94B3C8", "rgba(14,165,233,0.18)"),
        "crimson-red" => ("#E11D48", "#FB7185", "#12080A", "#0A0406", "#0E0608", "#1F0F14", "#2E161E", "#FFFFFF", "#C4A0A8", "rgba(225,29,72,0.18)"),
        "rose-pink" => ("#EC4899", "#F472B6", "#130A11", "#0B050A", "#0F070D", "#21111E", "#30192B", "#FFF5FA", "#C9A6BC", "rgba(236,72,153,0.18)"),
        "sunset-orange" => ("#F97316", "#FB923C", "#120C08", "#0B0705", "#0E0906", "#1F150E", "#2E2016", "#FFFBF5", "#C4B09E", "rgba(249,115,22,0.18)"),
        "emerald-green" => ("#10B981", "#34D399", "#07120F", "#040C0A", "#06100D", "#0E211C", "#16312A", "#F3FFF9", "#98BFB2", "rgba(16,185,129,0.18)"),
        "arctic-blue" => ("#38BDF8", "#7DD3FC", "#0A1016", "#060B10", "#080E14", "#121C26", "#1B2938", "#F0F9FF", "#9DB5C9", "rgba(56,189,248,0.18)"),
        "monochrome" => ("#FFFFFF", "#E4E4E7", "#0A0A0A", "#050505", "#070707", "#141414", "#222222", "#FFFFFF", "#A1A1AA", "rgba(255,255,255,0.10)"),
        "dark-grey" => ("#94A3B8", "#CBD5E1", "#161618", "#101012", "#121214", "#202024", "#2B2B30", "#F4F4F5", "#A1A1AA", "rgba(255,255,255,0.08)"),
        "lavender" => ("#B794F6", "#D6BCFA", "#110F18", "#0A0910", "#0D0B14", "#1B1826", "#272236", "#FAF7FF", "#B6ACC9", "rgba(183,148,246,0.18)"),
        "neon-green" => ("#39FF14", "#6EFF52", "#080D08", "#050805", "#060A06", "#101A10", "#182718", "#F6FFF4", "#9DBB99", "rgba(57,255,20,0.18)"),
        "cyberpunk" => ("#F72585", "#FFD60A", "#0C0914", "#07050D", "#090611", "#171126", "#23193A", "#FFFFFF", "#B8A9D9", "rgba(247,37,133,0.22)"),
        "midnight-blue" => ("#3B82F6", "#60A5FA", "#080C18", "#050811", "#060A14", "#10182E", "#182444", "#F8FAFF", "#9EB0D1", "rgba(59,130,246,0.18)"),
        "midnight-emerald" => ("#1ED760", "#2CE56F", "#0A0D0C", "#060908", "#080B0A", "#121715", "#19211E", "#FFFFFF", "#A6B5AE", "rgba(30,215,96,0.16)"),
        _ => ("#1DB954", "#1ED760", "#121212", "#000000", "#0D0D0D", "#181818", "#242424", "#FFFFFF", "#B3B3B3", "rgba(255,255,255,0.06)"),
    }
}

pub fn build_settings_js(cfg: &SynctifyConfig) -> String {
    let base = include_str!("../assets/synctify-settings.js");
    let (accent, accent_hover, bg, sidebar, player, card, elevated, text, subtext, _border) =
        theme_palette(&cfg.theme_preset);
    let default_json = serde_json::json!({
        "themeId": cfg.theme_preset,
        "bg": bg,
        "bg2": card,
        "sidebar": sidebar,
        "playlist": bg,
        "player": player,
        "card": card,
        "accent": accent,
        "accent2": accent_hover,
        "text": text,
        "text2": subtext,
        "button": accent,
        "progress": accent,
        "hover": elevated,
        "rounded": true,
        "cardHover": cfg.enhanced_cards,
        "progressGlow": true,
        "animatedArt": false,
        "lyricsFocus": cfg.improved_typography,
        "radiusPx": 12
    });
    let re = Regex::new(r"(?s)/\*__SYNCTIFY_DEFAULT_CONFIG__\*/\s*var DEFAULT_CONFIG = \{.*?\};").unwrap();
    let replacement = format!("var DEFAULT_CONFIG = {};", default_json);
    re.replace(base, replacement.as_str()).to_string()
}

pub fn generate_css(cfg: &SynctifyConfig) -> String {
    let (accent, accent_hover, surface_base, _sidebar, _player, surface_card, surface_elevated, _text, _subtext, _border) =
        theme_palette(&cfg.theme_preset);
    let radius_card = "12px";

    let (gap, pad_section) = match cfg.spacing_density.as_str() {
        "compact" => ("8px", "14px"),
        "spacious" => ("16px", "26px"),
        _ => ("12px", "20px"),
    };

    let mut css = format!(
        r#"/* ============================================================
 * SYNCTIFY VISUAL THEME v1.0.0
 * Preset: {} | Density: {}
 * Preserves Spotify's black & green visual identity.
 * Pure CSS visual polish only — zero auth, ad, or DRM changes.
 * ============================================================ */

:root {{
  --synctify-accent: {accent};
  --synctify-accent-hover: {accent_hover};
  --synctify-surface-base: {surface_base};
  --synctify-surface-card: {surface_card};
  --synctify-surface-elevated: {surface_elevated};
  --synctify-radius-card: {radius_card};
  --synctify-gap: {gap};
  --synctify-section-pad: {pad_section};
}}

/* Refined dark surface hierarchy + Encore theme variables */
:root,
.encore-dark-theme,
.encore-base-set {{
  --background-base: {surface_base} !important;
  --background-highlight: {surface_card} !important;
  --background-elevated-base: {surface_card} !important;
  --background-elevated-highlight: {surface_elevated} !important;
  --background-elevated-press: {surface_elevated} !important;
  --essential-bright-accent: {accent} !important;
  --text-bright-accent: {accent_hover} !important;
  --spice-main: {surface_base} !important;
  --spice-card: {surface_card} !important;
}}

body,
.Root__main-view,
.main-view-container {{
  background-color: var(--synctify-surface-base) !important;
}}

/* Minimalist scrollbar polish */
::-webkit-scrollbar {{
  width: 8px;
  height: 8px;
}}
::-webkit-scrollbar-track {{
  background: transparent;
}}
::-webkit-scrollbar-thumb {{
  background: rgba(255, 255, 255, 0.16);
  border-radius: 999px;
  transition: background-color 180ms ease;
}}
::-webkit-scrollbar-thumb:hover {{
  background: rgba(255, 255, 255, 0.30);
}}

/* Focus outline harmony */
:focus-visible {{
  outline: 2px solid var(--synctify-accent) !important;
  outline-offset: 2px;
}}
"#,
        cfg.theme_preset, cfg.spacing_density
    );

    if cfg.improved_typography {
        css.push_str(
            r#"
/* Improved typography & visual hierarchy */
body {
  -webkit-font-smoothing: antialiased;
  text-rendering: optimizeLegibility;
}
h1, .encore-text-headline-large {
  letter-spacing: -0.025em !important;
}
h2, .encore-text-title-medium {
  letter-spacing: -0.015em !important;
}
p, .encore-text-body-small {
  line-height: 1.5;
}
"#,
        );
    }

    if cfg.enhanced_cards {
        css.push_str(
            r#"
/* Enhanced cards & shelf spacing */
.main-card-card,
[data-testid="card"] {
  background-color: var(--synctify-surface-card) !important;
  border-radius: var(--synctify-radius-card) !important;
  border: 1px solid rgba(255, 255, 255, 0.045);
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.24);
  transition: transform 200ms cubic-bezier(0.22, 1, 0.36, 1),
              background-color 200ms ease,
              border-color 200ms ease,
              box-shadow 200ms ease !important;
}
.main-card-card:hover,
[data-testid="card"]:hover {
  background-color: var(--synctify-surface-elevated) !important;
  border-color: rgba(29, 185, 84, 0.28);
  transform: translateY(-2px);
  box-shadow: 0 10px 26px rgba(0, 0, 0, 0.38);
}
.main-cardImage-imageWrapper,
.main-cardImage-image {
  border-radius: calc(var(--synctify-radius-card) - 4px) !important;
}
.main-shelf-shelfGrid {
  gap: var(--synctify-gap) !important;
}
"#,
        );
    }

    if cfg.smoother_transitions {
        css.push_str(
            r#"
/* Smoother micro-transitions */
a,
button,
[role="button"],
.main-trackList-trackListRow {
  transition: background-color 160ms ease,
              color 160ms ease,
              opacity 160ms ease,
              transform 160ms cubic-bezier(0.22, 1, 0.36, 1) !important;
}
.main-trackList-trackListRow {
  border-radius: 8px !important;
}
.main-trackList-trackListRow:hover {
  background-color: rgba(255, 255, 255, 0.075) !important;
}
"#,
        );
    }

    if cfg.refined_player_bar {
        css.push_str(
            r#"
/* Refined now-playing bar */
.Root__now-playing-bar,
footer[data-testid="now-playing-bar"] {
  background: linear-gradient(180deg, rgba(16, 16, 18, 0.92), rgba(9, 9, 11, 0.98)) !important;
  border-top: 1px solid rgba(255, 255, 255, 0.06);
  backdrop-filter: blur(12px);
}
[data-testid="cover-art-button"] img,
.main-coverSlotCollapsed-container img {
  border-radius: 6px !important;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.35);
}
[data-testid="control-button-playpause"] {
  transition: transform 140ms ease, filter 140ms ease !important;
}
[data-testid="control-button-playpause"]:hover {
  transform: scale(1.06);
  filter: brightness(1.08);
}
"#,
        );
    }

    if cfg.custom_loading_polish {
        css.push_str(
            r#"
/* Initial app surface polish */
.main-home-homeHeader {
  transition: background 450ms ease !important;
}
"#,
        );
    }

    css
}

fn export_spicetify_files(css: &str) -> Result<PathBuf, String> {
    let base = dirs::config_dir()
        .ok_or_else(|| "Unable to resolve %APPDATA% directory.".to_string())?
        .join("spicetify")
        .join("Themes")
        .join("Synctify");
    fs::create_dir_all(&base).map_err(|e| format!("Failed to create Spicetify theme folder: {e}"))?;

    let color_ini = r#"[Synctify]
text               = FFFFFF
subtext            = B3B3B3
main               = 0D0D0D
sidebar            = 09090B
player             = 0D0D0D
card               = 161616
shadow             = 000000
selected-row       = 242424
button             = 1DB954
button-active      = 1ED760
button-disabled    = 535353
tab-active         = 1F1F1F
notification       = 1DB954
notification-error = EF4444
misc               = 7F7F7F
"#;
    fs::write(base.join("color.ini"), color_ini)
        .map_err(|e| format!("Failed to write color.ini: {e}"))?;
    fs::write(base.join("user.css"), css)
        .map_err(|e| format!("Failed to write user.css: {e}"))?;

    logger::info("customizer", &format!("Exported Spicetify theme to {}", base.display()));
    Ok(base)
}

fn strip_synctify_tags(html: &str) -> String {
    let re_link = Regex::new(r#"(?is)<link[^>]*data-synctify="true"[^>]*>\s*"#).unwrap();
    let re_script = Regex::new(r#"(?is)<script[^>]*data-synctify="true"[^>]*></script>\s*"#).unwrap();
    let no_link = re_link.replace_all(html, "").to_string();
    re_script.replace_all(&no_link, "").to_string()
}

fn inject_assets_into_xpui(xpui_path: &Path, css: &str, settings_js: &str) -> Result<(), String> {
    let tmp_path = xpui_path.with_extension("spa.synctify.tmp");
    let src_file = File::open(xpui_path).map_err(|e| format!("Failed to open xpui.spa: {e}"))?;
    let mut archive = ZipArchive::new(src_file).map_err(|e| format!("Failed to read xpui.spa archive: {e}"))?;

    let dst_file = File::create(&tmp_path).map_err(|e| format!("Failed to create temporary archive: {e}"))?;
    let mut writer = ZipWriter::new(dst_file);

    let mut index_found = false;

    for i in 0..archive.len() {
        let mut entry = archive.by_index(i).map_err(|e| format!("Zip read error: {e}"))?;
        let name = entry.name().to_string();

        // Replace previous Synctify assets cleanly
        if name == "synctify-theme.css" || name == "synctify-settings.js" {
            continue;
        }

        let options = SimpleFileOptions::default()
            .compression_method(entry.compression())
            .last_modified_time(entry.last_modified().unwrap_or_default());

        if name == "index.html" {
            index_found = true;
            let mut html = String::new();
            entry
                .read_to_string(&mut html)
                .map_err(|e| format!("Failed to read index.html: {e}"))?;
            let cleaned = strip_synctify_tags(&html);
            let link_tag = r#"<link href="/synctify-theme.css" rel="stylesheet" data-synctify="true">"#;
            let script_tag = r#"<script defer="defer" src="/synctify-settings.js" data-synctify="true"></script>"#;
            let with_css = if let Some(pos) = cleaned.to_lowercase().rfind("</head>") {
                format!("{}{link_tag}{}", &cleaned[..pos], &cleaned[pos..])
            } else {
                format!("{cleaned}\n{link_tag}")
            };
            let updated = if let Some(pos) = with_css.to_lowercase().rfind("</body>") {
                format!("{}{script_tag}{}", &with_css[..pos], &with_css[pos..])
            } else {
                format!("{with_css}\n{script_tag}")
            };

            writer
                .start_file(&name, options)
                .map_err(|e| format!("Failed to write index.html: {e}"))?;
            writer
                .write_all(updated.as_bytes())
                .map_err(|e| format!("Failed to write index.html bytes: {e}"))?;
        } else {
            writer
                .start_file(&name, options)
                .map_err(|e| format!("Failed to write entry {name}: {e}"))?;
            std::io::copy(&mut entry, &mut writer)
                .map_err(|e| format!("Failed to copy entry {name}: {e}"))?;
        }
    }

    if !index_found {
        let _ = fs::remove_file(&tmp_path);
        return Err("xpui.spa does not contain index.html; aborted safely.".to_string());
    }

    let deflate_opts = SimpleFileOptions::default().compression_method(CompressionMethod::Deflated);
    writer
        .start_file("synctify-theme.css", deflate_opts)
        .map_err(|e| format!("Failed to add synctify-theme.css: {e}"))?;
    writer
        .write_all(css.as_bytes())
        .map_err(|e| format!("Failed to write synctify-theme.css: {e}"))?;

    writer
        .start_file("synctify-settings.js", deflate_opts)
        .map_err(|e| format!("Failed to add synctify-settings.js: {e}"))?;
    writer
        .write_all(settings_js.as_bytes())
        .map_err(|e| format!("Failed to write synctify-settings.js: {e}"))?;

    writer.finish().map_err(|e| format!("Failed to finalize xpui.spa: {e}"))?;

    // Verify archive integrity before swapping
    {
        let verify_file = File::open(&tmp_path)
            .map_err(|e| format!("Failed to reopen temporary archive for verification: {e}"))?;
        let mut verify_zip = ZipArchive::new(verify_file)
            .map_err(|e| format!("Verification failed — resulting archive is invalid: {e}"))?;
        if verify_zip.by_name("synctify-theme.css").is_err()
            || verify_zip.by_name("synctify-settings.js").is_err()
        {
            let _ = fs::remove_file(&tmp_path);
            return Err("Verification failed — Synctify assets missing from archive.".to_string());
        }
    }

    fs::rename(&tmp_path, xpui_path).map_err(|e| {
        let _ = fs::remove_file(&tmp_path);
        format!("Failed to replace xpui.spa (ensure Spotify is closed): {e}")
    })?;

    Ok(())
}

fn remove_css_from_xpui(xpui_path: &Path) -> Result<(), String> {
    let tmp_path = xpui_path.with_extension("spa.synctify_clean.tmp");
    let src_file = File::open(xpui_path).map_err(|e| format!("Failed to open xpui.spa: {e}"))?;
    let mut archive = ZipArchive::new(src_file).map_err(|e| format!("Failed to read xpui.spa: {e}"))?;

    let dst_file = File::create(&tmp_path).map_err(|e| format!("Failed to create temp archive: {e}"))?;
    let mut writer = ZipWriter::new(dst_file);

    for i in 0..archive.len() {
        let mut entry = archive.by_index(i).map_err(|e| format!("Zip read error: {e}"))?;
        let name = entry.name().to_string();
        if name == "synctify-theme.css" || name == "synctify-settings.js" {
            continue;
        }
        let options = SimpleFileOptions::default()
            .compression_method(entry.compression())
            .last_modified_time(entry.last_modified().unwrap_or_default());
        if name == "index.html" {
            let mut html = String::new();
            entry.read_to_string(&mut html).map_err(|e| format!("Read error: {e}"))?;
            let cleaned = strip_synctify_tags(&html);
            writer.start_file(&name, options).map_err(|e| format!("Write error: {e}"))?;
            writer.write_all(cleaned.as_bytes()).map_err(|e| format!("Write error: {e}"))?;
        } else {
            writer.start_file(&name, options).map_err(|e| format!("Write error: {e}"))?;
            std::io::copy(&mut entry, &mut writer).map_err(|e| format!("Copy error: {e}"))?;
        }
    }

    writer.finish().map_err(|e| format!("Finalize error: {e}"))?;
    fs::rename(&tmp_path, xpui_path).map_err(|e| {
        let _ = fs::remove_file(&tmp_path);
        format!("Failed to update xpui.spa: {e}")
    })?;
    Ok(())
}

pub fn run_installation(app: &AppHandle, cfg: SynctifyConfig) -> Result<InstallResult, String> {
    logger::info("installer", "Starting Synctify installation pipeline.");

    // Stage 1: System compatibility
    emit_stage(app, "compat", "Checking system compatibility", "active", 10, "Verifying Windows environment and data directory...");
    std::fs::create_dir_all(logger::synctify_data_dir())
        .map_err(|e| format!("Cannot create Synctify data directory: {e}"))?;
    emit_stage(app, "compat", "Checking system compatibility", "done", 15, "Environment verified.");

    // Stage 2: Detect Spotify
    emit_stage(app, "detect", "Detecting Spotify", "active", 25, "Scanning Spotify installation and version...");
    let status = spotify::detect_spotify();
    if !status.installed {
        emit_stage(app, "detect", "Detecting Spotify", "error", 25, "Spotify is not installed.");
        return Err("Spotify is not installed on this system.".to_string());
    }
    if !status.compatible {
        let reason = status.compatibility_notes.join(" ");
        emit_stage(app, "detect", "Detecting Spotify", "error", 25, &reason);
        return Err(reason);
    }
    let xpui_str = status
        .xpui_path
        .clone()
        .ok_or_else(|| "xpui.spa path missing.".to_string())?;
    let xpui_path = PathBuf::from(&xpui_str);
    emit_stage(
        app,
        "detect",
        "Detecting Spotify",
        "done",
        30,
        &format!("Spotify {} ready.", status.version.clone().unwrap_or_else(|| "desktop".to_string())),
    );

    // Stage 3: Close Spotify & Prepare files
    emit_stage(app, "prepare", "Preparing customisation files", "active", 42, "Closing Spotify if running and creating backup...");
    if status.is_running {
        if cfg.close_spotify_automatically {
            spotify::close_spotify_gracefully()?;
        } else {
            return Err("Spotify is currently running. Please close it before installing.".to_string());
        }
    }

    let backup_id = if cfg.create_backup {
        let manifest = backup::create_backup(&xpui_path, status.version.clone())?;
        Some(manifest.id)
    } else {
        logger::warn("installer", "User opted out of backup creation.");
        None
    };

    let css = generate_css(&cfg);
    let settings_js = build_settings_js(&cfg);
    let css_path = logger::synctify_data_dir().join("synctify-theme.css");
    fs::write(&css_path, &css).map_err(|e| format!("Failed to write CSS staging file: {e}"))?;
    emit_stage(
        app,
        "prepare",
        "Preparing customisation files",
        "done",
        55,
        &format!("Prepared stylesheet ({} bytes) and Synctify Settings app.", css.len()),
    );

    // Stage 4: Apply supported visual customisations & in-Spotify Settings app
    emit_stage(app, "apply", "Applying supported visual customisations", "active", 68, "Injecting theme CSS and Synctify Settings app into xpui.spa...");
    inject_assets_into_xpui(&xpui_path, &css, &settings_js)?;
    emit_stage(app, "apply", "Applying supported visual customisations", "done", 78, "16 themes & SYNCTIFY SETTINGS installed inside Spotify.");

    // Stage 5: Install Synctify assets & shortcut icons
    emit_stage(app, "assets", "Installing Synctify assets", "active", 84, "Saving theme assets and updating Spotify shortcuts...");
    let mut applied_features: Vec<String> = Vec::new();
    let mut failed_features: Vec<String> = Vec::new();
    applied_features.push(format!("Default theme: {}", cfg.theme_preset));
    applied_features.push("16 built-in themes inside Spotify".to_string());
    applied_features.push("SYNCTIFY SETTINGS sidebar app".to_string());
    if cfg.enhanced_cards { applied_features.push("Enhanced cards & hover effects".to_string()); }
    if cfg.improved_typography { applied_features.push("Improved typography & hierarchy".to_string()); }
    if cfg.smoother_transitions { applied_features.push("Smoother micro-transitions".to_string()); }
    if cfg.refined_player_bar { applied_features.push("Refined now-playing bar".to_string()); }

    let mut spicetify_exported = false;
    if cfg.export_spicetify_theme {
        match export_spicetify_files(&css) {
            Ok(_) => {
                spicetify_exported = true;
                applied_features.push("Spicetify-compatible theme export".to_string());
            }
            Err(e) => {
                logger::warn("customizer", &format!("Spicetify export skipped: {e}"));
                failed_features.push(format!("Spicetify export: {e}"));
            }
        }
    }

    let mut shortcuts_updated = 0usize;
    if cfg.customize_shortcuts {
        if let Some(ref exe_str) = status.exe_path {
            match shortcuts::apply_shortcut_icons(Path::new(exe_str)) {
                Ok(res) => {
                    shortcuts_updated = res.updated_count;
                    if shortcuts_updated > 0 {
                        applied_features.push(format!("Custom Spotify shortcut icon ({shortcuts_updated} updated)"));
                    }
                }
                Err(e) => {
                    logger::warn("customizer", &format!("Shortcut customisation skipped: {e}"));
                    failed_features.push(format!("Shortcut icon update: {e}"));
                }
            }
        }
    }

    emit_stage(
        app,
        "assets",
        "Installing Synctify assets",
        "done",
        90,
        &format!(
            "Saved theme assets{}.",
            if shortcuts_updated > 0 {
                format!(" and updated {shortcuts_updated} shortcut(s)")
            } else {
                String::new()
            }
        ),
    );

    // Stage 6: Configure preferences
    emit_stage(app, "prefs", "Configuring preferences", "active", 94, "Persisting configuration...");
    let mut updated_cfg = cfg;
    let now_str = Local::now().to_rfc3339();
    updated_cfg.last_installed_at = Some(now_str.clone());
    updated_cfg.last_spotify_version = status.version.clone();
    config::save_config(&updated_cfg)?;
    let config_saved = config::config_path().exists();
    emit_stage(app, "prefs", "Configuring preferences", "done", 96, "Preferences saved.");

    // Stage 7: Verify installation
    emit_stage(app, "verify", "Verifying installation", "active", 98, "Confirming Spotify & visual theme integrity...");
    let post_status = spotify::detect_spotify();
    let exe_exists = post_status
        .exe_path
        .as_ref()
        .map(|p| Path::new(p).exists())
        .unwrap_or(false);
    if !exe_exists || !post_status.synctify_applied || !post_status.settings_app_installed {
        emit_stage(app, "verify", "Verifying installation", "error", 98, "Post-install verification failed.");
        return Err("Verification failed: Spotify executable, synctify-theme.css, or synctify-settings.js could not be verified.".to_string());
    }
    emit_stage(app, "verify", "Verifying installation", "done", 100, "Spotify, visual theme, and configuration verified.");
    logger::info("installer", "Synctify installation completed and verified.");

    Ok(InstallResult {
        success: true,
        spotify_version: post_status.version,
        backup_id,
        css_bytes: css.len(),
        spicetify_exported,
        installed_at: now_str,
        message: "Synctify has been successfully installed.".to_string(),
        applied_features,
        failed_features,
        shortcuts_updated,
        config_saved,
        verification_passed: true,
    })
}

pub fn uninstall_synctify() -> Result<String, String> {
    logger::info("installer", "Starting Synctify uninstall...");
    let status = spotify::detect_spotify();
    if !status.installed {
        return Err("Spotify is not installed.".to_string());
    }
    if status.is_running {
        spotify::close_spotify_gracefully()?;
    }
    let xpui_str = status
        .xpui_path
        .ok_or_else(|| "xpui.spa not found.".to_string())?;
    let xpui_path = PathBuf::from(&xpui_str);

    remove_css_from_xpui(&xpui_path)?;
    let _ = shortcuts::restore_shortcut_icons();

    let mut cfg = config::load_config();
    cfg.last_installed_at = None;
    let _ = config::save_config(&cfg);

    logger::info("installer", "Removed Synctify visual modifications cleanly.");
    Ok("Synctify visual customisations have been cleanly removed from Spotify.".to_string())
}
