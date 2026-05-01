import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        // ELVQ ink scale — neutral palette mapped to ELVQ tokens
        // 950 = bg-base, 900 = bg-elevated, 800/700 = borders, 500/400/300 = text scale, 50 = fg
        ink: {
          950: "#0A0A0B", // bg-base
          900: "#111114", // bg-elevated
          800: "#1F1F23", // border (default)
          700: "#2A2A30", // border-strong
          600: "#3A3A42", // intermediate (rarely used)
          500: "#5C5C65", // fg-subtle
          400: "#8A8A93", // fg-muted
          300: "#B8B8C0", // fg-secondary
          200: "#B8B8C0", // fg-secondary (alias)
          100: "#F5F5F7", // fg
          50: "#F5F5F7", // fg
        },
        // ELVQ accent — amber gold (Builder tier / brand)
        accent: {
          DEFAULT: "#E8A33D",
          soft: "#F4B557", // hover
          deep: "#C8881F",
          ink: "#0A0A0B",
        },
        // Pro tier — cool teal distinct from ELEVIQ gold on pricing & highlights
        pro: {
          DEFAULT: "#3DB8BF",
          soft: "#5EC9CF",
          deep: "#2A959B",
          ink: "#0A0A0B",
        },
        // Direct ELVQ semantic tokens
        bg: {
          base: "#0A0A0B",
          elevated: "#111114",
          inset: "#070708",
        },
        fg: {
          DEFAULT: "#F5F5F7",
          secondary: "#B8B8C0",
          muted: "#8A8A93",
          subtle: "#5C5C65",
        },
        line: {
          DEFAULT: "#1F1F23",
          strong: "#2A2A30",
        },
        // ELVQ semantic state tokens — derived from base palette (no bright colors)
        state: {
          success: "#2D6A4F",
          "success-fg": "#7FB89C",
          error: "#C0392B",
          "error-fg": "#E8A097",
          warning: "#E8A33D",
          "warning-fg": "#F4B557",
          info: "#2A2A30",
          "info-fg": "#B8B8C0",
        },
      },
      fontFamily: {
        sans: [
          "var(--font-geist-sans)",
          "Inter",
          "ui-sans-serif",
          "system-ui",
          "sans-serif",
        ],
        display: [
          "var(--font-geist-sans)",
          "Inter",
          "ui-sans-serif",
          "system-ui",
          "sans-serif",
        ],
        mono: [
          "var(--font-geist-mono)",
          "ui-monospace",
          "SFMono-Regular",
          "Menlo",
          "monospace",
        ],
      },
      fontSize: {
        // ELVQ 1.25 modular scale
        xs: ["12px", { lineHeight: "1.5" }],
        sm: ["14px", { lineHeight: "1.55" }],
        base: ["16px", { lineHeight: "1.65" }],
        lg: ["20px", { lineHeight: "1.55" }],
        xl: ["25px", { lineHeight: "1.4" }],
        "2xl": ["31px", { lineHeight: "1.3" }],
        "3xl": ["39px", { lineHeight: "1.2" }],
      },
      letterSpacing: {
        tightest: "-0.035em",
        tighter: "-0.025em",
        tight: "-0.015em",
        normal: "0",
        wide: "0.05em",
        wider: "0.15em",
        widest: "0.2em",
      },
      borderRadius: {
        sm: "6px",
        DEFAULT: "10px",
        md: "10px",
        lg: "16px",
        xl: "24px",
        "2xl": "24px",
      },
      boxShadow: {
        // ELVQ — minimal elevation; depth comes from border + bg contrast
        glow: "0 0 0 1px rgba(232,163,61,0.18), 0 12px 40px -12px rgba(232,163,61,0.35)",
        "glow-sm": "0 0 0 1px rgba(232,163,61,0.15), 0 6px 20px -6px rgba(232,163,61,0.25)",
        elevated: "0 2px 20px rgba(0,0,0,0.4)",
      },
      transitionTimingFunction: {
        elvq: "cubic-bezier(0.22, 1, 0.36, 1)",
      },
      transitionDuration: {
        DEFAULT: "200ms",
      },
      animation: {
        "fade-in": "fadeIn 0.4s cubic-bezier(0.22, 1, 0.36, 1)",
      },
      keyframes: {
        fadeIn: {
          "0%": { opacity: "0", transform: "translateY(4px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
      },
    },
  },
  plugins: [],
};

export default config;
