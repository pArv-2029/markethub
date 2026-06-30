// ─────────────────────────────────────────────────────────────────────────────
// src/components/layout/DashboardLayout.jsx
//
// PURPOSE:
//   A wrapper layout for all vendor and admin pages.
//   Combines the Sidebar with a main content area.
//   Also shows a top bar on mobile with a hamburger button to open the sidebar.
//
// STRUCTURE:
//   ┌─────────────────────────────────────────┐
//   │  [Mobile Top Bar: ☰ MarketHub | role]   │  ← only visible on small screens
//   ├──────────┬──────────────────────────────┤
//   │          │                              │
//   │ Sidebar  │   <Outlet /> (page content)  │
//   │ (256px)  │                              │
//   │          │                              │
//   └──────────┴──────────────────────────────┘
//
// HOW IT WORKS WITH ROUTING:
//   In App.jsx, vendor/admin routes are nested inside a <Route> that renders
//   this layout. React Router renders the matched child via <Outlet />.
//
//   Example:
//     <Route element={<DashboardLayout />}>
//       <Route path="/vendor/dashboard" element={<VendorDashboard />} />
//     </Route>
//
//   When the user visits /vendor/dashboard:
//     → DashboardLayout renders with <Outlet /> → VendorDashboard fills it
// ─────────────────────────────────────────────────────────────────────────────

import { useState } from "react";
import { Outlet } from "react-router-dom";
import { Menu } from "lucide-react";
import Sidebar from "./Sidebar";
import useAuthStore from "../../stores/authStore";

const DashboardLayout = () => {
  // State to control whether the mobile sidebar drawer is open
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  // Get the user's role to pass to Sidebar so it renders the right links
  const role = useAuthStore((state) => state.role);

  return (
    // Full-height flex container — sidebar on left, content on right
    <div className="flex min-h-screen bg-background">

      {/* ── SIDEBAR ─────────────────────────────────────────────────────── */}
      {/* Passes:
            role        → which nav links to show (vendor vs admin)
            isOpen      → mobile: whether sidebar drawer is visible
            onClose     → mobile: function to close the drawer */}
      <Sidebar
        role={role}
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
      />

      {/* ── RIGHT SIDE: Top bar + page content ──────────────────────────── */}
      {/* `flex-1` → takes all remaining horizontal space after the sidebar */}
      {/* `min-w-0` → prevents flex children from overflowing */}
      <div className="flex-1 flex flex-col min-w-0">

        {/* ── MOBILE TOP BAR ────────────────────────────────────────────── */}
        {/* Only visible on small screens (md:hidden).
            On desktop, the sidebar is always visible so we don't need this. */}
        <div className="md:hidden flex items-center gap-3 h-navbar px-4 bg-white border-b border-border">
          {/* Hamburger button — opens the sidebar drawer */}
          <button
            onClick={() => setIsSidebarOpen(true)}
            className="p-2 text-text-secondary hover:text-primary transition-colors"
            aria-label="Open navigation menu"
          >
            <Menu className="w-5 h-5" />
          </button>
          {/* App name */}
          <span className="font-bold text-primary text-lg">MarketHub</span>
          {/* Role badge */}
          <span className="text-xs bg-primary-light text-primary px-2 py-0.5 rounded-full capitalize font-medium">
            {role}
          </span>
        </div>

        {/* ── PAGE CONTENT ──────────────────────────────────────────────── */}
        {/* `flex-1` → fills remaining vertical space
            `overflow-y-auto` → scrollable content area
            `p-6` → consistent padding inside all dashboard pages */}
        <main className="flex-1 overflow-y-auto p-6">
          {/* <Outlet /> is replaced by the actual page component by React Router.
              For example, when at /vendor/dashboard → VendorDashboard renders here. */}
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default DashboardLayout;
