/* ─────────────────────────────────────────────────────────────────────────────
   postcss.config.js
   PostCSS is the tool that processes our CSS.
   Tailwind and Autoprefixer are PostCSS plugins.
   Autoprefixer adds vendor prefixes (like -webkit-) for browser compatibility.
───────────────────────────────────────────────────────────────────────────── */

export default {
  plugins: {
    tailwindcss: {},   // processes @tailwind directives and generates utility classes
    autoprefixer: {},  // adds -webkit-, -moz- etc. for older browser support
  },
};
