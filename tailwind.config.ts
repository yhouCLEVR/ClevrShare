import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: ["class"],
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      /* ── CLEVR Brand Colors ─────────────────────────────── */
      colors: {
        // shadcn semantic tokens (CSS variable driven)
        border: "hsl(var(--border))",
        input: "hsl(var(--input))",
        ring: "hsl(var(--ring))",
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
        primary: {
          DEFAULT: "hsl(var(--primary))",
          foreground: "hsl(var(--primary-foreground))",
        },
        secondary: {
          DEFAULT: "hsl(var(--secondary))",
          foreground: "hsl(var(--secondary-foreground))",
        },
        destructive: {
          DEFAULT: "hsl(var(--destructive))",
          foreground: "hsl(var(--destructive-foreground))",
        },
        muted: {
          DEFAULT: "hsl(var(--muted))",
          foreground: "hsl(var(--muted-foreground))",
        },
        accent: {
          DEFAULT: "hsl(var(--accent))",
          foreground: "hsl(var(--accent-foreground))",
        },
        popover: {
          DEFAULT: "hsl(var(--popover))",
          foreground: "hsl(var(--popover-foreground))",
        },
        card: {
          DEFAULT: "hsl(var(--card))",
          foreground: "hsl(var(--card-foreground))",
        },

        // CLEVR brand palette
        clevr: {
          "dark-navy": "#203B4C",
          "deep-teal": "#163D50",
          "light-gray": "#EEEFEF",
          white: "#FFFFFF",
          "teal-blue": "#94B8BF",
          "medium-teal": "#7DAAB4",
          "cool-gray": "#B1BEC4",
          "warm-tan": "#B9AC8D",
          "coral-pink": "#EE8D8F",
          "slate-blue": "#5D7582",
        },

        // Engagement traffic-light ring colors
        engagement: {
          none: "#B1BEC4",
          clicked: "#9AABB5",
          partial: "#E8943A",
          full: "#2DA85F",
          champion: "#EAB308",
        },

        // Complexity level colors
        complexity: {
          beginner: "#2DA85F",
          intermediate: "#E8943A",
          expert: "#D94545",
        },

        // Template accent colors
        template: {
          tutorial: "#94B8BF",
          "quick-tip": "#B9AC8D",
          "deep-dive": "#163D50",
          "tool-review": "#EE8D8F",
          "external-link": "#5D7582",
        },

        // Reaction chip colors
        chip: {
          helpful: "#94B8BF",
          "must-read": "#EE8D8F",
          practical: "#7DAAB4",
          "mind-blown": "#B9AC8D",
          "too-basic": "#E8A87C",
          "too-advanced": "#C49BBB",
        },

        // Sidebar semantic tokens
        sidebar: {
          bg: "#203B4C",
          "bg-hover": "#163D50",
          text: "#FFFFFF",
          "text-muted": "#B1BEC4",
          active: "#94B8BF",
          border: "#2A4D5F",
        },
      },

      /* ── Typography ──────────────────────────────────────── */
      fontFamily: {
        sans: [
          "Calibri",
          "Segoe UI",
          "ui-sans-serif",
          "system-ui",
          "-apple-system",
          "sans-serif",
        ],
      },
      fontSize: {
        "heading-xl": ["2rem", { lineHeight: "2.5rem", fontWeight: "700" }],
        "heading-lg": ["1.5rem", { lineHeight: "2rem", fontWeight: "700" }],
        "heading-md": ["1.25rem", { lineHeight: "1.75rem", fontWeight: "600" }],
        "heading-sm": ["1.125rem", { lineHeight: "1.5rem", fontWeight: "600" }],
        body: ["1rem", { lineHeight: "1.5rem", fontWeight: "400" }],
        "body-sm": ["0.875rem", { lineHeight: "1.25rem", fontWeight: "400" }],
        tiny: ["0.75rem", { lineHeight: "1rem", fontWeight: "400" }],
      },

      /* ── Spacing ─────────────────────────────────────────── */
      width: {
        sidebar: "16rem",
        "sidebar-collapsed": "4.5rem",
      },
      spacing: {
        sidebar: "16rem",
        "sidebar-collapsed": "4.5rem",
      },

      /* ── Shadows ─────────────────────────────────────────── */
      boxShadow: {
        card: "0 1px 3px rgba(32,59,76,0.08), 0 1px 2px rgba(32,59,76,0.06)",
        "card-hover":
          "0 4px 12px rgba(32,59,76,0.12), 0 2px 4px rgba(32,59,76,0.08)",
        sidebar: "2px 0 8px rgba(32,59,76,0.15)",
        chip: "0 1px 2px rgba(32,59,76,0.1)",
        champion:
          "0 0 0 3px #EAB308, 0 0 12px rgba(234,179,8,0.35)",
      },

      /* ── Border Radius ───────────────────────────────────── */
      borderRadius: {
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
      },

      /* ── Animations ──────────────────────────────────────── */
      keyframes: {
        "ring-pulse": {
          "0%, 100%": { boxShadow: "0 0 0 0 currentColor" },
          "50%": { boxShadow: "0 0 0 4px currentColor" },
        },
        "chip-pop": {
          "0%": { transform: "scale(0.8)", opacity: "0" },
          "60%": { transform: "scale(1.1)" },
          "100%": { transform: "scale(1)", opacity: "1" },
        },
        "streak-fire": {
          "0%, 100%": { transform: "translateY(0) scale(1)" },
          "25%": { transform: "translateY(-2px) scale(1.05)" },
          "50%": { transform: "translateY(0) scale(1)" },
          "75%": { transform: "translateY(-1px) scale(1.02)" },
        },
        "badge-earn": {
          "0%": { transform: "scale(0) rotate(-12deg)", opacity: "0" },
          "50%": { transform: "scale(1.2) rotate(6deg)" },
          "100%": { transform: "scale(1) rotate(0)", opacity: "1" },
        },
        "fade-in": {
          "0%": { opacity: "0", transform: "translateY(4px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        "confetti-fall": {
          "0%": { transform: "translateY(0) rotate(0deg)", opacity: "1" },
          "100%": { transform: "translateY(200px) rotate(720deg)", opacity: "0" },
        },
        "scale-fade-out": {
          "0%": { transform: "scale(1)", opacity: "1" },
          "100%": { transform: "scale(0.95)", opacity: "0" },
        },
        "celebration-enter": {
          "0%": { transform: "scale(0.8)", opacity: "0" },
          "50%": { transform: "scale(1.05)" },
          "100%": { transform: "scale(1)", opacity: "1" },
        },
        "pulse-ring": {
          "0%": { transform: "scale(1)", opacity: "0.5" },
          "50%": { transform: "scale(1.05)", opacity: "0.3" },
          "100%": { transform: "scale(1)", opacity: "0.5" },
        },
      },
      animation: {
        "ring-pulse": "ring-pulse 2s ease-in-out infinite",
        "chip-pop": "chip-pop 0.3s ease-out",
        "streak-fire": "streak-fire 1s ease-in-out infinite",
        "badge-earn": "badge-earn 0.5s ease-out",
        "fade-in": "fade-in 0.2s ease-out",
        "confetti-fall": "confetti-fall 1.5s ease-out forwards",
        "scale-fade-out": "scale-fade-out 0.5s ease-in forwards",
        "celebration-enter": "celebration-enter 0.6s ease-out forwards",
        "pulse-ring": "pulse-ring 2s ease-in-out infinite",
      },
    },
  },
  plugins: [require("tailwindcss-animate"), require("@tailwindcss/typography")],
};
export default config;
