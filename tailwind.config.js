/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        syn: {
          bg: "#050506",
          bg2: "#0D0D10",
          panel: "#141418",
          panelHover: "#1B1B21",
          border: "#26262E",
          borderLight: "#363642",
          purple: "#FFFFFF",
          purpleDark: "#D4D4D8",
          purpleGlow: "rgba(255, 255, 255, 0.16)",
          text: "#FFFFFF",
          muted: "#A1A1AA",
          subtle: "#71717A",
          success: "#22C55E",
          warning: "#F59E0B",
          danger: "#EF4444",
        },
      },
      fontFamily: {
        sans: ["Inter", "Segoe UI", "system-ui", "sans-serif"],
        display: ["Space Grotesk", "Inter", "Segoe UI", "sans-serif"],
      },
      boxShadow: {
        glow: "0 0 28px rgba(255, 255, 255, 0.22)",
        "glow-sm": "0 0 14px rgba(255, 255, 255, 0.16)",
        "glow-lg": "0 0 60px rgba(255, 255, 255, 0.28)",
        panel: "0 12px 40px rgba(0, 0, 0, 0.65)",
      },
    },
  },
  plugins: [],
};
