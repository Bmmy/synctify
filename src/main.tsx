import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import { LyricsOverlay } from "./components/LyricsOverlay";
import "./index.css";

const isLyricsWindow = new URLSearchParams(window.location.search).get("window") === "lyrics";

if (isLyricsWindow) {
  document.documentElement.classList.add("lyrics-mode");
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>{isLyricsWindow ? <LyricsOverlay /> : <App />}</StrictMode>
);
