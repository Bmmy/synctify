import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { invoke } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";
import {
  CheckCircle2,
  AlertTriangle,
  XCircle,
  RefreshCw,
  FolderOpen,
  Download,
  Loader2,
  ArrowRight,
  ArrowLeft,
  Disc3,
  Activity,
  Shield,
} from "lucide-react";
import type { SpotifyInstallOutcome, SpotifyInstallProgress, SpotifyStatus } from "../types";

interface DetectionStepProps {
  status: SpotifyStatus | null;
  scanning: boolean;
  onRescan: () => void;
  onBack: () => void;
  onNext: () => void;
}

export function DetectionStep({ status, scanning, onRescan, onBack, onNext }: DetectionStepProps) {
  const ready = Boolean(status?.installed && status?.compatible);
  const [installingSpotify, setInstallingSpotify] = useState(false);
  const [installProgress, setInstallProgress] = useState<SpotifyInstallProgress | null>(null);
  const [installError, setInstallError] = useState<string | null>(null);
  const [signerInfo, setSignerInfo] = useState<string | null>(null);

  useEffect(() => {
    const unlistenPromise = listen<SpotifyInstallProgress>("spotify-install-progress", (event) => {
      setInstallProgress(event.payload);
    });
    return () => {
      unlistenPromise.then((fn) => fn());
    };
  }, []);

  const handleInstallSpotify = async () => {
    setInstallingSpotify(true);
    setInstallError(null);
    setSignerInfo(null);
    setInstallProgress({
      phase: "downloading",
      progress: 3,
      downloadedBytes: 0,
      totalBytes: 0,
      message: "Preparing official Spotify installer...",
    });

    try {
      const outcome = await invoke<SpotifyInstallOutcome>("cmd_install_official_spotify");
      setSignerInfo(outcome.installerSigner);
      await onRescan();
    } catch (e) {
      setInstallError(typeof e === "string" ? e : String(e));
    } finally {
      setInstallingSpotify(false);
    }
  };

  return (
    <motion.div
      key="detection"
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -16 }}
      transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
      className="flex h-full flex-col justify-between"
    >
      <div>
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl font-bold tracking-tight text-white">
              Spotify Detection
            </h2>
            <p className="mt-1 text-sm text-syn-muted">
              Verifying your local Spotify installation, version, and write permissions.
            </p>
          </div>
          <button
            onClick={onRescan}
            disabled={scanning || installingSpotify}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-white/[0.08] bg-syn-panel px-3.5 py-2 text-xs font-medium text-white transition hover:border-syn-purple/40 hover:bg-syn-panelHover disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${scanning ? "animate-spin text-syn-purple" : ""}`} />
            Re-scan
          </button>
        </div>

        {/* Status Banner */}
        <div
          className={`mt-5 flex flex-col gap-3 rounded-2xl border p-4 ${
            ready
              ? "border-syn-success/30 bg-syn-success/[0.08]"
              : installingSpotify
              ? "border-syn-purple/40 bg-syn-purple/[0.09]"
              : status?.installed
              ? "border-syn-warning/30 bg-syn-warning/[0.08]"
              : "border-syn-danger/30 bg-syn-danger/[0.08]"
          }`}
        >
          <div className="flex items-center gap-3.5">
            {ready ? (
              <CheckCircle2 className="h-6 w-6 shrink-0 text-syn-success" />
            ) : installingSpotify ? (
              <Loader2 className="h-6 w-6 shrink-0 animate-spin text-syn-purple" />
            ) : status?.installed ? (
              <AlertTriangle className="h-6 w-6 shrink-0 text-syn-warning" />
            ) : (
              <XCircle className="h-6 w-6 shrink-0 text-syn-danger" />
            )}
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-white">
                {installingSpotify
                  ? "Installing Spotify Desktop..."
                  : scanning
                  ? "Scanning for Spotify installation..."
                  : ready
                  ? "Compatible Spotify desktop installation detected"
                  : status?.installType === "microsoft-store"
                  ? "Microsoft Store edition detected (desktop edition required)"
                  : "Spotify desktop is not installed yet"}
              </p>
              <p className="mt-0.5 text-xs text-syn-muted">
                {installingSpotify
                  ? installProgress?.message ?? "Downloading official installer..."
                  : ready
                  ? status?.needsRepair
                    ? "Spotify updated or Synctify files need repair — continue to re-apply your saved theme."
                    : status?.synctifyApplied && status?.settingsAppInstalled
                    ? "Synctify V2 themes & SYNCTIFY SETTINGS app are installed — continue to update or reconfigure."
                    : "All required Spotify files are verified and ready for Synctify V2 customisation."
                  : "Synctify can automatically download Spotify's signed official installer, verify it, and install it for you."}
              </p>
            </div>
            {!ready && (
              <button
                onClick={handleInstallSpotify}
                disabled={installingSpotify}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-white px-4 py-2 text-xs font-bold text-black transition hover:bg-neutral-200 disabled:opacity-50"
              >
                {installingSpotify ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    Installing...
                  </>
                ) : (
                  <>
                    <Download className="h-3.5 w-3.5" />
                    Install Spotify Automatically
                  </>
                )}
              </button>
            )}
          </div>

          {/* Live Automatic Install Progress */}
          {(installingSpotify || (installProgress && installProgress.phase !== "error" && ready && signerInfo)) && (
            <div className="pt-1">
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/[0.1]">
                <motion.div
                  className="syn-shimmer relative h-full rounded-full bg-gradient-to-r from-syn-purpleDark via-syn-purple to-[#B47EFF]"
                  animate={{ width: `${Math.max(4, installProgress?.progress ?? 4)}%` }}
                  transition={{ duration: 0.3 }}
                />
              </div>
              <div className="mt-1.5 flex items-center justify-between text-[11px]">
                <span className="text-syn-muted">
                  {signerInfo ? `Verified signature: ${signerInfo}` : installProgress?.message}
                </span>
                <span className="font-mono text-syn-purple">{installProgress?.progress ?? 0}%</span>
              </div>
            </div>
          )}

          {installError && (
            <div className="rounded-lg border border-syn-danger/35 bg-syn-danger/10 px-3 py-2 text-xs text-red-200">
              {installError}
            </div>
          )}
        </div>

        {/* Details Grid */}
        <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="rounded-xl border border-white/[0.06] bg-syn-panel/80 p-3.5">
            <div className="flex items-center gap-2 text-[11px] font-medium uppercase tracking-wider text-syn-subtle">
              <Disc3 className="h-3.5 w-3.5 text-syn-purple" />
              Version &amp; Edition
            </div>
            <p className="mt-1.5 font-mono text-sm font-semibold text-white">
              {status?.version ? `v${status.version}` : "—"}
              <span className="ml-2 rounded-md bg-white/[0.06] px-1.5 py-0.5 font-sans text-[10px] font-medium uppercase text-syn-muted">
                {status?.installType ?? "none"}
              </span>
            </p>
          </div>

          <div className="rounded-xl border border-white/[0.06] bg-syn-panel/80 p-3.5">
            <div className="flex items-center gap-2 text-[11px] font-medium uppercase tracking-wider text-syn-subtle">
              <Activity className="h-3.5 w-3.5 text-syn-purple" />
              Process Status
            </div>
            <div className="mt-1.5 flex items-center gap-2 text-sm font-semibold text-white">
              <span
                className={`h-2 w-2 rounded-full ${
                  status?.isRunning ? "bg-syn-warning shadow-[0_0_8px_#F59E0B]" : "bg-syn-success"
                }`}
              />
              {status?.isRunning ? "Running (will close cleanly)" : "Closed & ready"}
            </div>
          </div>

          <div className="rounded-xl border border-white/[0.06] bg-syn-panel/80 p-3.5 sm:col-span-2">
            <div className="flex items-center gap-2 text-[11px] font-medium uppercase tracking-wider text-syn-subtle">
              <FolderOpen className="h-3.5 w-3.5 text-syn-purple" />
              Installation Path
            </div>
            <p className="mt-1.5 truncate font-mono text-xs text-syn-muted">
              {status?.installPath ?? "Not detected"}
            </p>
          </div>

          <div className="rounded-xl border border-white/[0.06] bg-syn-panel/80 p-3.5 sm:col-span-2">
            <div className="flex items-center gap-2 text-[11px] font-medium uppercase tracking-wider text-syn-subtle">
              <Shield className="h-3.5 w-3.5 text-syn-purple" />
              Compatibility Checks
            </div>
            <ul className="mt-2 space-y-1.5">
              {(status?.compatibilityNotes ?? []).map((note, i) => (
                <li key={i} className="flex items-start gap-2 text-xs text-syn-muted">
                  <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-syn-purple" />
                  <span>{note}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      {/* Footer */}
      <div className="flex items-center justify-between border-t border-white/[0.06] pt-4 mt-4">
        <button
          onClick={onBack}
          disabled={installingSpotify}
          className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-medium text-syn-muted transition hover:bg-white/[0.05] hover:text-white disabled:opacity-40"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back
        </button>
        <button
          onClick={onNext}
          disabled={!ready || scanning || installingSpotify}
          className="inline-flex items-center gap-2 rounded-xl bg-white px-6 py-2.5 text-sm font-bold text-black transition hover:bg-neutral-200 disabled:cursor-not-allowed disabled:opacity-40"
        >
          Configure Preferences
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>
    </motion.div>
  );
}
