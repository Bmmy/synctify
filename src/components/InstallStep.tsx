import { motion } from "framer-motion";
import { CheckCircle2, Loader2, Circle, XCircle, RotateCcw, ArrowLeft } from "lucide-react";
import { INSTALL_STAGES, type InstallProgressEvent } from "../types";

interface InstallStepProps {
  stages: Record<string, InstallProgressEvent>;
  overallProgress: number;
  error: string | null;
  onRetry: () => void;
  onBack: () => void;
}

export function InstallStep({ stages, overallProgress, error, onRetry, onBack }: InstallStepProps) {
  return (
    <motion.div
      key="install"
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -16 }}
      transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
      className="flex h-full flex-col justify-between"
    >
      <div>
        <div className="flex items-end justify-between">
          <div>
            <h2 className="font-display text-2xl font-bold tracking-tight text-white">
              {error ? "Installation Interrupted" : "Installing Synctify"}
            </h2>
            <p className="mt-1 text-sm text-syn-muted">
              {error
                ? "No Spotify binaries were modified. You can retry safely."
                : "Applying your visual configuration step by step."}
            </p>
          </div>
          <span className="font-display text-2xl font-bold text-syn-purple">
            {Math.round(overallProgress)}%
          </span>
        </div>

        {/* Main Progress Bar */}
        <div className="mt-5 h-2 w-full overflow-hidden rounded-full bg-white/[0.08]">
          <motion.div
            className={`relative h-full rounded-full ${
              error
                ? "bg-syn-danger"
                : "syn-shimmer bg-gradient-to-r from-syn-purpleDark via-syn-purple to-[#B47EFF] shadow-glow-sm"
            }`}
            animate={{ width: `${Math.max(4, overallProgress)}%` }}
            transition={{ duration: 0.35, ease: "easeOut" }}
          />
        </div>

        {/* Individual Stages */}
        <div className="mt-5 space-y-2">
          {INSTALL_STAGES.map((stage) => {
            const evt = stages[stage.id];
            const st = evt?.status ?? "pending";
            return (
              <div
                key={stage.id}
                className={`flex items-center justify-between gap-3 rounded-xl border px-4 py-2.5 transition ${
                  st === "active"
                    ? "border-syn-purple/50 bg-syn-purple/[0.10]"
                    : st === "done"
                    ? "border-syn-success/20 bg-syn-panel/60"
                    : st === "error"
                    ? "border-syn-danger/40 bg-syn-danger/[0.08]"
                    : "border-white/[0.05] bg-syn-panel/40 opacity-65"
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  {st === "done" ? (
                    <CheckCircle2 className="h-4.5 w-4.5 shrink-0 text-syn-success" />
                  ) : st === "active" ? (
                    <Loader2 className="h-4.5 w-4.5 shrink-0 animate-spin text-syn-purple" />
                  ) : st === "error" ? (
                    <XCircle className="h-4.5 w-4.5 shrink-0 text-syn-danger" />
                  ) : (
                    <Circle className="h-4.5 w-4.5 shrink-0 text-syn-subtle" />
                  )}
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-white">{stage.label}</p>
                    {evt?.detail && (
                      <p className="truncate text-[11px] text-syn-muted">{evt.detail}</p>
                    )}
                  </div>
                </div>
                <span className="shrink-0 text-[10px] font-semibold uppercase tracking-wider text-syn-subtle">
                  {st === "done" ? "Done" : st === "active" ? "Working" : st === "error" ? "Failed" : "Queued"}
                </span>
              </div>
            );
          })}
        </div>

        {error && (
          <div className="mt-4 rounded-xl border border-syn-danger/35 bg-syn-danger/[0.09] px-4 py-3 text-xs text-red-200">
            {error}
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="flex items-center justify-between border-t border-white/[0.06] pt-4">
        <button
          onClick={onBack}
          disabled={!error}
          className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-medium text-syn-muted transition hover:bg-white/[0.05] hover:text-white disabled:opacity-35"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Config
        </button>
        {error && (
          <button
            onClick={onRetry}
            className="inline-flex items-center gap-2 rounded-xl bg-white px-6 py-2.5 text-sm font-bold text-black transition hover:bg-neutral-200"
          >
            <RotateCcw className="h-4 w-4" />
            Retry Installation
          </button>
        )}
      </div>
    </motion.div>
  );
}
