pub mod audio_apo;
pub mod audio_arch;
pub mod backup;
pub mod config;
pub mod customizer;
pub mod logger;
pub mod lyrics;
pub mod shortcuts;
pub mod spotify;
pub mod spotify_installer;

use audio_apo::{ApoEqConfig, ApoStatus};
use audio_arch::{AudioEngineCapability, AudioProfile};
use backup::BackupManifest;
use config::SynctifyConfig;
use customizer::InstallResult;
use logger::LogEntry;
use lyrics::{LyricsResult, NowPlayingTrack};
use spotify::SpotifyStatus;
use spotify_installer::SpotifyInstallOutcome;
use tauri::{AppHandle, Manager};

#[tauri::command]
fn cmd_detect_spotify() -> SpotifyStatus {
    spotify::detect_spotify()
}

#[tauri::command]
async fn cmd_install_official_spotify(app: AppHandle) -> Result<SpotifyInstallOutcome, String> {
    tauri::async_runtime::spawn_blocking(move || spotify_installer::install_official_spotify(&app))
        .await
        .map_err(|e| format!("Spotify installer task error: {e}"))?
}

#[tauri::command]
fn cmd_load_config() -> SynctifyConfig {
    config::load_config()
}

#[tauri::command]
fn cmd_save_config(cfg: SynctifyConfig) -> Result<(), String> {
    config::save_config(&cfg)
}

#[tauri::command]
async fn cmd_install_synctify(app: AppHandle, cfg: SynctifyConfig) -> Result<InstallResult, String> {
    tauri::async_runtime::spawn_blocking(move || customizer::run_installation(&app, cfg))
        .await
        .map_err(|e| format!("Installation task error: {e}"))?
}

#[tauri::command]
async fn cmd_uninstall_synctify() -> Result<String, String> {
    tauri::async_runtime::spawn_blocking(customizer::uninstall_synctify)
        .await
        .map_err(|e| format!("Uninstall task error: {e}"))?
}

#[tauri::command]
fn cmd_list_backups() -> Vec<BackupManifest> {
    backup::list_backups()
}

#[tauri::command]
async fn cmd_restore_backup(backup_id: String) -> Result<BackupManifest, String> {
    tauri::async_runtime::spawn_blocking(move || {
        let status = spotify::detect_spotify();
        if status.is_running {
            spotify::close_spotify_gracefully()?;
        }
        backup::restore_backup(&backup_id)
    })
    .await
    .map_err(|e| format!("Restore task error: {e}"))?
}

#[tauri::command]
fn cmd_launch_spotify(exe_path: Option<String>) -> Result<(), String> {
    spotify::launch_spotify(exe_path)?;
    // Automatically start the lightweight Floating Lyrics Overlay helper alongside Spotify
    if let Ok(current_exe) = std::env::current_exe() {
        let _ = std::process::Command::new(current_exe)
            .arg("--lyrics")
            .spawn();
        logger::info("lyrics", "Auto-launched Synctify Floating Lyrics Overlay helper.");
    }
    Ok(())
}

#[tauri::command]
fn cmd_get_logs() -> Vec<LogEntry> {
    logger::get_recent_logs()
}

#[tauri::command]
fn cmd_get_log_path() -> String {
    logger::log_file_path().to_string_lossy().to_string()
}

#[tauri::command]
fn cmd_get_audio_capability() -> AudioEngineCapability {
    audio_arch::detect_audio_capabilities()
}

#[tauri::command]
fn cmd_get_audio_profiles() -> Vec<AudioProfile> {
    audio_arch::list_default_profiles()
}

#[tauri::command]
fn cmd_get_apo_status() -> ApoStatus {
    audio_apo::apo_status()
}

#[tauri::command]
fn cmd_apply_apo_eq(cfg: ApoEqConfig) -> Result<ApoStatus, String> {
    audio_apo::apply_apo_eq(&cfg)
}

#[tauri::command]
fn cmd_get_now_playing() -> NowPlayingTrack {
    lyrics::get_now_playing()
}

#[tauri::command]
async fn cmd_fetch_lyrics(
    artist: String,
    title: String,
    album: Option<String>,
    duration_ms: Option<i64>,
) -> LyricsResult {
    let alb = album.unwrap_or_default();
    let dur = duration_ms.unwrap_or(0);
    tauri::async_runtime::spawn_blocking(move || lyrics::fetch_lyrics(&artist, &title, &alb, dur))
        .await
        .unwrap_or_else(|_| LyricsResult {
            found: false,
            synced: false,
            source: "lrclib.net".to_string(),
            artist: String::new(),
            title: String::new(),
            lines: Vec::new(),
        })
}

#[tauri::command]
fn cmd_toggle_lyrics_overlay(app: AppHandle, show: bool) -> Result<(), String> {
    let win = app
        .get_webview_window("lyrics")
        .ok_or_else(|| "Lyrics overlay window not initialized.".to_string())?;
    if show {
        win.show().map_err(|e| format!("Failed to show lyrics overlay: {e}"))?;
        let _ = win.set_always_on_top(true);
    } else {
        win.hide().map_err(|e| format!("Failed to hide lyrics overlay: {e}"))?;
    }
    Ok(())
}

#[derive(serde::Serialize, serde::Deserialize)]
struct LyricsPos {
    x: i32,
    y: i32,
}

fn lyrics_pos_path() -> std::path::PathBuf {
    logger::synctify_data_dir().join("lyrics-pos.json")
}

#[tauri::command]
fn cmd_save_lyrics_pos(x: i32, y: i32) -> Result<(), String> {
    let dir = logger::synctify_data_dir();
    let _ = std::fs::create_dir_all(&dir);
    let json = serde_json::to_string(&LyricsPos { x, y }).map_err(|e| e.to_string())?;
    std::fs::write(lyrics_pos_path(), json).map_err(|e| e.to_string())
}

