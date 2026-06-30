// ─────────────────────────────────────────────────────────────────────────────
// src/main.jsx
//
// PURPOSE:
//   This is the JavaScript entry point — the very first file Vite loads.
//   Its only job is to:
//   1. Import global CSS (Tailwind + our base styles)
//   2. Set up React Query (server state / caching)
//   3. Set up React Router (URL routing)
//   4. Mount the root <App /> component into the <div id="root"> in index.html
// ─────────────────────────────────────────────────────────────────────────────

import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";   // URL-based routing
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"; // server state
import { Toaster } from "react-hot-toast";           // global toast notification system

import App from "./App.jsx";
import "./index.css"; // ← Tailwind + global styles — must come before any components

// ── REACT QUERY SETUP ────────────────────────────────────────────────────────
// QueryClient manages the cache for all API calls made with useQuery/useMutation.
// We configure sensible defaults here so we don't have to repeat them everywhere.
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // Don't automatically refetch data when the browser window is focused.
      // This prevents unnecessary API calls when users switch tabs.
      refetchOnWindowFocus: false,

      // Retry a failed request only once before showing an error.
      // Default is 3 — we reduce it for a snappier error experience.
      retry: 1,

      // Cache data for 5 minutes before it's considered "stale".
      // During this time, the cached data is served instantly.
      staleTime: 5 * 60 * 1000, // 5 minutes in milliseconds
    },
  },
});

// ── MOUNT THE APP ─────────────────────────────────────────────────────────────
// ReactDOM.createRoot() is the React 18 way to mount the app.
// We wrap everything in providers from outer to inner:
//   BrowserRouter       → makes URL routing available everywhere
//   QueryClientProvider → makes React Query cache available everywhere
//   Toaster             → renders toast notifications at the top level

ReactDOM.createRoot(document.getElementById("root")).render(
  // StrictMode: in development, React runs every component twice to help
  // catch bugs. It has zero effect in the production build.
  <React.StrictMode>
    <BrowserRouter>
      <QueryClientProvider client={queryClient}>

        {/* The root App component — contains all our routes */}
        <App />

        {/* Toaster renders toast popups (success/error messages).
            position="top-right" means toasts appear in the top-right corner.
            It renders outside the normal DOM tree via a portal. */}
        <Toaster
          position="top-right"
          toastOptions={{
            // Default duration for all toasts
            duration: 3000,
            // Base style for the toast container
            style: {
              fontFamily: "Inter, sans-serif",
              fontSize: "14px",
            },
          }}
        />

      </QueryClientProvider>
    </BrowserRouter>
  </React.StrictMode>
);
