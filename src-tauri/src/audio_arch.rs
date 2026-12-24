use crate::logger;
use serde::{Deserialize, Serialize};
use std::fs;
use std::path::PathBuf;

/// Foundation architecture for Synctify's future real-time audio enhancement engine.
/// V1.0 intentionally does NOT simulate or fake audio processing.
/// Real-time per-app EQ requires a legitimate Windows audio integration such as:
///   1. Windows Audio Processing Object (APO) driver (system/device level)
///   2. Equalizer APO integration (if user installs it)
///   3. WASAPI loopback capture + spectrum analyzer (read-only visualization)
///   4. Virtual audio cable routing (e.g., VB-Cable) for isolated Spotify EQ
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct EqBand {
    pub frequency_hz: u32,
    pub label: String,
    pub gain_db: f32,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct AudioProfile {
    pub name: String,
    pub description: String,
    pub bands: Vec<EqBand>,
    pub bass_boost_db: f32,
    pub sub_bass_db: f32,
    pub treble_enhance_db: f32,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct AudioEngineCapability {
    pub implemented: bool,
    pub active_backend: String,
    pub equalizer_apo_detected: bool,
    pub status_message: String,
    pub planned_features: Vec<String>,
    pub architecture_notes: Vec<String>,
}

pub fn default_10_band_frequencies() -> Vec<(u32, &'static str)> {
    vec![
        (31, "31 Hz"),
        (62, "62 Hz"),
        (125, "125 Hz"),
        (250, "250 Hz"),
        (500, "500 Hz"),
        (1000, "1 kHz"),
        (2000, "2 kHz"),
        (4000, "4 kHz"),
        (8000, "8 kHz"),
        (16000, "16 kHz"),
    ]
}

pub fn presets_dir() -> PathBuf {
    logger::synctify_data_dir().join("audio_presets")
}

pub fn detect_audio_capabilities() -> AudioEngineCapability {
    let eq_apo_path = PathBuf::from(r"C:\Program Files\EqualizerAPO\Editor.exe");
    let eq_apo_detected = eq_apo_path.exists();

    AudioEngineCapability {
        implemented: false,
        active_backend: if eq_apo_detected {
            "Equalizer APO detected (integration planned for V2)".to_string()
        } else {
            "None — real-time DSP engine planned for V2".to_string()
        },
        equalizer_apo_detected: eq_apo_detected,
        status_message: "Synctify V1.0 ships the modular audio profile architecture only. No fake sliders or simulated DSP are active.".to_string(),
        planned_features: vec![
            "10-band parametric equalizer (31 Hz – 16 kHz)".to_string(),
            "Sub-bass & bass shelf boost controls".to_string(),
            "Treble air & clarity enhancement".to_string(),
            "Custom EQ profile import / export (JSON)".to_string(),
            "WASAPI loopback real-time spectrum analyser".to_string(),
            "Optional Equalizer APO config bridge".to_string(),
        ],
        architecture_notes: vec![
            "Spotify desktop does not expose a plugin API for third-party DSP inside its audio pipeline.".to_string(),
            "Genuine Windows audio modification requires WASAPI + APO or a virtual audio routing device.".to_string(),
            "The Rust module audio_arch.rs defines the persistent profile schema ready for a future DSP backend.".to_string(),
        ],
    }
}

pub fn list_default_profiles() -> Vec<AudioProfile> {
    let make_bands = |gains: [f32; 10]| -> Vec<EqBand> {
        default_10_band_frequencies()
            .into_iter()
            .zip(gains)
            .map(|((freq, label), gain_db)| EqBand {
                frequency_hz: freq,
                label: label.to_string(),
                gain_db,
            })
            .collect()
    };

    vec![
        AudioProfile {
            name: "Flat Reference".to_string(),
            description: "Neutral baseline response with zero boost or cut.".to_string(),
            bands: make_bands([0.0; 10]),
            bass_boost_db: 0.0,
            sub_bass_db: 0.0,
            treble_enhance_db: 0.0,
        },
        AudioProfile {
            name: "Deep Bass".to_string(),
            description: "Warm sub-bass and low-end punch with clean mids.".to_string(),
            bands: make_bands([4.5, 4.0, 2.5, 0.5, 0.0, 0.0, 0.5, 1.0, 1.5, 1.0]),
            bass_boost_db: 3.5,
            sub_bass_db: 4.5,
            treble_enhance_db: 1.0,
        },
        AudioProfile {
            name: "Studio Clarity".to_string(),
            description: "Gentle vocal presence and airy upper-treble detail.".to_string(),
            bands: make_bands([1.0, 0.5, 0.0, -0.5, 0.5, 1.5, 2.0, 2.5, 3.0, 2.5]),
            bass_boost_db: 0.5,
            sub_bass_db: 1.0,
            treble_enhance_db: 2.5,
        },
    ]
}

pub fn ensure_presets_initialized() {
    let dir = presets_dir();
    if fs::create_dir_all(&dir).is_ok() {
        let sample = dir.join("flat-reference.json");
        if !sample.exists() {
            if let Some(first) = list_default_profiles().first() {
                if let Ok(json) = serde_json::to_string_pretty(first) {
                    let _ = fs::write(sample, json);
                }
            }
        }
    }
}
