import { motion } from "framer-motion";
import { Palette, ShieldCheck, AudioLines, ArrowRight, Sparkles } from "lucide-react";

interface WelcomeStepProps {
  onNext: () => void;
}

const FEATURES = [
  {
    icon: Palette,
    title: "Refined Visual Themes",
    desc: "Cleaner hierarchy, smoother hover effects, and improved cards while preserving Spotify's black & green identity.",
  },
  {
    icon: ShieldCheck,
    title: "Verified Safe Backups",
    desc: "Creates SHA-256 verified backups before touching UI stylesheets, with one-click rollback and safe uninstall.",
  },
  {
    icon: AudioLines,
    title: "Audio Engine Ready",
    desc: "Built with a modular 10-band EQ profile architecture ready for genuine Windows audio integration in V2.",
  },
];

export function WelcomeStep({ onNext }: WelcomeStepProps) {
  return (
    <motion.div
      key="welcome"
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -16 }}
      transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
      className="flex h-full flex-col justify-between"
    >
      <div className="flex flex-col items-center text-center pt-1">
        <motion.div
          initial={{ scale: 0.85, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ delay: 0.08, duration: 0.45 }}
          className="relative mb-4"
        >
          <div className="absolute -inset-2 rounded-[26px] bg-white/15 blur-xl" />
          <img
            src="/synctify-icon.png"
            alt="Synctify Logo"
            className="relative h-16 w-16 rounded-[18px] border border-white/20 object-cover"
            draggable={false}
          />
        </motion.div>

        <div className="mb-2.5 inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.06] px-3 py-1 text-[11px] font-medium text-neutral-200">
          <Sparkles className="h-3 w-3" />
          One-time Spotify visual setup
        </div>

        <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-white">
          Welcome to Synctify
        </h1>
        <p className="mt-2 max-w-xl text-sm leading-relaxed text-syn-muted">
          Transform your Spotify experience with a cleaner interface, custom themes and enhanced audio.
        </p>
      </div>

      {/* Feature cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 my-4">
        {FEATURES.map((feat, idx) => {
          const Icon = feat.icon;
          return (
            <motion.div
              key={feat.title}
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.14 + idx * 0.06, duration: 0.35 }}
              className="rounded-2xl border border-white/[0.08] bg-syn-panel/90 p-3.5 text-left transition hover:border-white/25 hover:bg-syn-panelHover"
            >
              <div className="mb-2.5 inline-flex h-8 w-8 items-center justify-center rounded-xl bg-white/[0.08] text-white border border-white/15">
                <Icon className="h-4 w-4" />
              </div>
              <h3 className="text-sm font-semibold text-white">{feat.title}</h3>
              <p className="mt-1 text-xs leading-relaxed text-syn-muted">{feat.desc}</p>
            </motion.div>
          );
        })}
      </div>

      {/* Footer CTA */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 border-t border-white/[0.08] pt-3.5 shrink-0">
        <p className="text-xs text-syn-subtle">
          No background services &bull; No ad-blockers or auth patches &bull; Fully reversible
        </p>
        <button
          onClick={onNext}
          className="group inline-flex items-center gap-2 rounded-xl bg-white px-7 py-2.5 text-sm font-bold text-black transition hover:bg-neutral-200 active:scale-[0.98]"
        >
          Get Started
          <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
        </button>
      </div>
    </motion.div>
  );
}
