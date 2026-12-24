use crate::logger;
use serde::{Deserialize, Serialize};
use std::fs;
use std::path::PathBuf;

fn default_true() -> bool {
    true
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SynctifyConfig {
    pub theme_preset: String,
    pub spacing_density: String,
    pub enhanced_cards: bool,
    pub smoother_transitions: bool,
    pub improved_typography: bool,
    pub refined_player_bar: bool,
    pub custom_loading_polish: bool,
    pub export_spicetify_theme: bool,
    #[serde(default = "default_true")]
    pub customize_shortcuts: bool,
    pub close_spotify_automatically: bool,
    pub create_backup: bool,
    pub last_installed_at: Option<String>,
    pub last_spotify_version: Option<String>,
}

impl Default for SynctifyConfig {
    fn default() -> Self {
        Self {
            theme_preset: "midnight-purple".to_string(),
            spacing_density: "comfortable".to_string(),
            enhanced_cards: true,
            smoother_transitions: true,
            improved_typography: true,
            refined_player_bar: true,
            custom_loading_polish: true,
            export_spicetify_theme: false,
            customize_shortcuts: true,
            close_spotify_automatically: true,
            create_backup: true,
            last_installed_at: None,
            last_spotify_version: None,
        }
    }
}

pub fn config_path() -> PathBuf {
    logger::synctify_data_dir().join("config.json")
}

pub fn load_config() -> SynctifyConfig {
    let path = config_path();
    if let Ok(raw) = fs::read_to_string(&path) {
        if let Ok(cfg) = serde_json::from_str::<SynctifyConfig>(&raw) {
            return cfg;
        }
        logger::warn("config", "Failed to parse existing config.json; using defaults.");
    }
    SynctifyConfig::default()
}

pub fn save_config(cfg: &SynctifyConfig) -> Result<(), String> {
    let dir = logger::synctify_data_dir();
    fs::create_dir_all(&dir).map_err(|e| format!("Failed to create config directory: {e}"))?;
    let json = serde_json::to_string_pretty(cfg)
        .map_err(|e| format!("Failed to serialize configuration: {e}"))?;
    fs::write(config_path(), json).map_err(|e| format!("Failed to save config.json: {e}"))?;
    logger::info("config", "Saved Synctify configuration.");
    Ok(())
}
