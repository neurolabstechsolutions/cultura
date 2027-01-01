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
        rail: "#0B0D12",
        "rail-surface": "#12151E",
        "rail-surface-2": "#1A1F2B",
        "rail-border": "#222736",
        canvas: "#F8FAFC",
        "surface-1": "#FFFFFF",
        "surface-2": "#F1F5F9",
        hairline: "#E2E8F0",
        "hairline-strong": "#CBD5E1",
        ink: "#0F172A",
        "ink-soft": "#334155",
        "ink-muted": "#64748B",
        "accent-blue": "#1D4ED8",
        "accent-blue-deep": "#1E40AF",
        "semantic-success": "#059669",
      },
      fontFamily: {
        display: [
          '"Plus Jakarta Sans"',
          '"Inter"',
          "-apple-system",
          "BlinkMacSystemFont",
          "sans-serif",
        ],
        sans: [
          '"Inter"',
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
        "saas-sm": "0 1px 2px rgba(15, 23, 42, 0.05)",
        "saas-md": "0 10px 25px rgba(15, 23, 42, 0.08)",
        "saas-lg": "0 20px 50px rgba(2, 6, 23, 0.16)",
      },
    },
  },
  plugins: [],
};
export default config;
