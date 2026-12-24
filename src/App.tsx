import { useEffect, useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";
import { getCurrentWindow } from "@tauri-apps/api/window";
import { AnimatePresence } from "framer-motion";
import { LoadingScreen } from "./components/LoadingScreen";
import { TitleBar } from "./components/TitleBar";
import { WelcomeStep } from "./components/WelcomeStep";
import { DetectionStep } from "./components/DetectionStep";
import { ConfigStep } from "./components/ConfigStep";
import { InstallStep } from "./components/InstallStep";
import { CompleteStep } from "./components/CompleteStep";
import { ToolsDrawer } from "./components/ToolsDrawer";
import {
  DEFAULT_CONFIG,
  type InstallProgressEvent,
  type InstallResult,
  type SpotifyStatus,
  type SynctifyConfig,
} from "./types";

type Step = 0 | 1 | 2 | 3 | 4;

const STEP_LABELS = ["Welcome", "Detection", "Configure", "Install", "Finish"];

export default function App() {
  const [loading, setLoading] = useState(true);
  const [loadStatus, setLoadStatus] = useState("Initializing Synctify engine...");
  const [loadProgress, setLoadProgress] = useState(14);

  const [step, setStep] = useState<Step>(0);
  const [spotifyStatus, setSpotifyStatus] = useState<SpotifyStatus | null>(null);
  const [scanning, setScanning] = useState(false);
  const [config, setConfig] = useState<SynctifyConfig>(DEFAULT_CONFIG);

  const [stages, setStages] = useState<Record<string, InstallProgressEvent>>({});
  const [overallProgress, setOverallProgress] = useState(0);
  const [installError, setInstallError] = useState<string | null>(null);
  const [installResult, setInstallResult] = useState<InstallResult | null>(null);

  const [drawerTab, setDrawerTab] = useState<"backups" | "audio" | "logs" | null>(null);

  const scanSpotify = async () => {
    setScanning(true);
    try {
      const status = await invoke<SpotifyStatus>("cmd_detect_spotify");
      setSpotifyStatus(status);
    } finally {
      setScanning(false);
    }
  };

  useEffect(() => {
    let mounted = true;
    const boot = async () => {
      try {
        setLoadStatus("Loading user preferences...");
        setLoadProgress(32);
        const saved = await invoke<SynctifyConfig>("cmd_load_config");
        if (mounted) setConfig(saved);

        setLoadStatus("Scanning Spotify installation...");
        setLoadProgress(68);
        const status = await invoke<SpotifyStatus>("cmd_detect_spotify");
        if (mounted) setSpotifyStatus(status);

        setLoadStatus("Preparing setup wizard...");
        setLoadProgress(100);
      } catch {
        // Keep defaults gracefully if startup probe fails
      } finally {
        window.setTimeout(() => {
          if (mounted) setLoading(false);
        }, 1250);
      }
    };
    boot();

    const unlistenPromise = listen<InstallProgressEvent>("install-progress", (event) => {
      const payload = event.payload;
      setStages((prev) => ({ ...prev, [payload.stageId]: payload }));
      setOverallProgress(payload.progress);
    });

    return () => {
      mounted = false;
      unlistenPromise.then((fn) => fn());
    };
  }, []);

  const handleInstall = async () => {
    setStep(3);
    setStages({});
    setOverallProgress(4);
    setInstallError(null);
    setInstallResult(null);

    try {
      const result = await invoke<InstallResult>("cmd_install_synctify", { cfg: config });
      setInstallResult(result);
      await scanSpotify();
      window.setTimeout(() => setStep(4), 500);
    } catch (e) {
      setInstallError(typeof e === "string" ? e : String(e));
    }
  };

  const handleLaunchSpotify = async () => {
    try {
      await invoke("cmd_launch_spotify", { exePath: spotifyStatus?.exePath ?? null });
    } catch (e) {
      console.error("Failed to launch Spotify:", e);
    }
  };

  const handleFinish = () => {
    getCurrentWindow().close();
  };

  return (
    <div className="flex h-screen w-screen flex-col syn-bg-ambient overflow-hidden border border-white/[0.08]">
      <AnimatePresence>
        {loading && <LoadingScreen statusText={loadStatus} progress={loadProgress} />}
      </AnimatePresence>

      <TitleBar onOpenDrawer={(tab) => setDrawerTab(tab)} />

      {/* Main Content Shell */}
      <main className="relative flex flex-1 flex-col min-h-0 px-6 sm:px-9 py-4">
        <div className="pointer-events-none absolute inset-0 syn-grid-overlay opacity-20" />

        {/* Stepper Bar */}
        <nav className="relative z-10 mb-4 flex items-center justify-center gap-2 shrink-0">
          {STEP_LABELS.map((label, idx) => {
            const active = step === idx;
            const completed = step > idx;
            return (
              <div key={label} className="flex items-center gap-2">
                <div
                  className={`flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-semibold transition ${
                    active
                      ? "bg-white text-black border border-white"
                      : completed
                      ? "bg-syn-success/15 text-syn-success border border-syn-success/25"
                      : "bg-white/[0.04] text-syn-subtle border border-white/[0.06]"
                  }`}
                >
                  <span
                    className={`flex h-4 w-4 items-center justify-center rounded-full text-[10px] ${
                      active
                        ? "bg-black text-white"
                        : completed
                        ? "bg-syn-success text-black"
                        : "bg-white/[0.08] text-syn-subtle"
                    }`}
                  >
                    {idx + 1}
                  </span>
                  <span className="hidden sm:inline">{label}</span>
                </div>
                {idx < STEP_LABELS.length - 1 && (
                  <div
                    className={`h-px w-4 sm:w-8 ${
                      completed ? "bg-syn-success/50" : "bg-white/[0.08]"
                    }`}
                  />
                )}
              </div>
            );
          })}
        </nav>

        {/* Active Wizard Card */}
        <section className="relative z-10 mx-auto flex w-full max-w-4xl flex-1 flex-col min-h-0 overflow-hidden rounded-3xl border border-white/[0.08] bg-syn-bg2/95 p-5 sm:p-6 shadow-panel backdrop-blur-md">
          <AnimatePresence mode="wait">
            {step === 0 && <WelcomeStep onNext={() => setStep(1)} />}
            {step === 1 && (
              <DetectionStep
                status={spotifyStatus}
                scanning={scanning}
                onRescan={scanSpotify}
                onBack={() => setStep(0)}
                onNext={() => setStep(2)}
              />
            )}
            {step === 2 && (
              <ConfigStep
                config={config}
                onChange={setConfig}
                onBack={() => setStep(1)}
                onInstall={handleInstall}
              />
            )}
            {step === 3 && (
              <InstallStep
                stages={stages}
                overallProgress={overallProgress}
                error={installError}
                onRetry={handleInstall}
                onBack={() => setStep(2)}
              />
            )}
            {step === 4 && installResult && (
              <CompleteStep
                result={installResult}
                onLaunchSpotify={handleLaunchSpotify}
                onFinish={handleFinish}
              />
            )}
          </AnimatePresence>
        </section>
      </main>

      <AnimatePresence>
        {drawerTab && (
          <ToolsDrawer
            tab={drawerTab}
            onChangeTab={setDrawerTab}
            onClose={() => setDrawerTab(null)}
            onStatusChanged={scanSpotify}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
