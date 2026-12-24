use crate::logger;
use crate::spotify::{self, SpotifyStatus};
use serde::{Deserialize, Serialize};
use std::fs::{self, File};
use std::io::{Read, Write};
use std::path::{Path, PathBuf};
use std::process::Command;
use std::time::{Duration, Instant};
use tauri::{AppHandle, Emitter};

#[cfg(target_os = "windows")]
use std::os::windows::process::CommandExt;

#[cfg(target_os = "windows")]
const CREATE_NO_WINDOW: u32 = 0x08000000;

const OFFICIAL_SPOTIFY_SETUP_URL: &str = "https://download.scdn.co/SpotifySetup.exe";

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SpotifyInstallProgress {
    pub phase: String, // "downloading" | "verifying" | "installing" | "waiting" | "done" | "error"
    pub progress: u8,  // 0..100
    pub downloaded_bytes: u64,
    pub total_bytes: u64,
    pub message: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SpotifyInstallOutcome {
    pub success: bool,
    pub status: SpotifyStatus,
    pub installer_signer: Option<String>,
    pub message: String,
}

fn emit_progress(
    app: &AppHandle,
    phase: &str,
    progress: u8,
    downloaded_bytes: u64,
    total_bytes: u64,
    message: &str,
) {
    let _ = app.emit(
        "spotify-install-progress",
        SpotifyInstallProgress {
            phase: phase.to_string(),
            progress,
            downloaded_bytes,
            total_bytes,
            message: message.to_string(),
        },
    );
}

fn hidden_command(program: &str) -> Command {
    let mut cmd = Command::new(program);
    #[cfg(target_os = "windows")]
    cmd.creation_flags(CREATE_NO_WINDOW);
    cmd
}

fn verify_authenticode_signature(exe_path: &Path) -> Result<String, String> {
    let escaped = exe_path.to_string_lossy().replace('\'', "''");
    let script = format!(
        "$sig = Get-AuthenticodeSignature -LiteralPath '{escaped}'; Write-Output \"$($sig.Status)|$($sig.SignerCertificate.Subject)\""
    );
    let output = hidden_command("powershell")
        .args(["-NoProfile", "-NonInteractive", "-Command", &script])
        .output()
        .map_err(|e| format!("Failed to invoke signature check: {e}"))?;

    if !output.status.success() {
        return Err("Unable to verify digital signature of SpotifySetup.exe.".to_string());
    }

    let line = String::from_utf8_lossy(&output.stdout).trim().to_string();
    let mut parts = line.splitn(2, '|');
    let status = parts.next().unwrap_or("").trim();
    let subject = parts.next().unwrap_or("").trim();

    logger::info(
        "spotify-installer",
        &format!("Authenticode check -> status='{status}', subject='{subject}'"),
    );

    if status != "Valid" {
        return Err(format!(
            "Downloaded installer signature is not valid (status: {status}). Installation aborted for safety."
        ));
    }

    if !subject.to_lowercase().contains("spotify") {
        return Err(format!(
            "Downloaded installer is not signed by Spotify AB (signer: {subject}). Installation aborted for safety."
        ));
    }

    Ok(subject.to_string())
}

fn download_official_installer(app: &AppHandle, dest: &Path) -> Result<(), String> {
    logger::info(
        "spotify-installer",
        &format!("Downloading official Spotify installer from {OFFICIAL_SPOTIFY_SETUP_URL}"),
    );

    emit_progress(app, "downloading", 4, 0, 0, "Connecting to Spotify's official download server...");

    let agent = ureq::AgentBuilder::new()
        .timeout_connect(Duration::from_secs(15))
        .timeout_read(Duration::from_secs(30))
        .build();

    let response = agent
        .get(OFFICIAL_SPOTIFY_SETUP_URL)
        .call()
        .map_err(|e| format!("Failed to download official Spotify installer: {e}"))?;

    let total_bytes: u64 = response
        .header("content-length")
        .and_then(|v| v.parse::<u64>().ok())
        .unwrap_or(0);

    let mut reader = response.into_reader();
    let mut out = File::create(dest).map_err(|e| format!("Failed to create temporary installer file: {e}"))?;

    let mut buf = [0u8; 32768];
    let mut downloaded: u64 = 0;
    let mut last_emit = Instant::now();

    loop {
        let n = reader
            .read(&mut buf)
            .map_err(|e| format!("Download interrupted: {e}"))?;
        if n == 0 {
            break;
        }
        out.write_all(&buf[..n])
            .map_err(|e| format!("Failed writing installer data: {e}"))?;
        downloaded += n as u64;

        if last_emit.elapsed() >= Duration::from_millis(80) || (total_bytes > 0 && downloaded == total_bytes) {
            let pct = if total_bytes > 0 {
                (5 + (downloaded * 30 / total_bytes)).min(35) as u8
            } else {
                20
            };
            let msg = if total_bytes > 0 {
                format!(
                    "Downloading SpotifySetup.exe ({:.2} MB / {:.2} MB)...",
                    downloaded as f64 / 1_048_576.0,
                    total_bytes as f64 / 1_048_576.0
                )
            } else {
                format!("Downloading SpotifySetup.exe ({:.2} MB)...", downloaded as f64 / 1_048_576.0)
            };
            emit_progress(app, "downloading", pct, downloaded, total_bytes, &msg);
            last_emit = Instant::now();
        }
    }

    out.flush().map_err(|e| format!("Failed to flush installer file: {e}"))?;
    if downloaded < 100_000 {
        return Err(format!(
            "Downloaded file appears incomplete ({downloaded} bytes). Please check your internet connection."
        ));
    }

    logger::info("spotify-installer", &format!("Downloaded {downloaded} bytes."));
    Ok(())
}

pub fn install_official_spotify(app: &AppHandle) -> Result<SpotifyInstallOutcome, String> {
    let existing = spotify::detect_spotify();
    if existing.installed && existing.install_type == "desktop" && existing.compatible {
        emit_progress(app, "done", 100, 0, 0, "Compatible Spotify desktop installation already exists.");
        return Ok(SpotifyInstallOutcome {
            success: true,
            status: existing,
            installer_signer: None,
            message: "Spotify desktop is already installed and compatible.".to_string(),
        });
    }

    let tmp_dir = logger::synctify_data_dir().join("downloads");
    fs::create_dir_all(&tmp_dir)
        .map_err(|e| format!("Failed to create Synctify downloads directory: {e}"))?;
    let installer_path: PathBuf = tmp_dir.join("SpotifySetup.exe");

    // 1. Download official SpotifySetup.exe
    if let Err(e) = download_official_installer(app, &installer_path) {
        emit_progress(app, "error", 0, 0, 0, &e);
        return Err(e);
    }

    // 2. Verify Authenticode signature belongs to Spotify AB
    emit_progress(
        app,
        "verifying",
        40,
        0,
        0,
        "Verifying official Spotify AB digital signature...",
    );
    let signer = match verify_authenticode_signature(&installer_path) {
        Ok(s) => s,
        Err(e) => {
            let _ = fs::remove_file(&installer_path);
            emit_progress(app, "error", 40, 0, 0, &e);
            return Err(e);
        }
    };

    // 3. Run Spotify's official silent installer
    emit_progress(
        app,
        "installing",
        48,
        0,
        0,
        "Running Spotify's official installer in the background...",
    );
    logger::info("spotify-installer", "Launching SpotifySetup.exe /silent");

    let child = Command::new(&installer_path)
        .args(["/silent"])
        .spawn()
        .map_err(|e| {
            let msg = format!("Failed to launch SpotifySetup.exe: {e}");
            emit_progress(app, "error", 48, 0, 0, &msg);
            msg
        })?;

    // SpotifySetup.exe is a bootstrapper that downloads and installs Spotify into %APPDATA%\Spotify.
    // Poll for completion up to 180 seconds while updating live progress.
    let start = Instant::now();
    let max_wait = Duration::from_secs(180);
    let mut bootstrapper_pid = Some(child.id());

    loop {
        std::thread::sleep(Duration::from_secs(2));
        let elapsed = start.elapsed().as_secs();

        // Check if Spotify.exe and Apps\xpui.spa are ready and fully written
        let detected = spotify::detect_spotify();
        if detected.installed && detected.install_type == "desktop" && detected.xpui_path.is_some() {
            // Check xpui.spa is valid & readable (not mid-extract)
            if detected.compatible {
                // Close auto-launched Spotify gently only if user continues to patching later;
                // right now just verify it is installed.
                logger::info(
                    "spotify-installer",
                    &format!("Spotify installation verified (version: {:?})", detected.version),
                );
                let _ = fs::remove_file(&installer_path);
                emit_progress(
                    app,
                    "done",
                    100,
                    0,
                    0,
                    &format!(
                        "Spotify {} installed and verified successfully!",
                        detected.version.clone().unwrap_or_else(|| "desktop".to_string())
                    ),
                );
                return Ok(SpotifyInstallOutcome {
                    success: true,
                    status: detected,
                    installer_signer: Some(signer),
                    message: "Spotify desktop was installed and verified successfully.".to_string(),
                });
            }
        }

        // Check if SpotifySetup.exe is still running
        let setup_running = if let Some(pid) = bootstrapper_pid {
            let out = hidden_command("tasklist")
                .args(["/FI", &format!("PID eq {pid}"), "/NH"])
                .output();
            let alive = out
                .map(|o| String::from_utf8_lossy(&o.stdout).contains(&pid.to_string()))
                .unwrap_or(false);
            if !alive {
                bootstrapper_pid = None;
            }
            alive
        } else {
            false
        };

        let progress_pct = (50 + ((elapsed as f64 / 90.0) * 44.0) as u8).min(94);
        let msg = if setup_running {
            format!("Installing Spotify desktop ({elapsed}s elapsed)...")
        } else {
            format!("Finalising Spotify files and verifying installation ({elapsed}s elapsed)...")
        };
        emit_progress(app, "waiting", progress_pct, 0, 0, &msg);

        if start.elapsed() >= max_wait {
            let _ = fs::remove_file(&installer_path);
            let err = "Timed out waiting for SpotifySetup.exe to finish installing Spotify (180s). Check your internet connection or antivirus prompts and retry.".to_string();
            logger::error("spotify-installer", &err);
            emit_progress(app, "error", progress_pct, 0, 0, &err);
            return Err(err);
        }
    }
}
