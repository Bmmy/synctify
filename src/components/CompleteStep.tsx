import { motion } from "framer-motion";
import { CheckCircle2, Play, Check, ShieldCheck, Palette, FileCode2 } from "lucide-react";
import type { InstallResult } from "../types";

interface CompleteStepProps {
  result: InstallResult;
  onLaunchSpotify: () => void;
  onFinish: () => void;
}

export function CompleteStep({ result, onLaunchSpotify, onFinish }: CompleteStepProps) {
  return (
    <motion.div
      key="complete"
      initial={{ opacity: 0, scale: 0.97 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
      className="flex h-full flex-col justify-between"
    >
      <div className="flex flex-col items-center text-center pt-5">
        <motion.div
          initial={{ scale: 0.5, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: "spring", stiffness: 260, damping: 18 }}
          className="relative mb-6"
        >
          <div className="absolute -inset-3 rounded-full bg-syn-success/25 blur-xl" />
          <div className="relative flex h-20 w-20 items-center justify-center rounded-full border border-syn-success/40 bg-syn-success/15">
            <CheckCircle2 className="h-10 w-10 text-syn-success" />
          </div>
        </motion.div>

        <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-white">
          Synctify has been successfully installed.
        </h1>
        <p className="mt-2 max-w-lg text-sm text-syn-muted">
          Your visual customisations are active and verified. Launch Spotify below to enjoy your refreshed experience.
        </p>

        {/* Summary Cards */}
        <div className="mt-7 grid w-full max-w-2xl grid-cols-1 sm:grid-cols-3 gap-3 text-left">
          <div className="rounded-xl border border-white/[0.06] bg-syn-panel/85 p-3.5">
            <div className="flex items-center gap-2 text-[11px] font-medium uppercase tracking-wider text-syn-subtle">
              <Palette className="h-3.5 w-3.5 text-syn-purple" />
              Spotify Target
            </div>
            <p className="mt-1.5 font-mono text-sm font-semibold text-white">
              {result.spotifyVersion ? `v${result.spotifyVersion}` : "Desktop"}
            </p>
          </div>

          <div className="rounded-xl border border-white/[0.06] bg-syn-panel/85 p-3.5">
            <div className="flex items-center gap-2 text-[11px] font-medium uppercase tracking-wider text-syn-subtle">
              <ShieldCheck className="h-3.5 w-3.5 text-syn-purple" />
              Verified Backup
            </div>
            <p className="mt-1.5 font-mono text-xs font-semibold text-white truncate">
              {result.backupId ?? "Skipped"}
            </p>
          </div>

          <div className="rounded-xl border border-white/[0.06] bg-syn-panel/85 p-3.5">
            <div className="flex items-center gap-2 text-[11px] font-medium uppercase tracking-wider text-syn-subtle">
              <FileCode2 className="h-3.5 w-3.5 text-syn-purple" />
              Theme Payload
            </div>
            <p className="mt-1.5 font-mono text-sm font-semibold text-white">
              {(result.cssBytes / 1024).toFixed(1)} KB
              {result.spicetifyExported && (
                <span className="ml-1.5 text-[10px] font-sans text-syn-success">+ Spicetify</span>
              )}
            </p>
          </div>
        </div>
        {/* Verification Report */}
        <div className="mt-4 w-full max-w-2xl rounded-xl border border-white/[0.06] bg-syn-panel/75 p-4 text-left">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-syn-subtle">
              Verified Components Installed
            </span>
            <span className="text-[11px] font-medium text-syn-success">
              {result.configSaved ? "Config saved" : "Config warning"} &bull;{" "}
              {result.verificationPassed ? "Verified" : "Check required"}
            </span>
          </div>
          <div className="mt-2.5 flex flex-wrap gap-1.5">
            {result.appliedFeatures.map((feat) => (
              <span
                key={feat}
                className="inline-flex items-center gap-1 rounded-full border border-syn-success/25 bg-syn-success/10 px-2.5 py-0.5 text-[11px] font-medium text-emerald-200"
              >
                <Check className="h-3 w-3 text-syn-success" />
                {feat}
              </span>
            ))}
          </div>
          {result.failedFeatures.length > 0 && (
            <div className="mt-2.5 rounded-lg border border-syn-warning/30 bg-syn-warning/10 px-3 py-2 text-[11px] text-amber-200">
              {result.failedFeatures.join(" • ")}
            </div>
          )}
        </div>
      </div>

      {/* Footer Actions */}
      <div className="flex flex-col sm:flex-row items-center justify-center gap-3 border-t border-white/[0.06] pt-5">
        <button
          onClick={onLaunchSpotify}
          className="inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-xl bg-syn-success px-7 py-3 text-sm font-semibold text-black shadow-[0_0_24px_rgba(29,185,84,0.28)] transition hover:brightness-110 active:scale-[0.98]"
        >
          <Play className="h-4 w-4 fill-black" />
          Launch Spotify
        </button>
        <button
          onClick={onFinish}
          className="inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-xl border border-white/[0.12] bg-syn-panel px-7 py-3 text-sm font-semibold text-white transition hover:border-syn-purple/40 hover:bg-syn-panelHover"
        >
          <Check className="h-4 w-4" />
          Finish
        </button>
      </div>
    </motion.div>
  );
}
