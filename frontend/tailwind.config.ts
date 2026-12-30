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
        canvas: "#000000",
        "surface-1": "#141414",
        "surface-2": "#1F1F1F",
        hairline: "rgba(255, 255, 255, 0.12)",
        "hairline-soft": "rgba(255, 255, 255, 0.08)",
        ink: "#FFFFFF",
        "ink-muted": "#999999",
        "accent-blue": "#0099FF",
        "accent-blue-deep": "#0066FF",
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
        "framer-surface": "inset 0 0.5px 0 rgba(255, 255, 255, 0.12)",
        "framer-spotlight": "inset 0 0.5px 0 rgba(255, 255, 255, 0.22)",
      },
    },
  },
  plugins: [],
};
export default config;
