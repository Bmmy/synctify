use crate::logger;
use serde::{Deserialize, Serialize};
use std::fs;
use std::path::PathBuf;

const APO_CONFIG_DIR: &str = r"C:\Program Files\EqualizerAPO\config";
const INCLUDE_LINE: &str = "Include: synctify-eq.txt";

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ApoEqConfig {
    pub enabled: bool,
    pub bands: Vec<f32>, // 10 bands: 31, 62, 125, 250, 500, 1000, 2000, 4000, 8000, 16000
    pub bass_boost: f32,
    pub sub_bass: f32,
    pub treble: f32,
    pub overall_gain: f32,
    pub clip_protection: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ApoStatus {
    pub installed: bool,
    pub config_dir: String,
    pub active: bool,
    pub preamp_db: f32,
    pub message: String,
}

pub fn apo_status() -> ApoStatus {
    let dir = PathBuf::from(APO_CONFIG_DIR);
    let installed = dir.join("config.txt").exists();
    let eq_file = dir.join("synctify-eq.txt");
    let active = installed && eq_file.exists();
    ApoStatus {
        installed,
        config_dir: APO_CONFIG_DIR.to_string(),
        active,
        preamp_db: 0.0,
        message: if active {
            "Equalizer APO detected and Synctify live DSP filter is active.".to_string()
        } else if installed {
            "Equalizer APO detected. Apply EQ settings to activate real-time DSP processing.".to_string()
        } else {
            "Equalizer APO is not installed on this PC. Sliders save profiles only — install Equalizer APO (free, open-source) for real-time Windows audio DSP.".to_string()
        },
    }
}

pub fn apply_apo_eq(cfg: &ApoEqConfig) -> Result<ApoStatus, String> {
    let dir = PathBuf::from(APO_CONFIG_DIR);
    let config_txt = dir.join("config.txt");
    if !config_txt.exists() {
        return Ok(ApoStatus {
            installed: false,
            config_dir: APO_CONFIG_DIR.to_string(),
            active: false,
            preamp_db: 0.0,
            message: "Equalizer APO not detected — real-time DSP requires Equalizer APO installed.".to_string(),
        });
    }

    let eq_file = dir.join("synctify-eq.txt");
    if !cfg.enabled {
        let _ = fs::remove_file(&eq_file);
        logger::info("audio-apo", "Disabled Synctify live Equalizer APO filter.");
        return Ok(apo_status());
    }

    let freqs = [31u32, 62, 125, 250, 500, 1000, 2000, 4000, 8000, 16000];
    let mut max_positive: f32 = cfg.overall_gain.max(0.0);
    for (i, &g) in cfg.bands.iter().take(10).enumerate() {
        let effective = g + match i {
            0 => cfg.sub_bass,
            1 | 2 => cfg.bass_boost,
            8 | 9 => cfg.treble,
            _ => 0.0,
        };
        if effective > max_positive {
            max_positive = effective;
        }
    }

    let preamp_db = if cfg.clip_protection && max_positive > 0.0 {
        -max_positive + cfg.overall_gain.min(0.0)
    } else {
        cfg.overall_gain
    };

    let mut content = format!(
        "# Synctify V3 Real-Time Equalizer APO Filter\nPreamp: {:.1} dB\n",
        preamp_db
    );
    for (i, &freq) in freqs.iter().enumerate() {
        let base = cfg.bands.get(i).copied().unwrap_or(0.0);
        let gain = (base
            + match i {
                0 => cfg.sub_bass,
                1 | 2 => cfg.bass_boost,
                8 | 9 => cfg.treble,
                _ => 0.0,
            })
        .clamp(-12.0, 12.0);
        content.push_str(&format!(
            "Filter {}: ON PK Fc {} Hz Gain {:.1} dB Q 1.41\n",
            i + 1,
            freq,
            gain
        ));
    }

    fs::write(&eq_file, &content)
        .map_err(|e| format!("Failed to write synctify-eq.txt (check permissions): {e}"))?;

    // Backup config.txt once and ensure Include line exists
    let existing = fs::read_to_string(&config_txt)
        .map_err(|e| format!("Failed to read Equalizer APO config.txt: {e}"))?;
    if !existing.contains(INCLUDE_LINE) {
        let backup_path = dir.join("config.txt.synctify.bak");
        if !backup_path.exists() {
            let _ = fs::copy(&config_txt, &backup_path);
        }
        let updated = format!("{}\n{}\n", existing.trim_end(), INCLUDE_LINE);
        fs::write(&config_txt, updated)
            .map_err(|e| format!("Failed to update Equalizer APO config.txt: {e}"))?;
    }

    logger::info("audio-apo", &format!("Applied real-time Equalizer APO filter (preamp {preamp_db:.1} dB)."));

    Ok(ApoStatus {
        installed: true,
        config_dir: APO_CONFIG_DIR.to_string(),
        active: true,
        preamp_db,
        message: format!("Live DSP active via Equalizer APO (clipping protection preamp: {preamp_db:.1} dB)."),
    })
}
