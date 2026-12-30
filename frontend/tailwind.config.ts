import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        canvas: "#090909",
        "surface-1": "#141414",
        "surface-2": "#1C1C1C",
        hairline: "#262626",
        "hairline-soft": "#1A1A1A",
        ink: "#FFFFFF",
        "ink-muted": "#999999",
        "accent-blue": "#0099FF",
        "gradient-violet": "#6A4CF5",
        "gradient-magenta": "#D44DF0",
        "gradient-orange": "#FF7A3D",
        "gradient-coral": "#FF5577",
        "semantic-success": "#22C55E",
      },
      fontFamily: {
        display: [
          '"Syne"',
          '"Inter"',
          '"Manrope"',
          "-apple-system",
          "BlinkMacSystemFont",
          "sans-serif",
        ],
        sans: [
          '"Inter"',
          '"Manrope"',
          "-apple-system",
          "BlinkMacSystemFont",
          '"Segoe UI"',
          "sans-serif",
        ],
        mono: [
          '"JetBrains Mono"',
          "ui-monospace",
          "SFMono-Regular",
          "Menlo",
          "monospace",
        ],
      },
      boxShadow: {
        "framer-surface":
          "inset 0 0.5px 0 rgba(255, 255, 255, 0.12), 0 10px 30px rgba(0, 0, 0, 0.35)",
        "framer-spotlight":
          "inset 0 0.5px 0 rgba(255, 255, 255, 0.22), 0 14px 36px rgba(0, 0, 0, 0.45)",
      },
    },
  },
  plugins: [],
};
export default config;
