use crate::logger;
use serde::{Deserialize, Serialize};
use std::fs;
use std::path::{Path, PathBuf};
use std::process::Command;

#[cfg(target_os = "windows")]
use std::os::windows::process::CommandExt;

#[cfg(target_os = "windows")]
const CREATE_NO_WINDOW: u32 = 0x08000000;

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ShortcutBackup {
    pub shortcut_path: String,
    pub original_icon_location: String,
    pub original_target_path: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ShortcutApplyResult {
    pub updated_count: usize,
    pub shortcut_paths: Vec<String>,
    pub icon_path: String,
}

fn hidden_command(program: &str) -> Command {
    let mut cmd = Command::new(program);
    #[cfg(target_os = "windows")]
    cmd.creation_flags(CREATE_NO_WINDOW);
    cmd
}

fn backup_file_path() -> PathBuf {
    logger::synctify_data_dir().join("shortcut-backup.json")
}

fn deployed_icon_path() -> PathBuf {
    logger::synctify_data_dir().join("synctify-app-icon-v2.ico")
}

fn find_spotify_shortcuts() -> Vec<PathBuf> {
    let mut paths = Vec::new();
    if let Some(desktop) = dirs::desktop_dir() {
        let p = desktop.join("Spotify.lnk");
        if p.exists() {
            paths.push(p);
        }
    }
    if let Some(roaming) = dirs::config_dir() {
        let p = roaming
            .join("Microsoft")
            .join("Windows")
            .join("Start Menu")
            .join("Programs")
            .join("Spotify.lnk");
        if p.exists() {
            paths.push(p);
        }
    }
    paths
}

fn ensure_icon_deployed() -> Result<PathBuf, String> {
    let target = deployed_icon_path();
    fs::create_dir_all(logger::synctify_data_dir())
        .map_err(|e| format!("Failed to create Synctify data directory: {e}"))?;

    // Embed the official Synctify icon bytes right inside Synctify.exe so it works from anywhere
    let icon_bytes: &[u8] = include_bytes!("../icons/icon.ico");
    fs::write(&target, icon_bytes)
        .map_err(|e| format!("Failed to write Synctify shortcut icon: {e}"))?;
    Ok(target)
}

pub fn apply_shortcut_icons(spotify_exe: &Path) -> Result<ShortcutApplyResult, String> {
    let icon_path = ensure_icon_deployed()?;
    let shortcuts = find_spotify_shortcuts();

    let mut backups: Vec<ShortcutBackup> = Vec::new();
    let mut updated_paths: Vec<String> = Vec::new();

    // If no Spotify shortcut exists on Desktop, create one cleanly
    let mut targets = shortcuts;
    if targets.is_empty() {
        if let Some(desktop) = dirs::desktop_dir() {
            let p = desktop.join("Spotify.lnk");
            targets.push(p);
        }
    }

    let launcher_exe = std::env::current_exe()
        .ok()
        .filter(|p| p.exists())
        .unwrap_or_else(|| spotify_exe.to_path_buf());
    let launcher_args = if launcher_exe != spotify_exe {
        "--launch-spotify"
    } else {
        ""
    };

    for lnk in targets {
        let lnk_esc = lnk.to_string_lossy().replace('\'', "''");
        let exe_esc = launcher_exe.to_string_lossy().replace('\'', "''");
        let icon_esc = icon_path.to_string_lossy().replace('\'', "''");
        let work_esc = spotify_exe
            .parent()
            .unwrap_or(spotify_exe)
            .to_string_lossy()
            .replace('\'', "''");

        // Capture existing icon before updating (if shortcut exists)
        if lnk.exists() {
            let read_script = format!(
                "$ws = New-Object -ComObject WScript.Shell; $s = $ws.CreateShortcut('{lnk_esc}'); Write-Output \"$($s.TargetPath)|$($s.IconLocation)\""
            );
            if let Ok(out) = hidden_command("powershell")
                .args(["-NoProfile", "-NonInteractive", "-Command", &read_script])
                .output()
            {
                let line = String::from_utf8_lossy(&out.stdout).trim().to_string();
                let mut parts = line.splitn(2, '|');
                let target_path = parts.next().unwrap_or("").to_string();
                let icon_loc = parts.next().unwrap_or("").to_string();
                if !icon_loc.to_lowercase().contains("synctify-app-icon-v2.ico")
                    && !icon_loc.to_lowercase().contains("synctify-spotify.ico")
                {
                    backups.push(ShortcutBackup {
                        shortcut_path: lnk.to_string_lossy().to_string(),
                        original_icon_location: icon_loc,
                        original_target_path: target_path,
                    });
                }
            }
        }

        let update_script = format!(
            "$ws = New-Object -ComObject WScript.Shell; $s = $ws.CreateShortcut('{lnk_esc}'); $s.TargetPath = '{exe_esc}'; $s.Arguments = '{launcher_args}'; $s.WorkingDirectory = '{work_esc}'; $s.IconLocation = '{icon_esc},0'; $s.Description = 'Spotify (Enhanced with Synctify + Floating Lyrics)'; $s.Save()"
        );
        let res = hidden_command("powershell")
            .args(["-NoProfile", "-NonInteractive", "-Command", &update_script])
            .output()
            .map_err(|e| format!("Failed to update shortcut {}: {e}", lnk.display()))?;

        if res.status.success() {
            updated_paths.push(lnk.to_string_lossy().to_string());
            logger::info("shortcuts", &format!("Updated shortcut icon: {}", lnk.display()));
        } else {
            let stderr = String::from_utf8_lossy(&res.stderr);
            logger::warn("shortcuts", &format!("Shortcut update failed for {}: {stderr}", lnk.display()));
        }
    }

    if !backups.is_empty() && !backup_file_path().exists() {
        if let Ok(json) = serde_json::to_string_pretty(&backups) {
            let _ = fs::write(backup_file_path(), json);
        }
    }

    // Refresh Windows shell icon cache gently
    let _ = hidden_command("ie4uinit.exe").args(["-show"]).output();

    Ok(ShortcutApplyResult {
        updated_count: updated_paths.len(),
        shortcut_paths: updated_paths,
        icon_path: icon_path.to_string_lossy().to_string(),
    })
}

pub fn restore_shortcut_icons() -> Result<usize, String> {
    let path = backup_file_path();
    if !path.exists() {
        return Ok(0);
    }
    let raw = fs::read_to_string(&path)
        .map_err(|e| format!("Failed to read shortcut backup: {e}"))?;
    let backups: Vec<ShortcutBackup> = serde_json::from_str(&raw)
        .map_err(|e| format!("Invalid shortcut backup file: {e}"))?;

    let mut restored = 0usize;
    for b in backups {
        let lnk = PathBuf::from(&b.shortcut_path);
        if !lnk.exists() {
            continue;
        }
        let lnk_esc = b.shortcut_path.replace('\'', "''");
        let icon_esc = b.original_icon_location.replace('\'', "''");
        let target_esc = b.original_target_path.replace('\'', "''");
        let script = format!(
            "$ws = New-Object -ComObject WScript.Shell; $s = $ws.CreateShortcut('{lnk_esc}'); if ('{target_esc}' -ne '') {{ $s.TargetPath = '{target_esc}'; $s.Arguments = ''; }}; $s.IconLocation = '{icon_esc}'; $s.Description = 'Spotify'; $s.Save()"
        );
        if let Ok(out) = hidden_command("powershell")
            .args(["-NoProfile", "-NonInteractive", "-Command", &script])
            .output()
        {
            if out.status.success() {
                restored += 1;
            }
        }
    }

    let _ = fs::remove_file(&path);
    let _ = hidden_command("ie4uinit.exe").args(["-show"]).output();
    logger::info("shortcuts", &format!("Restored {restored} original Spotify shortcut icon(s)."));
    Ok(restored)
}
