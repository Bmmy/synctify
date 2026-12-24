use chrono::Local;
use serde::{Deserialize, Serialize};
use std::fs::{self, OpenOptions};
use std::io::Write;
use std::path::PathBuf;
use std::sync::Mutex;

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct LogEntry {
    pub timestamp: String,
    pub level: String,
    pub component: String,
    pub message: String,
}

static LOG_BUFFER: Mutex<Vec<LogEntry>> = Mutex::new(Vec::new());

pub fn synctify_data_dir() -> PathBuf {
    let base = dirs::data_local_dir().unwrap_or_else(|| PathBuf::from("."));
    base.join("Synctify")
}

pub fn logs_dir() -> PathBuf {
    synctify_data_dir().join("logs")
}

pub fn log_file_path() -> PathBuf {
    let date = Local::now().format("%Y-%m-%d").to_string();
    logs_dir().join(format!("synctify-{}.log", date))
}

pub fn log(level: &str, component: &str, message: &str) {
    let timestamp = Local::now().format("%Y-%m-%d %H:%M:%S").to_string();
    let entry = LogEntry {
        timestamp: timestamp.clone(),
        level: level.to_uppercase(),
        component: component.to_string(),
        message: message.to_string(),
    };

    if let Ok(mut buf) = LOG_BUFFER.lock() {
        buf.push(entry.clone());
        if buf.len() > 400 {
            let overflow = buf.len() - 400;
            buf.drain(0..overflow);
        }
    }

    let dir = logs_dir();
    if fs::create_dir_all(&dir).is_ok() {
        if let Ok(mut file) = OpenOptions::new()
            .create(true)
            .append(true)
            .open(log_file_path())
        {
            let _ = writeln!(
                file,
                "[{}] [{}] [{}] {}",
                timestamp, entry.level, entry.component, entry.message
            );
        }
    }
}

pub fn info(component: &str, message: &str) {
    log("INFO", component, message);
}

pub fn warn(component: &str, message: &str) {
    log("WARN", component, message);
}

pub fn error(component: &str, message: &str) {
    log("ERROR", component, message);
}

pub fn get_recent_logs() -> Vec<LogEntry> {
    LOG_BUFFER
        .lock()
        .map(|buf| buf.clone())
        .unwrap_or_default()
}
