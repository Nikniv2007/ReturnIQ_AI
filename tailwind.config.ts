import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
    "./lib/**/*.{ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // Command-center surface palette
        surface: {
          base: "#0a0e1a", // deep navy-charcoal
          raised: "#111726",
          card: "#151c2e",
          hover: "#1b2438",
          border: "#232d44",
        },
        ink: {
          primary: "#e8edf7",
          secondary: "#a3b0c9",
          muted: "#6b7a96",
          faint: "#48546e",
        },
        // Accent system
        electric: "#3b82f6",
        emerald: "#10b981",
        amber: "#f59e0b",
        danger: "#ef4444",
        violet: "#8b5cf6",
        // Risk scale
        risk: {
          low: "#10b981",
          medium: "#f59e0b",
          high: "#f97316",
          critical: "#ef4444",
        },
      },
      fontFamily: {
        sans: ["var(--font-inter)", "system-ui", "sans-serif"],
        mono: ["ui-monospace", "SFMono-Regular", "monospace"],
      },
      boxShadow: {
        card: "0 1px 3px rgba(0,0,0,0.4), 0 1px 2px rgba(0,0,0,0.6)",
        glow: "0 0 0 1px rgba(59,130,246,0.15), 0 8px 30px rgba(59,130,246,0.08)",
      },
      backgroundImage: {
        "grid-faint":
          "linear-gradient(to right, rgba(255,255,255,0.02) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.02) 1px, transparent 1px)",
      },
    },
  },
  plugins: [],
};

export default config;
