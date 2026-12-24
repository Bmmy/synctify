use crate::logger;
use chrono::Utc;
use regex::Regex;
use serde::{Deserialize, Serialize};
use std::collections::HashMap;
use std::io::{BufRead, BufReader};
use std::process::{Command, Stdio};
use std::sync::{Mutex, Once};
use std::time::Duration;

#[cfg(target_os = "windows")]
use std::os::windows::process::CommandExt;

#[cfg(target_os = "windows")]
const CREATE_NO_WINDOW: u32 = 0x08000000;

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct NowPlayingTrack {
    pub is_playing: bool,
    pub artist: String,
    pub title: String,
    pub album: String,
    pub position_ms: i64,
    pub duration_ms: i64,
    pub raw_window_title: String,
}

#[derive(Debug, Clone, Default)]
struct CachedMediaState {
    is_playing: bool,
    artist: String,
    title: String,
    album: String,
    /// Raw GSMTC Position snapshot taken at `last_updated_ms`
    position_ms: i64,
    duration_ms: i64,
    /// Exact WinRT `LastUpdatedTime` converted to Unix milliseconds (UTC)
    last_updated_ms: i64,
    status_text: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct LyricLine {
    pub time_ms: Option<u64>,
    pub text: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct LyricsResult {
    pub found: bool,
    pub synced: bool,
    pub source: String,
    pub artist: String,
    pub title: String,
    pub lines: Vec<LyricLine>,
}

static MEDIA_STATE: Mutex<Option<CachedMediaState>> = Mutex::new(None);
static LYRICS_CACHE: Mutex<Option<HashMap<String, LyricsResult>>> = Mutex::new(None);
static WORKER_ONCE: Once = Once::new();

/// Single persistent Windows GSMTC worker thread.
/// Emits: STATUS|POS_MS|DUR_MS|LAST_UPDATED_UNIX_MS|ARTIST|ALBUM|TITLE
/// Uses exact WinRT `LastUpdatedTime` to eliminate frozen-snapshot lyric delay completely!
pub fn start_gsmtc_worker() {
    WORKER_ONCE.call_once(|| {
        std::thread::spawn(|| {
            let ps_script = r#"
$ErrorActionPreference = 'SilentlyContinue'
Add-Type -AssemblyName System.Runtime.WindowsRuntime
$asTaskGeneric = ([System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object { $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation`1' })[0]
Function Await($WinRtTask, $ResultType) {
  $asTask = $asTaskGeneric.MakeGenericMethod($ResultType)
  $netTask = $asTask.Invoke($null, @($WinRtTask))
  $netTask.Wait(-1) | Out-Null
  $netTask.Result
}
[Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager,Windows.Media.Control,ContentType=WindowsRuntime] | Out-Null
$mgr = Await ([Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager]::RequestAsync()) ([Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager])
while ($true) {
  try {
    $sessions = $mgr.GetSessions()
    $spot = $sessions | Where-Object { $_.SourceAppUserModelId -match 'Spotify' } | Select-Object -First 1
    if ($null -ne $spot) {
      $pb = $spot.GetPlaybackInfo()
      $tl = $spot.GetTimelineProperties()
      $mp = Await ($spot.TryGetMediaPropertiesAsync()) ([Windows.Media.Control.GlobalSystemMediaTransportControlsSessionMediaProperties])
      $status = [string]$pb.PlaybackStatus
      $pos = [int64]$tl.Position.TotalMilliseconds
      $dur = [int64]$tl.EndTime.TotalMilliseconds
      $lastMs = [int64]$tl.LastUpdatedTime.ToUniversalTime().ToUnixTimeMilliseconds()
      $title = ($mp.Title -replace '\|',' ' -replace "`r|`n",' ').Trim()
      $artist = ($mp.Artist -replace '\|',' ' -replace "`r|`n",' ').Trim()
      $album = ($mp.AlbumTitle -replace '\|',' ' -replace "`r|`n",' ').Trim()
      [Console]::Out.WriteLine("$status|$pos|$dur|$lastMs|$artist|$album|$title")
      [Console]::Out.Flush()
    } else {
      [Console]::Out.WriteLine("Closed|0|0|0|||")
      [Console]::Out.Flush()
    }
  } catch {
    [Console]::Out.WriteLine("Error|0|0|0|||")
    [Console]::Out.Flush()
  }
  Start-Sleep -Milliseconds 150
}
"#;

            let mut cmd = Command::new("powershell");
            cmd.args(["-NoProfile", "-NonInteractive", "-WindowStyle", "Hidden", "-Command", ps_script])
                .stdout(Stdio::piped())
                .stderr(Stdio::null());
            #[cfg(target_os = "windows")]
            cmd.creation_flags(CREATE_NO_WINDOW);

            match cmd.spawn() {
                Ok(mut child) => {
                    logger::info("lyrics", "Started GSMTC V6 true-position tracker (LastUpdatedTime compensated).");
                    if let Some(stdout) = child.stdout.take() {
                        let reader = BufReader::new(stdout);
                        for line in reader.lines().map_while(Result::ok) {
                            let parts: Vec<&str> = line.splitn(7, '|').collect();
                            if parts.len() == 7 {
                                let status = parts[0];
                                let pos_ms: i64 = parts[1].parse().unwrap_or(0);
                                let dur_ms: i64 = parts[2].parse().unwrap_or(0);
                                let last_updated_ms: i64 = parts[3].parse().unwrap_or(0);
                                let artist = parts[4].trim().to_string();
                                let album = parts[5].trim().to_string();
                                let title = parts[6].trim().to_string();
                                let is_playing = status.eq_ignore_ascii_case("Playing");

                                if let Ok(mut guard) = MEDIA_STATE.lock() {
                                    *guard = Some(CachedMediaState {
                                        is_playing,
                                        artist,
                                        title,
                                        album,
                                        position_ms: pos_ms.max(0),
                                        duration_ms: dur_ms.max(0),
                                        last_updated_ms: if last_updated_ms > 0 {
                                            last_updated_ms
                                        } else {
                                            Utc::now().timestamp_millis()
                                        },
                                        status_text: status.to_string(),
                                    });
                                }
                            }
                        }
                    }
                    let _ = child.wait();
                }
                Err(e) => {
                    logger::error("lyrics", &format!("Failed to start GSMTC V6 tracker: {e}"));
                }
            }
        });
    });
}

pub fn get_now_playing() -> NowPlayingTrack {
    start_gsmtc_worker();

    if let Ok(guard) = MEDIA_STATE.lock() {
        if let Some(st) = guard.as_ref() {
            let now_ms = Utc::now().timestamp_millis();
            // CRITICAL V6 FIX: Compute true position relative to WinRT's `LastUpdatedTime`
            // (not the poll time!), removing the 1–5s frozen snapshot delay completely!
            let elapsed = if st.is_playing {
                (now_ms - st.last_updated_ms).max(0)
            } else {
                0
            };
            let pos = if st.duration_ms > 0 {
                (st.position_ms + elapsed).min(st.duration_ms)
            } else {
                st.position_ms + elapsed
            };
            return NowPlayingTrack {
                is_playing: st.is_playing && !st.title.is_empty(),
                artist: st.artist.clone(),
                title: st.title.clone(),
                album: st.album.clone(),
                position_ms: pos,
                duration_ms: st.duration_ms,
                raw_window_title: st.status_text.clone(),
            };
        }
    }

    NowPlayingTrack {
        is_playing: false,
        artist: String::new(),
        title: String::new(),
        album: String::new(),
        position_ms: 0,
        duration_ms: 0,
        raw_window_title: String::new(),
    }
}

fn urlencode(s: &str) -> String {
    let mut out = String::new();
    for b in s.bytes() {
        match b {
            b'A'..=b'Z' | b'a'..=b'z' | b'0'..=b'9' | b'-' | b'_' | b'.' | b'~' => out.push(b as char),
            b' ' => out.push('+'),
            _ => out.push_str(&format!("%{:02X}", b)),
        }
    }
    out
}

fn parse_lrc(raw: &str) -> Vec<LyricLine> {
    let re = Regex::new(r"^\[(\d{1,2}):(\d{2})(?:\.(\d{1,3}))?\]\s*(.*)$").unwrap();
    let mut lines = Vec::new();
    for line in raw.lines() {
        if let Some(caps) = re.captures(line.trim()) {
            let mins: u64 = caps[1].parse().unwrap_or(0);
            let secs: u64 = caps[2].parse().unwrap_or(0);
            let frac_str = caps.get(3).map(|m| m.as_str()).unwrap_or("0");
            let ms: u64 = match frac_str.len() {
                1 => frac_str.parse::<u64>().unwrap_or(0) * 100,
                2 => frac_str.parse::<u64>().unwrap_or(0) * 10,
                _ => frac_str.parse::<u64>().unwrap_or(0),
            };
            let text = caps[4].trim().to_string();
            if !text.is_empty() {
                lines.push(LyricLine {
                    time_ms: Some((mins * 60 + secs) * 1000 + ms),
                    text,
                });
            }
        }
    }
    lines.sort_by_key(|l| l.time_ms.unwrap_or(0));
    lines
}

fn try_lrclib_url(agent: &ureq::Agent, url: &str, artist: &str, title: &str) -> Option<LyricsResult> {
    let resp = agent.get(url).set("User-Agent", "Synctify/6.0").call().ok()?;
    let raw = resp.into_string().ok()?;
    let json = serde_json::from_str::<serde_json::Value>(&raw).ok()?;

    if let Some(synced_str) = json.get("syncedLyrics").and_then(|v| v.as_str()) {
        let parsed = parse_lrc(synced_str);
        if !parsed.is_empty() {
            return Some(LyricsResult {
                found: true,
                synced: true,
                source: "lrclib.net (exact match)".to_string(),
                artist: artist.to_string(),
                title: title.to_string(),
                lines: parsed,
            });
        }
    }
    if let Some(plain) = json.get("plainLyrics").and_then(|v| v.as_str()) {
        let lines: Vec<LyricLine> = plain
            .lines()
            .map(|l| l.trim())
            .filter(|l| !l.is_empty())
            .map(|l| LyricLine {
                time_ms: None,
                text: l.to_string(),
            })
            .collect();
        if !lines.is_empty() {
            return Some(LyricsResult {
                found: true,
                synced: false,
                source: "lrclib.net (unsynced)".to_string(),
                artist: artist.to_string(),
                title: title.to_string(),
                lines,
            });
        }
    }
    None
}

pub fn fetch_lyrics(artist: &str, title: &str, album: &str, duration_ms: i64) -> LyricsResult {
    let dur_sec = if duration_ms > 0 { duration_ms / 1000 } else { 0 };
    let key = format!(
        "{}||{}||{}||{}",
        artist.to_lowercase(),
        title.to_lowercase(),
        album.to_lowercase(),
        dur_sec
    );

    if let Ok(guard) = LYRICS_CACHE.lock() {
        if let Some(map) = guard.as_ref() {
            if let Some(hit) = map.get(&key) {
                return hit.clone();
            }
        }
    }

    let agent = ureq::AgentBuilder::new()
        .timeout_connect(Duration::from_secs(6))
        .timeout_read(Duration::from_secs(8))
        .build();

    // 1. Exact match with artist + title + album + duration
    let mut url_exact = format!(
        "https://lrclib.net/api/get?artist_name={}&track_name={}",
        urlencode(artist),
        urlencode(title)
    );
    if !album.is_empty() {
        url_exact.push_str(&format!("&album_name={}", urlencode(album)));
    }
    if dur_sec > 0 {
        url_exact.push_str(&format!("&duration={dur_sec}"));
    }

    let result = try_lrclib_url(&agent, &url_exact, artist, title)
        .or_else(|| {
            // 2. Fallback to artist + title only if exact album/duration missed
            let url_simple = format!(
                "https://lrclib.net/api/get?artist_name={}&track_name={}",
                urlencode(artist),
                urlencode(title)
            );
            try_lrclib_url(&agent, &url_simple, artist, title)
        })
        .unwrap_or_else(|| LyricsResult {
            found: false,
            synced: false,
            source: "lrclib.net".to_string(),
            artist: artist.to_string(),
            title: title.to_string(),
            lines: Vec::new(),
        });

    if let Ok(mut guard) = LYRICS_CACHE.lock() {
        let map = guard.get_or_insert_with(HashMap::new);
        if map.len() > 120 {
            map.clear();
        }
        map.insert(key, result.clone());
    }

    result
}
