import { useEffect, useState } from "react";
import { motion } from "framer-motion";

interface LoadingScreenProps {
  statusText: string;
  progress: number;
}

const BRAND = "SYNCTIFY";

export function LoadingScreen({ statusText, progress }: LoadingScreenProps) {
  const [typed, setTyped] = useState("");

  useEffect(() => {
    let idx = 0;
    const timer = window.setInterval(() => {
      idx += 1;
      setTyped(BRAND.slice(0, idx));
      if (idx >= BRAND.length) {
        window.clearInterval(timer);
      }
    }, 105);
    return () => window.clearInterval(timer);
  }, []);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, scale: 1.03 }}
      transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
      className="fixed inset-0 z-50 flex flex-col items-center justify-center syn-bg-ambient overflow-hidden"
    >
      <div className="pointer-events-none absolute inset-0 syn-grid-overlay opacity-40" />

      {/* Center pulsing soft white aura */}
      <motion.div
        animate={{ scale: [1, 1.1, 1], opacity: [0.12, 0.22, 0.12] }}
        transition={{ duration: 3.4, repeat: Infinity, ease: "easeInOut" }}
        className="pointer-events-none absolute h-80 w-80 rounded-full bg-white/15 blur-[96px]"
      />

      <div className="relative z-10 flex flex-col items-center">
        {/* Animated Logo Entrance */}
        <motion.div
          initial={{ scale: 0.65, opacity: 0, y: 18 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
          className="relative mb-8"
        >
          <div className="absolute -inset-2 rounded-[28px] bg-white/30 blur-xl opacity-75" />
          <div className="relative h-24 w-24 overflow-hidden rounded-[24px] border border-white/20 bg-syn-panel shadow-glow-lg">
            <img
              src="/synctify-icon.png"
              alt="Synctify"
              className="h-full w-full object-cover"
              draggable={false}
            />
          </div>
        </motion.div>

        {/* Typewriter Title */}
        <div className="mb-3 flex h-12 items-center justify-center">
          <h1 className="font-display text-4xl font-bold tracking-[0.28em] text-white drop-shadow-[0_0_24px_rgba(255,255,255,0.28)] pl-[0.28em]">
            {typed}
          </h1>
          <span className="syn-cursor ml-1 inline-block h-8 w-[3px] rounded-full bg-syn-purple shadow-glow-sm" />
        </div>

        <motion.p
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.45, duration: 0.5 }}
          className="mb-10 text-xs font-medium uppercase tracking-[0.24em] text-syn-muted"
        >
          Spotify Visual Customisation Installer
        </motion.p>

        {/* Custom Sleek Progress Indicator */}
        <div className="w-72">
          <div className="relative h-1.5 w-full overflow-hidden rounded-full bg-white/[0.08]">
            <motion.div
              className="syn-shimmer relative h-full rounded-full bg-gradient-to-r from-neutral-400 via-white to-neutral-200"
              initial={{ width: "6%" }}
              animate={{ width: `${Math.min(100, Math.max(8, progress))}%` }}
              transition={{ duration: 0.35, ease: "easeOut" }}
            />
          </div>
          <div className="mt-3 flex items-center justify-between text-[11px]">
            <span className="text-syn-muted">{statusText}</span>
            <span className="font-mono text-syn-purple">{Math.round(progress)}%</span>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
