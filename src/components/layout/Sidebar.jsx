// ─────────────────────────────────────────────────────────────────────────────
// src/components/layout/Sidebar.jsx
//
// PURPOSE:
//   Left sidebar used in the Vendor and Admin dashboard layouts.
//   Shows navigation links appropriate to the user's role.
//
// PROPS:
//   role — "vendor" | "admin"
//          Determines which set of nav links to render.
//
// MOBILE:
//   On small screens the sidebar is hidden by default (hidden md:flex).
//   DashboardLayout will add a hamburger toggle to show/hide it on mobile.
//   We use a simple `isOpen` prop to handle this.
//
// ACTIVE LINK HIGHLIGHTING:
//   We use `useLocation` to get the current URL path, then compare it to each
//   link's `to` value. If they match, we apply the active style (indigo bg).
// ─────────────────────────────────────────────────────────────────────────────

import { Link, useLocation } from "react-router-dom";
import {
  LayoutDashboard, // Dashboard icon
  Package,         // Products icon
  ShoppingBag,     // Orders icon
  User,            // Profile icon
  Users,           // Vendors icon (admin)
  DollarSign,      // Commissions icon (admin)
} from "lucide-react";
import clsx from "clsx";

// ── NAV LINK DEFINITIONS ─────────────────────────────────────────────────────
// Define the nav items for each role as arrays of objects.
// This keeps the JSX clean — we just `.map()` over the array.

const VENDOR_LINKS = [
  { to: "/vendor/dashboard", icon: LayoutDashboard, label: "Dashboard" },
  { to: "/vendor/products",  icon: Package,         label: "My Products" },
  { to: "/vendor/orders",    icon: ShoppingBag,     label: "Orders" },
  { to: "/profile",          icon: User,            label: "Profile" },
];

const ADMIN_LINKS = [
  { to: "/admin/dashboard",   icon: LayoutDashboard, label: "Dashboard" },
  { to: "/admin/vendors",     icon: Users,           label: "Vendors" },
  { to: "/admin/products",    icon: Package,         label: "Products" },
  { to: "/admin/orders",      icon: ShoppingBag,     label: "Orders" },
  { to: "/admin/commissions", icon: DollarSign,      label: "Commissions" },
];


// ── SIDEBAR LINK COMPONENT ────────────────────────────────────────────────────
// A single nav item. Receives an icon component, label, and destination URL.
// Highlights itself when the current URL matches its `to` path.

const SidebarLink = ({ to, icon: Icon, label, onClick }) => {
  const location = useLocation();

  // `isActive` is true when the current URL starts with this link's path.
  // We use `startsWith` so that /vendor/products/new also highlights the
  // "My Products" link in the sidebar.
  const isActive = location.pathname.startsWith(to);

  return (
    <Link
      to={to}
      onClick={onClick} // used on mobile to close sidebar after navigating
      className={clsx(
        // Base styles for every nav link
        "flex items-center gap-3 px-4 py-2.5 rounded-md text-sm font-medium",
        "transition-colors duration-150",

        // Active vs inactive styles
        isActive
          ? "bg-primary-light text-primary"          // highlighted: indigo tint
          : "text-text-secondary hover:bg-gray-100 hover:text-text-primary" // default
      )}
    >
      {/* Icon on the left */}
      <Icon className="w-4 h-4 flex-shrink-0" />
      {/* Link label */}
      <span>{label}</span>
    </Link>
  );
};


// ── MAIN SIDEBAR COMPONENT ────────────────────────────────────────────────────

const Sidebar = ({ role, isOpen, onClose }) => {
  // Pick the correct set of links based on who is logged in
  const links = role === "admin" ? ADMIN_LINKS : VENDOR_LINKS;

  return (
    <>
      {/* ── MOBILE BACKDROP ─────────────────────────────────────────────── */}
      {/* When sidebar is open on mobile, show a dark overlay behind it.
          Clicking the overlay closes the sidebar. */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-black/30 z-20 md:hidden"
          onClick={onClose}
        />
      )}

      {/* ── SIDEBAR PANEL ───────────────────────────────────────────────── */}
      {/* On mobile: fixed positioned, slides in from the left (controlled by isOpen).
          On desktop (md+): always visible as a static sidebar column. */}
      <aside
        className={clsx(
          // Sizing and positioning
          "w-sidebar bg-white border-r border-border flex-shrink-0",
          "flex flex-col",

          // MOBILE: fixed overlay that appears/disappears
          "fixed top-0 left-0 h-full z-30 transition-transform duration-200",
          isOpen ? "translate-x-0" : "-translate-x-full",

          // DESKTOP: static, always visible, no transform needed
          "md:static md:translate-x-0 md:h-auto md:z-auto"
        )}
      >
        {/* ── SIDEBAR HEADER ────────────────────────────────────────────── */}
        <div className="h-navbar flex items-center px-4 border-b border-border flex-shrink-0">
          <Link to="/" className="text-lg font-bold text-primary">
            MarketHub
          </Link>
          {/* Role label badge */}
          <span className="ml-2 text-xs bg-primary-light text-primary px-2 py-0.5 rounded-full capitalize font-medium">
            {role}
          </span>
        </div>

        {/* ── NAV LINKS ────────────────────────────────────────────────── */}
        {/* `overflow-y-auto` → scrollable if the link list gets long */}
        <nav className="flex-1 overflow-y-auto p-3 space-y-1">
          {links.map((link) => (
            <SidebarLink
              key={link.to}
              to={link.to}
              icon={link.icon}
              label={link.label}
              onClick={onClose} // close mobile sidebar on link click
            />
          ))}
        </nav>

        {/* ── SIDEBAR FOOTER ────────────────────────────────────────────── */}
        {/* Link back to the public storefront */}
        <div className="p-3 border-t border-border">
          <Link
            to="/"
            className="flex items-center gap-2 px-4 py-2 text-xs text-text-secondary
                       hover:text-primary transition-colors"
          >
            ← Back to Store
          </Link>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;
