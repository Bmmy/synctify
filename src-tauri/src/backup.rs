use crate::logger;
use chrono::Local;
use serde::{Deserialize, Serialize};
use sha2::{Digest, Sha256};
use std::fs::{self, File};
use std::io::Read;
use std::path::{Path, PathBuf};

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct BackupManifest {
    pub id: String,
    pub created_at: String,
    pub spotify_version: Option<String>,
    pub source_xpui_path: String,
    pub backup_xpui_path: String,
    pub original_sha256: String,
    pub size_bytes: u64,
}

pub fn backups_root() -> PathBuf {
    logger::synctify_data_dir().join("backups")
}

pub fn sha256_file(path: &Path) -> Result<String, String> {
    let mut file = File::open(path).map_err(|e| format!("Failed to open file for hashing: {e}"))?;
    let mut hasher = Sha256::new();
    let mut buf = [0u8; 65536];
    loop {
        let n = file
            .read(&mut buf)
            .map_err(|e| format!("Failed to read file for hashing: {e}"))?;
        if n == 0 {
            break;
        }
        hasher.update(&buf[..n]);
    }
    let result = hasher.finalize();
    Ok(result.iter().map(|b| format!("{b:02x}")).collect())
}

pub fn create_backup(xpui_path: &Path, spotify_version: Option<String>) -> Result<BackupManifest, String> {
    let id = Local::now().format("%Y%m%d-%H%M%S").to_string();
    let dir = backups_root().join(&id);
    fs::create_dir_all(&dir).map_err(|e| format!("Failed to create backup directory: {e}"))?;

    let backup_file = dir.join("xpui.spa");
    fs::copy(xpui_path, &backup_file).map_err(|e| format!("Failed to copy xpui.spa backup: {e}"))?;

    let original_sha256 = sha256_file(xpui_path)?;
    let backup_sha256 = sha256_file(&backup_file)?;
    if original_sha256 != backup_sha256 {
        let _ = fs::remove_dir_all(&dir);
        return Err("Backup integrity check failed: SHA-256 mismatch.".to_string());
    }

    let size_bytes = fs::metadata(&backup_file)
        .map(|m| m.len())
        .unwrap_or(0);

    let manifest = BackupManifest {
        id: id.clone(),
        created_at: Local::now().to_rfc3339(),
        spotify_version,
        source_xpui_path: xpui_path.to_string_lossy().to_string(),
        backup_xpui_path: backup_file.to_string_lossy().to_string(),
        original_sha256,
        size_bytes,
    };

    let manifest_json = serde_json::to_string_pretty(&manifest)
        .map_err(|e| format!("Failed to serialize backup manifest: {e}"))?;
    fs::write(dir.join("manifest.json"), manifest_json)
        .map_err(|e| format!("Failed to write backup manifest: {e}"))?;

    logger::info("backup", &format!("Created verified backup '{id}' ({size_bytes} bytes)."));
    Ok(manifest)
}

pub fn list_backups() -> Vec<BackupManifest> {
    let root = backups_root();
    let Ok(entries) = fs::read_dir(&root) else {
        return Vec::new();
    };
    let mut manifests = Vec::new();
    for entry in entries.flatten() {
        let manifest_path = entry.path().join("manifest.json");
        if let Ok(raw) = fs::read_to_string(&manifest_path) {
            if let Ok(m) = serde_json::from_str::<BackupManifest>(&raw) {
                manifests.push(m);
            }
        }
    }
    manifests.sort_by(|a, b| b.created_at.cmp(&a.created_at));
    manifests
}

pub fn restore_backup(backup_id: &str) -> Result<BackupManifest, String> {
    let dir = backups_root().join(backup_id);
    let manifest_path = dir.join("manifest.json");
    let raw = fs::read_to_string(&manifest_path)
        .map_err(|e| format!("Backup manifest not found for '{backup_id}': {e}"))?;
    let manifest: BackupManifest = serde_json::from_str(&raw)
        .map_err(|e| format!("Invalid backup manifest: {e}"))?;

    let backup_file = PathBuf::from(&manifest.backup_xpui_path);
    if !backup_file.exists() {
        return Err("Backup xpui.spa file is missing.".to_string());
    }

    let current_hash = sha256_file(&backup_file)?;
    if current_hash != manifest.original_sha256 {
        return Err("Backup file failed SHA-256 verification and cannot be restored safely.".to_string());
    }

    let dest = PathBuf::from(&manifest.source_xpui_path);
    let tmp = dest.with_extension("spa.synctify_restore.tmp");
    fs::copy(&backup_file, &tmp).map_err(|e| format!("Failed to stage restored xpui.spa: {e}"))?;
    fs::rename(&tmp, &dest).map_err(|e| {
        let _ = fs::remove_file(&tmp);
        format!("Failed to replace xpui.spa with backup: {e}")
    })?;

    logger::info("backup", &format!("Restored Spotify xpui.spa from backup '{backup_id}'."));
    Ok(manifest)
}
