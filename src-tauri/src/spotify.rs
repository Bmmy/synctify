use crate::logger;
use serde::{Deserialize, Serialize};
use std::fs::File;
use std::path::{Path, PathBuf};
use std::process::Command;
use zip::ZipArchive;

#[cfg(target_os = "windows")]
use std::os::windows::process::CommandExt;

#[cfg(target_os = "windows")]
const CREATE_NO_WINDOW: u32 = 0x08000000;

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SpotifyStatus {
    pub installed: bool,
    pub install_type: String, // "desktop", "microsoft-store", "none"
    pub install_path: Option<String>,
    pub exe_path: Option<String>,
    pub xpui_path: Option<String>,
    pub version: Option<String>,
    pub is_running: bool,
    pub compatible: bool,
    pub compatibility_notes: Vec<String>,
    pub synctify_applied: bool,
    pub settings_app_installed: bool,
    pub needs_repair: bool,
    pub last_installed_version: Option<String>,
    pub writable: bool,
}

fn hidden_command(program: &str) -> Command {
    let mut cmd = Command::new(program);
    #[cfg(target_os = "windows")]
    cmd.creation_flags(CREATE_NO_WINDOW);
    cmd
}

fn get_file_version(exe_path: &Path) -> Option<String> {
    let escaped = exe_path.to_string_lossy().replace('\'', "''");
    let script = format!("(Get-Item -LiteralPath '{escaped}').VersionInfo.ProductVersion");
    let output = hidden_command("powershell")
        .args(["-NoProfile", "-NonInteractive", "-Command", &script])
        .output()
        .ok()?;
    if !output.status.success() {
        return None;
    }
    let version = String::from_utf8_lossy(&output.stdout).trim().to_string();
    if version.is_empty() {
        None
    } else {
        Some(version)
    }
}

pub fn is_spotify_running() -> bool {
    let output = hidden_command("tasklist")
        .args(["/FI", "IMAGENAME eq Spotify.exe", "/NH"])
        .output();
    if let Ok(out) = output {
        let text = String::from_utf8_lossy(&out.stdout).to_lowercase();
        return text.contains("spotify.exe");
    }
    false
}

pub fn close_spotify_gracefully() -> Result<(), String> {
    if !is_spotify_running() {
        return Ok(());
    }
    logger::info("spotify", "Requesting graceful shutdown of Spotify...");
    let _ = hidden_command("taskkill")
        .args(["/IM", "Spotify.exe"])
        .output();

    for _ in 0..10 {
        std::thread::sleep(std::time::Duration::from_millis(300));
        if !is_spotify_running() {
            logger::info("spotify", "Spotify closed gracefully.");
            return Ok(());
        }
    }

    logger::warn("spotify", "Spotify did not exit gracefully; forcing termination.");
    let out = hidden_command("taskkill")
        .args(["/F", "/IM", "Spotify.exe"])
        .output()
        .map_err(|e| format!("Failed to close Spotify: {e}"))?;

    if !out.status.success() && is_spotify_running() {
        return Err("Unable to close running Spotify process. Please close it manually and retry.".to_string());
    }
    std::thread::sleep(std::time::Duration::from_millis(400));
    Ok(())
}

pub fn launch_spotify(exe_path: Option<String>) -> Result<(), String> {
    let target = match exe_path {
        Some(p) if Path::new(&p).exists() => PathBuf::from(p),
        _ => {
            let status = detect_spotify();
            match status.exe_path {
                Some(p) => PathBuf::from(p),
                None => return Err("Spotify executable could not be located.".to_string()),
            }
        }
    };

    logger::info("spotify", &format!("Launching Spotify: {}", target.display()));
    Command::new(&target)
        .spawn()
        .map_err(|e| format!("Failed to launch Spotify: {e}"))?;
    Ok(())
}

fn check_store_spotify() -> Option<String> {
    let script = "$p = Get-AppxPackage -Name '*SpotifyAB.SpotifyMusic*' -ErrorAction SilentlyContinue | Select-Object -First 1; if ($p) { \"$($p.Version)|$($p.InstallLocation)\" }";
    let output = hidden_command("powershell")
        .args(["-NoProfile", "-NonInteractive", "-Command", script])
        .output()
        .ok()?;
    let line = String::from_utf8_lossy(&output.stdout).trim().to_string();
    if line.is_empty() || !line.contains('|') {
        None
    } else {
        Some(line)
    }
}

fn check_xpui_synctify_state(xpui_path: &Path) -> (bool, bool) {
    let Ok(file) = File::open(xpui_path) else {
        return (false, false);
    };
    let Ok(mut archive) = ZipArchive::new(file) else {
        return (false, false);
    };
    let has_css = archive.by_name("synctify-theme.css").is_ok();
    let has_js = archive.by_name("synctify-settings.js").is_ok();
    (has_css, has_js)
}

fn check_xpui_has_index_html(xpui_path: &Path) -> bool {
    let Ok(file) = File::open(xpui_path) else {
        return false;
    };
    let Ok(mut archive) = ZipArchive::new(file) else {
        return false;
    };
    let found = archive.by_name("index.html").is_ok();
    found
}

