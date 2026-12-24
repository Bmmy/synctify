import { motion } from "framer-motion";
import { ArrowLeft, ArrowRight, Check, ShieldAlert } from "lucide-react";
import { SYNCTIFY_THEMES } from "../themes";
import type { SynctifyConfig } from "../types";

interface ConfigStepProps {
  config: SynctifyConfig;
  onChange: (next: SynctifyConfig) => void;
  onBack: () => void;
  onInstall: () => void;
}

const TOGGLES: Array<{
  key: keyof Pick<
    SynctifyConfig,
    | "enhancedCards"
    | "smootherTransitions"
    | "improvedTypography"
    | "refinedPlayerBar"
    | "customLoadingPolish"
    | "exportSpicetifyTheme"
    | "customizeShortcuts"
  >;
  label: string;
  desc: string;
}> = [
  {
    key: "enhancedCards",
    label: "Enhanced Cards & Hover Effects",
    desc: "Refined borders, subtle elevation, and smooth hover lift on albums and playlists.",
  },
  {
    key: "improvedTypography",
    label: "Improved Typography & Hierarchy",
    desc: "Sharper antialiasing, tighter heading tracking, and balanced line heights.",
  },
  {
    key: "smootherTransitions",
    label: "Smoother Transitions",
    desc: "Fluid micro-animations across track rows, buttons, and navigation elements.",
  },
  {
    key: "refinedPlayerBar",
    label: "Refined Player Bar",
    desc: "Subtle frosted gradient footer, rounded cover art shadow, and play button polish.",
  },
  {
    key: "customLoadingPolish",
    label: "Home Surface Polish",
    desc: "Smoother background gradient transitions across home and library headers.",
  },
  {
    key: "customizeShortcuts",
    label: "Customise Spotify Shortcut Icon",
    desc: "Applies the Synctify icon to your Desktop & Start Menu Spotify shortcut (backed up for rollback).",
  },
  {
    key: "exportSpicetifyTheme",
    label: "Export Spicetify Theme Copy",
    desc: "Also writes color.ini and user.css to %APPDATA%\\spicetify\\Themes\\Synctify.",
  },
];

function Switch({ checked, onToggle }: { checked: boolean; onToggle: () => void }) {
  return (
    <button
      type="button"
      onClick={onToggle}
      className={`relative h-5 w-9 shrink-0 rounded-full transition-colors ${
        checked ? "bg-white" : "bg-white/[0.16]"
      }`}
    >
      <span
        className={`absolute top-0.5 left-0.5 h-4 w-4 rounded-full shadow transition-transform ${
          checked ? "translate-x-4 bg-black" : "translate-x-0 bg-white"
        }`}
      />
    </button>
  );
}