#[tauri::command]
fn cmd_load_lyrics_pos() -> Option<LyricsPos> {
    let raw = std::fs::read_to_string(lyrics_pos_path()).ok()?;
    serde_json::from_str(&raw).ok()
}

#[tauri::command]
fn cmd_set_lyrics_click_through(app: AppHandle, enabled: bool) -> Result<(), String> {
    let win = app
        .get_webview_window("lyrics")
        .ok_or_else(|| "Lyrics overlay window not initialized.".to_string())?;
    win.set_ignore_cursor_events(enabled)
        .map_err(|e| format!("Failed to toggle click-through mode: {e}"))
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let args: Vec<String> = std::env::args().collect();
    let lyrics_mode = args.iter().any(|a| a == "--lyrics");
    let launch_spotify_mode = args.iter().any(|a| a == "--launch-spotify");

    if launch_spotify_mode {
        logger::info("app", "Synctify launcher mode: starting Spotify + Floating Lyrics helper.");
        let _ = spotify::launch_spotify(None);
        if let Ok(current_exe) = std::env::current_exe() {
            let _ = std::process::Command::new(current_exe)
                .arg("--lyrics")
                .spawn();
        }
        return;
    }

    logger::info(
        "app",
        if lyrics_mode {
            "Synctify Floating Lyrics Helper starting..."
        } else {
            "Synctify starting up."
        },
    );
    audio_arch::ensure_presets_initialized();

    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .setup(move |app| {
            if lyrics_mode {
                lyrics::start_gsmtc_worker();
                if let Some(main_win) = app.get_webview_window("main") {
                    let _ = main_win.hide();
                }
                if let Some(lyrics_win) = app.get_webview_window("lyrics") {
                    if let Some(pos) = cmd_load_lyrics_pos() {
                        let _ = lyrics_win.set_position(tauri::Position::Physical(tauri::PhysicalPosition { x: pos.x, y: pos.y }));
                    }
                    let _ = lyrics_win.set_always_on_top(true);
                    let _ = lyrics_win.show();
                }

                // Localhost-only (127.0.0.1:47321) IPC server so Spotify's SYNCTIFY SETTINGS
                // tab can toggle the Floating Lyrics overlay ON/OFF directly inside Spotify.
                let ipc_handle = app.handle().clone();
                std::thread::spawn(move || {
                    use std::io::{Read, Write};
                    use std::net::TcpListener;
                    let Ok(listener) = TcpListener::bind("127.0.0.1:47321") else {
                        return;
                    };
                    logger::info("lyrics", "Listening on 127.0.0.1:47321 for in-Spotify overlay toggle.");
                    for stream in listener.incoming().flatten() {
                        let mut s = stream;
                        let mut buf = [0u8; 1024];
                        let n = s.read(&mut buf).unwrap_or(0);
                        let req = String::from_utf8_lossy(&buf[..n]);
                        let first = req.lines().next().unwrap_or("");
                        let body = if let Some(win) = ipc_handle.get_webview_window("lyrics") {
                            if first.contains("/show") {
                                let _ = win.show();
                                let _ = win.set_always_on_top(true);
                                "{\"visible\":true}"
                            } else if first.contains("/hide") {
                                let _ = win.hide();
                                "{\"visible\":false}"
                            } else if first.contains("/toggle") {
                                let vis = win.is_visible().unwrap_or(false);
                                if vis {
                                    let _ = win.hide();
                                    "{\"visible\":false}"
                                } else {
                                    let _ = win.show();
                                    let _ = win.set_always_on_top(true);
                                    "{\"visible\":true}"
                                }
                            } else {
                                let vis = win.is_visible().unwrap_or(false);
                                if vis { "{\"visible\":true}" } else { "{\"visible\":false}" }
                            }
                        } else {
                            "{\"visible\":false}"
                        };
                        let resp = format!(
                            "HTTP/1.1 200 OK\r\nContent-Type: application/json\r\nAccess-Control-Allow-Origin: *\r\nAccess-Control-Allow-Methods: GET, POST, OPTIONS\r\nContent-Length: {}\r\nConnection: close\r\n\r\n{}",
                            body.len(),
                            body
                        );
                        let _ = s.write_all(resp.as_bytes());
                    }
                });
                // Auto-exit cleanly after Spotify has been running and then closes
                let handle = app.handle().clone();
                std::thread::spawn(move || {
                    let mut saw_spotify = false;
                    loop {
                        std::thread::sleep(std::time::Duration::from_secs(5));
                        let running = spotify::is_spotify_running();
                        if running {
                            saw_spotify = true;
                        } else if saw_spotify {
                            logger::info("lyrics", "Spotify closed — exiting Floating Lyrics helper cleanly.");
                            handle.exit(0);
                            break;
                        }
                    }
                });
            }
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            cmd_detect_spotify,
            cmd_install_official_spotify,
            cmd_load_config,
            cmd_save_config,
            cmd_install_synctify,
            cmd_uninstall_synctify,
            cmd_list_backups,
            cmd_restore_backup,
            cmd_launch_spotify,
            cmd_get_logs,
            cmd_get_log_path,
            cmd_get_audio_capability,
            cmd_get_audio_profiles,
            cmd_get_apo_status,
            cmd_apply_apo_eq,
            cmd_get_now_playing,
            cmd_fetch_lyrics,
            cmd_toggle_lyrics_overlay,
            cmd_save_lyrics_pos,
            cmd_load_lyrics_pos,
            cmd_set_lyrics_click_through,
        ])
        .run(tauri::generate_context!())
        .expect("error while running Synctify");
}