fn check_dir_writable(dir: &Path) -> bool {
    let probe = dir.join(".synctify_write_probe");
    match std::fs::write(&probe, b"ok") {
        Ok(_) => {
            let _ = std::fs::remove_file(&probe);
            true
        }
        Err(_) => false,
    }
}

pub fn detect_spotify() -> SpotifyStatus {
    let mut candidates: Vec<PathBuf> = Vec::new();
    if let Some(roaming) = dirs::config_dir() {
        candidates.push(roaming.join("Spotify"));
    }
    if let Some(local) = dirs::data_local_dir() {
        candidates.push(local.join("Spotify"));
    }

    let running = is_spotify_running();

    for dir in candidates {
        let exe = dir.join("Spotify.exe");
        if exe.exists() {
            let xpui = dir.join("Apps").join("xpui.spa");
            let version = get_file_version(&exe);
            let mut notes = Vec::new();
            let mut compatible = true;

            if !xpui.exists() {
                compatible = false;
                notes.push("Apps\\xpui.spa was not found in this Spotify installation.".to_string());
            } else if !check_xpui_has_index_html(&xpui) {
                compatible = false;
                notes.push("xpui.spa does not contain the expected index.html entry.".to_string());
            }

            let writable = xpui.parent().map(check_dir_writable).unwrap_or(false);
            if !writable {
                compatible = false;
                notes.push("Write access to Spotify\\Apps is restricted. Try running as administrator.".to_string());
            }

            if running {
                notes.push("Spotify is currently running and will need to close before applying visual updates.".to_string());
            }

            let (applied, settings_app) = if xpui.exists() {
                check_xpui_synctify_state(&xpui)
            } else {
                (false, false)
            };

            let saved_cfg = crate::config::load_config();
            let version_changed = match (&saved_cfg.last_spotify_version, &version) {
                (Some(prev), Some(curr)) => prev != curr,
                _ => false,
            };
            let needs_repair = saved_cfg.last_installed_at.is_some()
                && (!applied || !settings_app || version_changed);
            if needs_repair {
                if version_changed {
                    notes.push(format!(
                        "Spotify updated from {} to {} — click Repair to re-apply your saved Synctify theme.",
                        saved_cfg.last_spotify_version.clone().unwrap_or_default(),
                        version.clone().unwrap_or_default()
                    ));
                } else {
                    notes.push("Synctify customisations are incomplete or missing — click Repair to restore them.".to_string());
                }
            }

            if compatible {
                notes.push("Desktop Spotify installation verified and compatible with Synctify V2 themes & Synctify Settings.".to_string());
            }

            logger::info(
                "spotify",
                &format!(
                    "Detected desktop Spotify at {} (version: {:?}, running: {}, css: {}, settings_app: {}, needs_repair: {})",
                    dir.display(),
                    version,
                    running,
                    applied,
                    settings_app,
                    needs_repair
                ),
            );

            return SpotifyStatus {
                installed: true,
                install_type: "desktop".to_string(),
                install_path: Some(dir.to_string_lossy().to_string()),
                exe_path: Some(exe.to_string_lossy().to_string()),
                xpui_path: xpui.exists().then(|| xpui.to_string_lossy().to_string()),
                version,
                is_running: running,
                compatible,
                compatibility_notes: notes,
                synctify_applied: applied,
                settings_app_installed: settings_app,
                needs_repair,
                last_installed_version: saved_cfg.last_spotify_version,
                writable,
            };
        }
    }

    if let Some(store_info) = check_store_spotify() {
        let mut parts = store_info.splitn(2, '|');
        let version = parts.next().map(|s| s.to_string());
        let location = parts.next().map(|s| s.to_string());
        logger::warn("spotify", "Detected Microsoft Store Spotify installation.");
        return SpotifyStatus {
            installed: true,
            install_type: "microsoft-store".to_string(),
            install_path: location,
            exe_path: None,
            xpui_path: None,
            version,
            is_running: running,
            compatible: false,
            compatibility_notes: vec![
                "Microsoft Store Spotify runs inside a protected WindowsApps package that cannot be safely customised.".to_string(),
                "Install the standard Windows desktop version from spotify.com/download/windows/ for Synctify support.".to_string(),
            ],
            synctify_applied: false,
            settings_app_installed: false,
            needs_repair: false,
            last_installed_version: None,
            writable: false,
        };
    }

    logger::info("spotify", "No Spotify installation detected.");
    SpotifyStatus {
        installed: false,
        install_type: "none".to_string(),
        install_path: None,
        exe_path: None,
        xpui_path: None,
        version: None,
        is_running: running,
        compatible: false,
        compatibility_notes: vec![
            "Spotify is not currently installed on this computer.".to_string(),
            "Click Install Spotify Automatically to download and install Spotify's official desktop client.".to_string(),
        ],
        synctify_applied: false,
        settings_app_installed: false,
        needs_repair: false,
        last_installed_version: None,
        writable: false,
    }
}
