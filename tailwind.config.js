/** @type {import('tailwindcss').Config} */

// ─────────────────────────────────────────────────────────────────────────────
// tailwind.config.js
// Purpose: Extend Tailwind's defaults with MarketHub's custom design tokens.
// Every color, font, shadow, and border-radius defined here matches the spec
// exactly, so we have a single source of truth for the design system.
// ─────────────────────────────────────────────────────────────────────────────

export default {
  // "content" tells Tailwind which files to scan for class names.
  // It removes unused CSS in production → smaller bundle.
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}", // scan all JS/JSX files inside src/
  ],

  theme: {
    extend: {
      // ── COLORS ────────────────────────────────────────────────────────────
      // We add our custom palette under descriptive names so we can write
      // classes like `bg-primary`, `text-error`, `border-border` etc.
      colors: {
        // Brand / Primary — Indigo
        primary: {
          DEFAULT: "#4F46E5", // indigo-600  → used for buttons, links, accents
          dark:    "#4338CA", // indigo-700  → hover states
          light:   "#EEF2FF", // indigo-50   → subtle backgrounds, selected states
        },

        // Secondary — Amber (used for highlights, badges, sale labels)
        secondary: "#F59E0B", // amber-500

        // Semantic colors — used for status indicators
        success: "#10B981", // green-500  → delivered, approved
        error:   "#EF4444", // red-500    → errors, cancelled, rejected
        warning: "#F97316", // orange-500 → warnings, shipped status

        // Text colors — readable hierarchy
        "text-primary":   "#111827", // gray-900 → headings, body text
        "text-secondary": "#6B7280", // gray-500 → subtext, captions

        // UI structural colors
        border:     "#E5E7EB", // gray-200 → dividers, input borders
        background: "#F9FAFB", // gray-50  → page background
      },

      // ── FONT FAMILY ───────────────────────────────────────────────────────
      // Inter is loaded via Google Fonts in index.html.
      // Setting it here makes `font-sans` use Inter automatically.
      fontFamily: {
        sans: ["Inter", "ui-sans-serif", "system-ui", "sans-serif"],
      },

      // ── FONT SIZE ─────────────────────────────────────────────────────────
      // These match the spec exactly. Tailwind already has most of these,
      // but we define them explicitly so the spec and config stay in sync.
      fontSize: {
        xs:   ["12px", { lineHeight: "16px" }],
        sm:   ["14px", { lineHeight: "20px" }],
        base: ["16px", { lineHeight: "24px" }],
        lg:   ["18px", { lineHeight: "28px" }],
        xl:   ["20px", { lineHeight: "28px" }],
        "2xl": ["24px", { lineHeight: "32px" }],
        "3xl": ["30px", { lineHeight: "36px" }],
        "4xl": ["36px", { lineHeight: "40px" }],
      },

      // ── BORDER RADIUS ─────────────────────────────────────────────────────
      borderRadius: {
        sm:   "4px",
        md:   "8px",
        lg:   "12px",
        xl:   "16px",
        full: "9999px",
      },

      // ── BOX SHADOWS ───────────────────────────────────────────────────────
      boxShadow: {
        sm: "0 1px 2px rgba(0,0,0,0.05)",
        md: "0 4px 6px rgba(0,0,0,0.07)",
        lg: "0 10px 15px rgba(0,0,0,0.1)",
      },

      // ── SPACING ───────────────────────────────────────────────────────────
      // Custom widths used in the layout (navbar, sidebar, container)
      width: {
        sidebar: "256px",
      },
      maxWidth: {
        container: "1280px",
      },
      height: {
        navbar: "64px",
      },
    },
  },

  plugins: [],
};
