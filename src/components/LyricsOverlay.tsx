import { useEffect, useRef, useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import { getCurrentWindow } from "@tauri-apps/api/window";
import { motion, AnimatePresence } from "framer-motion";
import { Lock, Unlock, X } from "lucide-react";

interface NowPlayingTrack {
  isPlaying: boolean;
  artist: string;
  title: string;
  album: string;
  positionMs: number;
  durationMs: number;
  rawWindowTitle: string;
}

interface LyricLine {
  timeMs: number | null;
  text: string;
}

interface LyricsResult {
  found: boolean;
  synced: boolean;
  source: string;
  artist: string;
  title: string;
  lines: LyricLine[];
}

export function LyricsOverlay() {
  const [track, setTrack] = useState<NowPlayingTrack>({
    isPlaying: false,
    artist: "",
    title: "",
    album: "",
    positionMs: 0,
    durationMs: 0,
    rawWindowTitle: "",
  });
  const [lyrics, setLyrics] = useState<LyricsResult | null>(null);
  const [lineIndex, setLineIndex] = useState(0);
  const [locked, setLocked] = useState(false);

  const trackKeyRef = useRef("");
  const reqIdRef = useRef(0);
  const lastSyncRef = useRef({ posMs: 0, perfMs: performance.now(), playing: false });
  const lyricsRef = useRef<LyricsResult | null>(null);
  lyricsRef.current = lyrics;

  const findLineIndex = (posMs: number, lyr: LyricsResult | null): number => {
    if (!lyr?.found || !lyr.synced || lyr.lines.length === 0) return 0;
    let idx = 0;
    for (let i = 0; i < lyr.lines.length; i++) {
      const t = lyr.lines[i].timeMs ?? 0;
      if (posMs >= t) idx = i;
      else break;
    }
    return idx;
  };

  // Enforce complete transparency on html, body, and #root immediately
  useEffect(() => {
    document.documentElement.classList.add("lyrics-mode");
    document.documentElement.style.background = "transparent";
    document.body.style.background = "transparent";
    const root = document.getElementById("root");
    if (root) root.style.background = "transparent";

    // Restore last saved position if available
    invoke<{ x: number; y: number } | null>("cmd_load_lyrics_pos")
      .then((pos) => {
        if (pos) {
          getCurrentWindow().setPosition({ type: "Physical", x: pos.x, y: pos.y } as never).catch(() => {});
        }
      })
      .catch(() => {});
  }, []);

  // Poll real-time GSMTC playback state every 180ms (zero drift, instant seek/pause/skip!)
  useEffect(() => {
    let active = true;
    const poll = async () => {
      try {
        const np = await invoke<NowPlayingTrack>("cmd_get_now_playing");
        if (!active) return;

        lastSyncRef.current = {
          posMs: np.positionMs,
          perfMs: performance.now(),
          playing: np.isPlaying,
        };
        setTrack(np);

        const key = np.title ? `${np.artist}||${np.title}||${np.album}` : "";
        if (key && key !== trackKeyRef.current) {
          trackKeyRef.current = key;
          const myReq = ++reqIdRef.current;
          // Clear stale lyrics immediately so old song lines never flash on track skip!
          setLyrics(null);
          setLineIndex(0);
          const res = await invoke<LyricsResult>("cmd_fetch_lyrics", {
            artist: np.artist,
            title: np.title,
            album: np.album,
            durationMs: np.durationMs,
          });
          if (active && reqIdRef.current === myReq && trackKeyRef.current === key) {
            setLyrics(res);
            setLineIndex(findLineIndex(lastSyncRef.current.posMs, res));
          }
        } else if (!key && trackKeyRef.current) {
          trackKeyRef.current = "";
          reqIdRef.current += 1;
          setLyrics(null);
          setLineIndex(0);
        } else if (lyricsRef.current?.synced) {
          setLineIndex(findLineIndex(np.positionMs, lyricsRef.current));
        }
      } catch {
        // Ignore transient IPC errors
      }
    };

    poll();
    const timer = window.setInterval(poll, 180);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, []);

  // Smooth sub-100ms interpolation between GSMTC samples (re-anchored on every 180ms sample)
  useEffect(() => {
    if (!track.isPlaying || !lyrics?.found || !lyrics.synced) return;
    const tick = window.setInterval(() => {
      const s = lastSyncRef.current;
      if (!s.playing) return;
      const estimatedPos = s.posMs + (performance.now() - s.perfMs);
      setLineIndex(findLineIndex(estimatedPos, lyricsRef.current));
    }, 60);
    return () => window.clearInterval(tick);
  }, [track.isPlaying, lyrics]);

  const handleMouseDown = async (e: React.MouseEvent) => {
    if (locked || e.button !== 0) return;
    const target = e.target as HTMLElement;
    if (target.closest("button")) return;
    try {
      const win = getCurrentWindow();
      await win.startDragging();
      const pos = await win.outerPosition();
      invoke("cmd_save_lyrics_pos", { x: pos.x, y: pos.y }).catch(() => {});
    } catch {
      // Ignore drag abort
    }
  };

  const prevLine = lyrics?.lines[lineIndex - 1]?.text ?? "";
  const currLine = lyrics?.found
    ? lyrics.lines[lineIndex]?.text ?? ""
    : track.title
    ? `${track.artist ? track.artist + " — " : ""}${track.title}`
    : "Waiting for Spotify playback...";
  const nextLine = lyrics?.lines[lineIndex + 1]?.text ?? "";

  const shadowStyle = {
    textShadow:
      "0 2px 6px rgba(0,0,0,0.95), 0 0 18px rgba(0,0,0,0.85), 0 0 3px rgba(0,0,0,1)",
  };

  return (
    <div
      onMouseDown={handleMouseDown}
      className={`group flex h-screen w-screen flex-col items-center justify-center bg-transparent px-6 select-none overflow-hidden ${
        locked ? "cursor-default" : "cursor-move"
      }`}
    >
      {/* Minimal hover-only controls (never a persistent background!) */}
      <div
        className={`mb-1.5 flex items-center gap-2 rounded-full bg-black/50 px-3 py-0.5 backdrop-blur-sm transition-opacity duration-150 ${
          track.isPlaying ? "opacity-0 group-hover:opacity-100" : "opacity-80"
        }`}
      >
        <span className="max-w-[260px] truncate text-[10px] font-medium text-white/90 pointer-events-none">
          {track.title ? `${track.artist} — ${track.title}` : "Synctify Lyrics"}
          {lyrics?.found && (
            <span className="ml-1.5 text-emerald-400">
              {lyrics.synced ? "• Synced" : "• Unsynced"}
            </span>
          )}
        </span>
        <button
          type="button"
          onClick={() => setLocked((v) => !v)}
          className="text-white/75 hover:text-white cursor-pointer"
          title={locked ? "Unlock position" : "Lock position"}
        >
          {locked ? <Lock className="h-3 w-3 text-emerald-400" /> : <Unlock className="h-3 w-3" />}
        </button>
        <button
          type="button"
          onClick={() => getCurrentWindow().hide()}
          className="text-white/75 hover:text-red-400 cursor-pointer"
          title="Hide overlay"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Pure floating lyrics — zero background rectangle */}
      <div className="pointer-events-none flex w-full flex-col items-center text-center">
        <AnimatePresence mode="popLayout">
          {prevLine && (
            <motion.p
              key={`p-${lineIndex}`}
              initial={{ opacity: 0.75, y: 10 }}
              animate={{ opacity: 0.48, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.16, ease: "easeOut" }}
              style={shadowStyle}
              className="max-w-full truncate text-base font-semibold text-white"
            >
              {prevLine}
            </motion.p>
          )}
        </AnimatePresence>

        <AnimatePresence mode="wait">
          <motion.p
            key={`c-${lineIndex}-${currLine}`}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.16, ease: "easeOut" }}
            style={shadowStyle}
            className="my-1 text-2xl sm:text-3xl font-extrabold tracking-tight text-white leading-snug"
          >
            {currLine}
          </motion.p>
        </AnimatePresence>

        <AnimatePresence mode="popLayout">
          {nextLine && (
            <motion.p
              key={`n-${lineIndex}`}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 0.55, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.16, ease: "easeOut" }}
              style={shadowStyle}
              className="max-w-full truncate text-base font-semibold text-white"
            >
              {nextLine}
            </motion.p>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