export function ConfigStep({ config, onChange, onBack, onInstall }: ConfigStepProps) {
  const update = <K extends keyof SynctifyConfig>(key: K, val: SynctifyConfig[K]) => {
    onChange({ ...config, [key]: val });
  };

  return (
    <motion.div
      key="config"
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -16 }}
      transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
      className="flex h-full flex-col justify-between min-h-0"
    >
      <div className="syn-scroll flex-1 overflow-y-auto pr-1.5 min-h-0">
        <div>
          <h2 className="font-display text-2xl font-bold tracking-tight text-white">
            Customise Appearance
          </h2>
          <p className="mt-1 text-sm text-syn-muted">
            Choose your preferred Spotify visual preset and layout polish. Spotify's black &amp; green identity is preserved inside the app.
          </p>
        </div>

        {/* 16-Theme Gallery with Mini Spotify Previews */}
        <div className="mt-5">
          <div className="mb-2.5 flex items-center justify-between">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-syn-subtle">
              Default Spotify Theme ({SYNCTIFY_THEMES.length} included inside Spotify)
            </h3>
            <span className="text-[11px] text-syn-purple">
              Switch anytime in SYNCTIFY SETTINGS
            </span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {SYNCTIFY_THEMES.map((theme) => {
              const active = config.themePreset === theme.id;
              return (
                <button
                  key={theme.id}
                  type="button"
                  onClick={() => update("themePreset", theme.id)}
                  className={`rounded-xl border p-2.5 text-left transition ${
                    active
                      ? "border-syn-purple bg-syn-purple/[0.14] shadow-glow-sm"
                      : "border-white/[0.06] bg-syn-panel/80 hover:border-white/[0.16]"
                  }`}
                >
                  {/* Mini Spotify UI preview */}
                  <div
                    className="mb-2 flex h-10 overflow-hidden rounded-md border border-white/10"
                    style={{ backgroundColor: theme.bg }}
                  >
                    <div className="w-1/4 h-full" style={{ backgroundColor: theme.sidebar }} />
                    <div className="flex flex-1 flex-col justify-between p-1">
                      <div className="flex gap-1">
                        <span className="h-2.5 w-4 rounded-sm" style={{ backgroundColor: theme.card }} />
                        <span className="h-2.5 w-4 rounded-sm" style={{ backgroundColor: theme.card }} />
                      </div>
                      <div className="h-1.5 w-full rounded-full" style={{ backgroundColor: theme.player }}>
                        <div className="h-full w-2/3 rounded-full" style={{ backgroundColor: theme.accent }} />
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center justify-between gap-1">
                    <span className="truncate text-[11px] font-semibold text-white">{theme.name}</span>
                    {active && (
                      <span className="inline-flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-full bg-white text-black">
                        <Check className="h-2.5 w-2.5" />
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Spacing density */}
        <div className="mt-5">
          <h3 className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-syn-subtle">
            Spacing Density
          </h3>
          <div className="grid grid-cols-3 gap-2">
            {(["compact", "comfortable", "spacious"] as const).map((density) => {
              const active = config.spacingDensity === density;
              return (
                <button
                  key={density}
                  type="button"
                  onClick={() => update("spacingDensity", density)}
                  className={`rounded-xl border py-2 text-xs font-semibold capitalize transition ${
                    active
                      ? "border-syn-purple/70 bg-syn-purple/[0.14] text-white"
                      : "border-white/[0.06] bg-syn-panel/80 text-syn-muted hover:text-white"
                  }`}
                >
                  {density}
                </button>
              );
            })}
          </div>
        </div>

        {/* Visual Enhancements */}
        <div className="mt-5">
          <h3 className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-syn-subtle">
            Visual Enhancements
          </h3>
          <div className="divide-y divide-white/[0.05] rounded-2xl border border-white/[0.06] bg-syn-panel/80">
            {TOGGLES.map((item) => (
              <div key={item.key} className="flex items-center justify-between gap-4 px-4 py-3">
                <div>
                  <p className="text-xs font-semibold text-white">{item.label}</p>
                  <p className="mt-0.5 text-[11px] text-syn-muted">{item.desc}</p>
                </div>
                <Switch
                  checked={config[item.key]}
                  onToggle={() => update(item.key, !config[item.key])}
                />
              </div>
            ))}
          </div>
        </div>

        {/* Safety & Consent */}
        <div className="mt-5 mb-2 rounded-2xl border border-syn-purple/25 bg-syn-purple/[0.06] p-4">
          <div className="mb-3 flex items-center gap-2 text-xs font-semibold text-white">
            <ShieldAlert className="h-4 w-4 text-white" />
            Installation Safety &amp; Consent
          </div>
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-xs font-semibold text-white">Create verified backup first (recommended)</p>
                <p className="text-[11px] text-syn-muted">
                  Saves a SHA-256 verified copy of xpui.spa inside %LOCALAPPDATA%\Synctify\backups.
                </p>
              </div>
              <Switch
                checked={config.createBackup}
                onToggle={() => update("createBackup", !config.createBackup)}
              />
            </div>
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-xs font-semibold text-white">Close Spotify automatically during install</p>
                <p className="text-[11px] text-syn-muted">
                  Gracefully exits Spotify only if running so stylesheet updates can be applied safely.
                </p>
              </div>
              <Switch
                checked={config.closeSpotifyAutomatically}
                onToggle={() => update("closeSpotifyAutomatically", !config.closeSpotifyAutomatically)}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Footer */}
      <div className="flex items-center justify-between border-t border-white/[0.06] pt-4 mt-3 shrink-0">
        <button
          onClick={onBack}
          className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-medium text-syn-muted transition hover:bg-white/[0.05] hover:text-white"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back
        </button>
        <button
          onClick={onInstall}
          className="inline-flex items-center gap-2 rounded-xl bg-white px-7 py-2.5 text-sm font-bold text-black transition hover:bg-neutral-200 active:scale-[0.98]"
        >
          Install Synctify
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>
    </motion.div>
  );
}
