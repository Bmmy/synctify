import { getCurrentWindow } from "@tauri-apps/api/window";
import { Minus, Square, X, ShieldCheck, SlidersHorizontal, Terminal } from "lucide-react";

interface TitleBarProps {
  onOpenDrawer: (tab: "backups" | "audio" | "logs") => void;
}

export function TitleBar({ onOpenDrawer }: TitleBarProps) {
  const win = getCurrentWindow();

  return (
    <header
      data-tauri-drag-region
      className="relative z-30 flex h-11 shrink-0 items-center justify-between border-b border-white/[0.06] bg-syn-bg/85 px-4 backdrop-blur-md"
    >
      {/* Left brand */}
      <div className="flex items-center gap-2.5 pointer-events-none">
        <img
          src="/synctify-icon.png"
          alt="Synctify"
          className="h-5 w-5 rounded-md border border-white/10 object-cover"
          draggable={false}
        />
        <span className="font-display text-xs font-semibold tracking-[0.2em] text-white">
          SYNCTIFY
        </span>
        <span className="rounded-full border border-white/15 bg-white/[0.06] px-2 py-0.5 text-[10px] font-medium text-neutral-300">
          v1.0.0
        </span>
      </div>

      {/* Right actions + window controls */}
      <div className="flex items-center gap-1">
        <button
          onClick={() => onOpenDrawer("backups")}
          title="Backups & Recovery"
          className="flex h-7 items-center gap-1.5 rounded-md px-2 text-[11px] font-medium text-syn-muted transition hover:bg-white/[0.06] hover:text-white"
        >
          <ShieldCheck className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Recovery</span>
        </button>
        <button
          onClick={() => onOpenDrawer("audio")}
          title="Audio Engine Architecture (V2)"
          className="flex h-7 items-center gap-1.5 rounded-md px-2 text-[11px] font-medium text-syn-muted transition hover:bg-white/[0.06] hover:text-white"
        >
          <SlidersHorizontal className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Audio</span>
        </button>
        <button
          onClick={() => onOpenDrawer("logs")}
          title="Activity Logs"
          className="flex h-7 items-center gap-1.5 rounded-md px-2 text-[11px] font-medium text-syn-muted transition hover:bg-white/[0.06] hover:text-white"
        >
          <Terminal className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Logs</span>
        </button>

        <div className="mx-2 h-4 w-px bg-white/[0.08]" />

        <button
          onClick={() => win.minimize()}
          aria-label="Minimize"
          className="flex h-7 w-8 items-center justify-center rounded-md text-syn-muted transition hover:bg-white/[0.08] hover:text-white"
        >
          <Minus className="h-3.5 w-3.5" />
        </button>
        <button
          onClick={() => win.toggleMaximize()}
          aria-label="Maximize"
          className="flex h-7 w-8 items-center justify-center rounded-md text-syn-muted transition hover:bg-white/[0.08] hover:text-white"
        >
          <Square className="h-3 w-3" />
        </button>
        <button
          onClick={() => win.close()}
          aria-label="Close"
          className="flex h-7 w-8 items-center justify-center rounded-md text-syn-muted transition hover:bg-syn-danger/90 hover:text-white"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
    </header>
  );
}
