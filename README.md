# SYNCTIFY — Windows Spotify Visual Customisation Installer

**Synctify** is a standalone Windows desktop application (`Synctify.exe`) built with **Tauri v2 + React + TypeScript + Rust** that provides a polished, one-time graphical setup wizard for applying safe, reversible visual customisations to Spotify Desktop.

---

## Key Features

- **Custom Loading Screen**: Animated logo entrance, `SYNCTIFY` typewriter effect, subtle purple glow, and real startup progress updates.
- **5-Step Setup Wizard**:
  1. **Welcome** — Clean overview of Synctify features and safety guarantees.
  2. **Spotify Detection** — Automatically detects desktop vs. Microsoft Store Spotify, installation path, exact version, running process status, write permissions, and offers the official Spotify download route if missing.
  3. **Configuration** — Choose between 4 visual presets (*Obsidian Green*, *Midnight Emerald*, *Crisp Minimal*, *Compact Studio*), spacing density, card/typography/transition/player bar toggles, optional Spicetify export, backup consent, and auto-close consent.
  4. **Installation** — Real-time 7-stage progress tracker driven by native Rust backend events.
  5. **Completion** — Installation summary with **Launch Spotify** and **Finish** buttons.
- **Installation Safety**:
  - Zero ad-blocking, subscription bypasses, DRM modifications, or binary patching (`Spotify.exe`, `Spotify.dll`, `chrome_elf.dll` are never touched).
  - Zero remote `iex` PowerShell script execution.
  - SHA-256 verified backups stored in `%LOCALAPPDATA%\Synctify\backups\`.
  - Atomic `xpui.spa` updates with post-write archive verification.
  - One-click **Backup Restore** and **Safe Uninstall** inside the **Recovery** drawer.
  - Structured error logging inside `%LOCALAPPDATA%\Synctify\logs\`.
- **Audio Engine Architecture Foundation (V2)**:
  - Scaffolded in `src-tauri/src/audio_arch.rs` with 10-band EQ profile schemas (`31 Hz`–`16 kHz`), bass/sub-bass/treble metadata, JSON preset storage, and Equalizer APO detection.
  - Intentionally does **not** ship fake sliders or simulated DSP in V1.0.

---

## Project Structure

```text
spoti/
├── Synctify.exe                # Finished standalone Windows release executable
├── public/synctify-icon.png    # Generated Synctify icon asset
├── src/
│   ├── App.tsx                 # Main wizard shell & Tauri event wiring
│   ├── types.ts                # Shared TypeScript interfaces
│   ├── index.css               # Bundled Inter & Space Grotesk fonts + styling
│   └── components/
│       ├── LoadingScreen.tsx   # Animated typewriter loading screen
│       ├── TitleBar.tsx        # Custom frameless window chrome
│       ├── WelcomeStep.tsx     # Step 1: Welcome
│       ├── DetectionStep.tsx   # Step 2: Spotify detection
│       ├── ConfigStep.tsx      # Step 3: Theme & safety configuration
│       ├── InstallStep.tsx     # Step 4: Live 7-stage installation
│       ├── CompleteStep.tsx    # Step 5: Summary & Launch Spotify
│       └── ToolsDrawer.tsx     # Recovery/Uninstall, Audio V2 & Logs
└── src-tauri/
    ├── Cargo.toml
    ├── tauri.conf.json
    ├── icons/                  # Generated 32, 128, 256 PNGs & multi-size icon.ico
    └── src/
        ├── main.rs             # Windows GUI subsystem entry point (no console)
        ├── lib.rs              # Tauri command registration
        ├── logger.rs           # Structured file & ring-buffer logger
        ├── config.rs           # Persistent JSON configuration
        ├── spotify.rs          # Spotify detection & graceful process control
        ├── backup.rs           # SHA-256 verified backup & rollback
        ├── customizer.rs       # Pure CSS visual customisation engine
        └── audio_arch.rs       # Future 10-band EQ / Windows audio foundation
```

---

## Building from Source

```powershell
npm.cmd install
npm.cmd run build
npm.cmd run tauri build -- --no-bundle
```
