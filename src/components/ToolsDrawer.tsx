import { useEffect, useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import { motion } from "framer-motion";
import { X, RotateCcw, Trash2, ShieldCheck, SlidersHorizontal, Terminal, Info } from "lucide-react";
import type { AudioEngineCapability, AudioProfile, BackupManifest, LogEntry } from "../types";

interface ToolsDrawerProps {
  tab: "backups" | "audio" | "logs";
  onChangeTab: (tab: "backups" | "audio" | "logs") => void;
  onClose: () => void;
  onStatusChanged: () => void;
}

export function ToolsDrawer({ tab, onChangeTab, onClose, onStatusChanged }: ToolsDrawerProps) {
  const [backups, setBackups] = useState<BackupManifest[]>([]);
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [logPath, setLogPath] = useState("");
  const [audioCap, setAudioCap] = useState<AudioEngineCapability | null>(null);
  const [profiles, setProfiles] = useState<AudioProfile[]>([]);
  const [apoMsg, setApoMsg] = useState<string>("");
  const [overlayVisible, setOverlayVisible] = useState(false);
  const [clickThrough, setClickThrough] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const loadData = async () => {
    try {
      const [b, l, lp, ac, pr, apo] = await Promise.all([
        invoke<BackupManifest[]>("cmd_list_backups"),
        invoke<LogEntry[]>("cmd_get_logs"),
        invoke<string>("cmd_get_log_path"),
        invoke<AudioEngineCapability>("cmd_get_audio_capability"),
        invoke<AudioProfile[]>("cmd_get_audio_profiles"),
        invoke<{ message: string }>("cmd_get_apo_status"),
      ]);
      setBackups(b);
      setLogs(l);
      setLogPath(lp);
      setAudioCap(ac);
      setProfiles(pr);
      setApoMsg(apo.message);
    } catch (e) {
      setMessage(String(e));
    }
  };

  const toggleOverlay = async (next: boolean) => {
    try {
      await invoke("cmd_toggle_lyrics_overlay", { show: next });
      setOverlayVisible(next);
    } catch (e) {
      setMessage(String(e));
    }
  };

  const toggleClickThrough = async (next: boolean) => {
    try {
      await invoke("cmd_set_lyrics_click_through", { enabled: next });
      setClickThrough(next);
    } catch (e) {
      setMessage(String(e));
    }
  };

  useEffect(() => {
    loadData();
  }, [tab]);

  const handleRestore = async (id: string) => {
    setBusy(true);
    setMessage(null);
    try {
      await invoke("cmd_restore_backup", { backupId: id });
      setMessage(`Restored Spotify xpui.spa from backup ${id}.`);
      onStatusChanged();
      await loadData();
    } catch (e) {
      setMessage(`Restore failed: ${e}`);
    } finally {
      setBusy(false);
    }
  };

  const handleUninstall = async () => {
    setBusy(true);
    setMessage(null);
    try {
      const res = await invoke<string>("cmd_uninstall_synctify");
      setMessage(res);
      onStatusChanged();
      await loadData();
    } catch (e) {
      setMessage(`Uninstall failed: ${e}`);
    } finally {
      setBusy(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/65 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: 12 }}
        transition={{ duration: 0.25 }}
        onClick={(e) => e.stopPropagation()}
        className="flex h-[520px] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-white/[0.1] bg-syn-bg2 shadow-panel"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/[0.06] px-5 py-3.5">
          <div className="flex items-center gap-1.5">
            {([
              { id: "backups", label: "Recovery & Uninstall", icon: ShieldCheck },
              { id: "audio", label: "Audio Architecture (V2)", icon: SlidersHorizontal },
              { id: "logs", label: "Logs", icon: Terminal },
            ] as const).map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => onChangeTab(item.id)}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                    active
                      ? "bg-syn-purple/20 text-white border border-syn-purple/40"
                      : "text-syn-muted hover:text-white"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {item.label}
                </button>
              );
            })}
          </div>
          <button
            onClick={onClose}
            className="flex h-7 w-7 items-center justify-center rounded-lg text-syn-muted transition hover:bg-white/[0.08] hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="syn-scroll flex-1 overflow-y-auto p-5">
          {message && (
            <div className="mb-4 rounded-xl border border-syn-purple/30 bg-syn-purple/10 px-3.5 py-2.5 text-xs text-white">
              {message}
            </div>
          )}

          {tab === "backups" && (
            <div className="space-y-4">
              <div className="flex items-center justify-between rounded-xl border border-syn-danger/25 bg-syn-danger/[0.06] p-4">
                <div>
                  <h4 className="text-sm font-semibold text-white">Safe Uninstall</h4>
                  <p className="mt-0.5 text-xs text-syn-muted">
                    Cleanly removes Synctify's stylesheet from Spotify without deleting Spotify or your account data.
                  </p>
                </div>
                <button
                  onClick={handleUninstall}
                  disabled={busy}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-syn-danger/90 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-syn-danger disabled:opacity-50"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Remove Synctify
                </button>
              </div>

              <div>
                <h4 className="mb-2 text-xs font-semibold uppercase tracking-wider text-syn-subtle">
                  Verified Backups ({backups.length})
                </h4>
                {backups.length === 0 ? (
                  <p className="rounded-xl border border-white/[0.06] bg-syn-panel p-4 text-xs text-syn-muted">
                    No backups created yet. Backups are automatically stored whenever you install Synctify.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {backups.map((b) => (
                      <div
                        key={b.id}
                        className="flex items-center justify-between gap-4 rounded-xl border border-white/[0.06] bg-syn-panel p-3.5"
                      >
                        <div className="min-w-0">
                          <p className="font-mono text-xs font-semibold text-white">{b.id}</p>
                          <p className="mt-0.5 text-[11px] text-syn-muted">
                            Spotify {b.spotifyVersion ? `v${b.spotifyVersion}` : "desktop"} &bull;{" "}
                            {(b.sizeBytes / 1024 / 1024).toFixed(1)} MB &bull; SHA-256{" "}
                            <span className="font-mono">{b.originalSha256.slice(0, 12)}…</span>
                          </p>
                        </div>
                        <button
                          onClick={() => handleRestore(b.id)}
                          disabled={busy}
                          className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-white/[0.1] bg-white/[0.05] px-3 py-1.5 text-xs font-medium text-white transition hover:border-syn-purple/50 hover:bg-syn-purple/15 disabled:opacity-50"
                        >
                          <RotateCcw className="h-3.5 w-3.5" />
                          Restore
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {tab === "audio" && (
            <div className="space-y-4">
              {/* Floating Lyrics Overlay Controls */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-syn-success/30 bg-syn-success/[0.07] p-4">
                <div>
                  <h4 className="text-sm font-semibold text-white">Floating Animated Lyrics Overlay</h4>
                  <p className="mt-0.5 text-xs text-syn-muted">
                    Transparent always-on-top Windows overlay synced via <span className="font-mono text-white/80">lrclib.net</span>.
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    onClick={() => toggleOverlay(!overlayVisible)}
                    className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
                      overlayVisible
                        ? "bg-syn-success text-black"
                        : "border border-white/15 bg-white/[0.06] text-white hover:bg-white/[0.12]"
                    }`}
                  >
                    {overlayVisible ? "Hide Overlay" : "Show Overlay"}
                  </button>
                  <button
                    onClick={() => toggleClickThrough(!clickThrough)}
                    className={`rounded-lg px-3 py-2 text-xs font-medium transition ${
                      clickThrough
                        ? "border border-syn-purple/50 bg-syn-purple/20 text-white"
                        : "border border-white/10 bg-white/[0.04] text-syn-muted hover:text-white"
                    }`}
                  >
                    {clickThrough ? "Click-Through ON" : "Click-Through OFF"}
                  </button>
                </div>
              </div>

              <div className="rounded-xl border border-syn-purple/30 bg-syn-purple/[0.08] p-4">
                <div className="flex items-start gap-2.5">
                  <Info className="mt-0.5 h-4 w-4 shrink-0 text-syn-purple" />
                  <div>
                    <h4 className="text-sm font-semibold text-white">Equalizer APO Live DSP Bridge</h4>
                    <p className="mt-1 text-xs leading-relaxed text-syn-muted">
                      {apoMsg || audioCap?.statusMessage || "Checking Equalizer APO..."}
                    </p>
                    <p className="mt-2 text-[11px] font-medium text-neutral-300">
                      Backend status: {audioCap?.activeBackend}
                    </p>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="rounded-xl border border-white/[0.06] bg-syn-panel p-4">
                  <h5 className="text-xs font-semibold uppercase tracking-wider text-syn-subtle">
                    Planned Capabilities
                  </h5>
                  <ul className="mt-2.5 space-y-1.5 text-xs text-syn-muted">
                    {(audioCap?.plannedFeatures ?? []).map((f, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-syn-purple" />
                        <span>{f}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="rounded-xl border border-white/[0.06] bg-syn-panel p-4">
                  <h5 className="text-xs font-semibold uppercase tracking-wider text-syn-subtle">
                    Saved Profile Schemas
                  </h5>
                  <div className="mt-2.5 space-y-2">
                    {profiles.map((p) => (
                      <div key={p.name} className="rounded-lg border border-white/[0.05] bg-black/25 p-2.5">
                        <p className="text-xs font-semibold text-white">{p.name}</p>
                        <p className="mt-0.5 text-[11px] text-syn-muted">{p.description}</p>
                        <div className="mt-2 flex items-end gap-1 h-7">
                          {p.bands.map((b) => {
                            const h = Math.max(18, Math.min(100, 50 + b.gainDb * 9));
                            return (
                              <div
                                key={b.frequencyHz}
                                title={`${b.label}: ${b.gainDb > 0 ? "+" : ""}${b.gainDb} dB`}
                                style={{ height: `${h}%` }}
                                className="flex-1 rounded-t bg-gradient-to-t from-syn-purpleDark to-syn-purple/90 opacity-85"
                              />
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {tab === "logs" && (
            <div className="space-y-3">
              <div className="flex items-center justify-between text-[11px] text-syn-subtle">
                <span>Log file:</span>
                <span className="font-mono truncate max-w-[460px] text-syn-muted">{logPath}</span>
              </div>
              <div className="rounded-xl border border-white/[0.06] bg-[#0B0B10] p-3 font-mono text-[11px] space-y-1.5 max-h-[360px] overflow-y-auto syn-scroll">
                {logs.length === 0 ? (
                  <p className="text-syn-subtle">No log entries yet.</p>
                ) : (
                  logs.map((entry, idx) => (
                    <div key={idx} className="leading-relaxed">
                      <span className="text-syn-subtle">[{entry.timestamp}]</span>{" "}
                      <span
                        className={
                          entry.level === "ERROR"
                            ? "text-syn-danger"
                            : entry.level === "WARN"
                            ? "text-syn-warning"
                            : "text-syn-purple"
                        }
                      >
                        {entry.level}
                      </span>{" "}
                      <span className="text-syn-success">[{entry.component}]</span>{" "}
                      <span className="text-white/90">{entry.message}</span>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>
      </motion.div>
    </motion.div>
  );
}
