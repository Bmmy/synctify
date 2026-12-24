export interface SpotifyStatus {
  installed: boolean;
  installType: "desktop" | "microsoft-store" | "none";
  installPath: string | null;
  exePath: string | null;
  xpuiPath: string | null;
  version: string | null;
  isRunning: boolean;
  compatible: boolean;
  compatibilityNotes: string[];
  synctifyApplied: boolean;
  settingsAppInstalled: boolean;
  needsRepair: boolean;
  lastInstalledVersion: string | null;
  writable: boolean;
}

export interface SynctifyConfig {
  themePreset: string;
  spacingDensity: "compact" | "comfortable" | "spacious";
  enhancedCards: boolean;
  smootherTransitions: boolean;
  improvedTypography: boolean;
  refinedPlayerBar: boolean;
  customLoadingPolish: boolean;
  exportSpicetifyTheme: boolean;
  customizeShortcuts: boolean;
  closeSpotifyAutomatically: boolean;
  createBackup: boolean;
  lastInstalledAt: string | null;
  lastSpotifyVersion: string | null;
}

export interface InstallProgressEvent {
  stageId: string;
  label: string;
  status: "pending" | "active" | "done" | "error";
  progress: number;
  detail: string;
}

export interface InstallResult {
  success: boolean;
  spotifyVersion: string | null;
  backupId: string | null;
  cssBytes: number;
  spicetifyExported: boolean;
  installedAt: string;
  message: string;
  appliedFeatures: string[];
  failedFeatures: string[];
  shortcutsUpdated: number;
  configSaved: boolean;
  verificationPassed: boolean;
}

export interface SpotifyInstallProgress {
  phase: "downloading" | "verifying" | "installing" | "waiting" | "done" | "error";
  progress: number;
  downloadedBytes: number;
  totalBytes: number;
  message: string;
}

export interface SpotifyInstallOutcome {
  success: boolean;
  status: SpotifyStatus;
  installerSigner: string | null;
  message: string;
}

export interface BackupManifest {
  id: string;
  createdAt: string;
  spotifyVersion: string | null;
  sourceXpuiPath: string;
  backupXpuiPath: string;
  originalSha256: string;
  sizeBytes: number;
}

export interface LogEntry {
  timestamp: string;
  level: string;
  component: string;
  message: string;
}

export interface AudioEngineCapability {
  implemented: boolean;
  activeBackend: string;
  equalizerApoDetected: boolean;
  statusMessage: string;
  plannedFeatures: string[];
  architectureNotes: string[];
}

export interface EqBand {
  frequencyHz: number;
  label: string;
  gainDb: number;
}

export interface AudioProfile {
  name: string;
  description: string;
  bands: EqBand[];
  bassBoostDb: number;
  subBassDb: number;
  trebleEnhanceDb: number;
}

export const INSTALL_STAGES = [
  { id: "compat", label: "Checking system compatibility" },
  { id: "detect", label: "Detecting Spotify" },
  { id: "prepare", label: "Preparing customisation files" },
  { id: "apply", label: "Applying supported visual customisations" },
  { id: "assets", label: "Installing Synctify assets" },
  { id: "prefs", label: "Configuring preferences" },
  { id: "verify", label: "Verifying installation" },
] as const;

export const DEFAULT_CONFIG: SynctifyConfig = {
  themePreset: "midnight-purple",
  spacingDensity: "comfortable",
  enhancedCards: true,
  smootherTransitions: true,
  improvedTypography: true,
  refinedPlayerBar: true,
  customLoadingPolish: true,
  exportSpicetifyTheme: false,
  customizeShortcuts: true,
  closeSpotifyAutomatically: true,
  createBackup: true,
  lastInstalledAt: null,
  lastSpotifyVersion: null,
};
