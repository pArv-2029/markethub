import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// ─────────────────────────────────────────────────────────────────────────────
// vite.config.js
// Standard Vite config for a React project.
// The only customization here is a path alias (@) for clean imports.
// ─────────────────────────────────────────────────────────────────────────────

export default defineConfig({
  plugins: [react()], // enables JSX transform and React Fast Refresh in dev

  resolve: {
    alias: {
      // Map "@" to the "src" directory.
      // Instead of: import Button from "../../components/common/Button"
      // You can write: import Button from "@/components/common/Button"
      "@": "/src",
    },
  },
});
