// ─────────────────────────────────────────────────────────────────────────────
// src/components/layout/Navbar.jsx
//
// PURPOSE:
//   The top navigation bar shown on all public-facing pages.
//   Handles search, cart count badge, login/register links, and a user
//   dropdown menu that changes based on the user's role.
//
// SECTIONS:
//   LEFT   → "MarketHub" logo (links to home)
//   CENTER → Search bar (navigates to /products?search=query on submit)
//   RIGHT  → Cart icon + User menu (changes based on auth state + role)
//
// MOBILE:
//   On small screens the search bar moves below the logo/actions row.
//   The user dropdown becomes a simple stacked list (no fancy positioning).
//   Standard Tailwind responsive prefixes (md:, sm:) — no JS needed.
//
// STATE USED:
//   useAuthStore → isAuthenticated, user, role
//   useCartStore → totalItems() for the cart badge count
// ─────────────────────────────────────────────────────────────────────────────

import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ShoppingCart, User, LogOut, LayoutDashboard, Package, Menu, X, Search } from "lucide-react";
import useAuthStore from "../../stores/authStore";
import useCartStore from "../../stores/cartStore";

const Navbar = () => {
  // ── STATE ──────────────────────────────────────────────────────────────────
  const [searchQuery, setSearchQuery]       = useState("");   // controlled input for search bar
  const [isDropdownOpen, setIsDropdownOpen] = useState(false); // user dropdown open/closed
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false); // hamburger menu open/closed

  // ── STORE VALUES ──────────────────────────────────────────────────────────
  const { isAuthenticated, user, role, logout } = useAuthStore();
  // We call totalItems() as a function — it's a computed getter in the store
  const totalItems = useCartStore((state) => state.totalItems());

  const navigate = useNavigate();

  // ── HANDLERS ──────────────────────────────────────────────────────────────

  /**
   * handleSearch — Called when the search form is submitted.
   * Navigates to the products page with the search query as a URL param.
   * e.g. typing "iPhone" → navigates to /products?search=iPhone
   */
  const handleSearch = (e) => {
    e.preventDefault(); // prevent default form submission / page reload
    const trimmed = searchQuery.trim();
    if (trimmed) {
      navigate(`/products?search=${encodeURIComponent(trimmed)}`);
      setSearchQuery(""); // clear the search bar after navigating
    }
  };

  /**
   * handleLogout — Clears auth state and sends user to home page.
   */
  const handleLogout = () => {
    logout();                    // clears Zustand store + localStorage (via persist)
    setIsDropdownOpen(false);    // close the dropdown
    navigate("/");               // redirect to home
  };

  /**
   * getDashboardLink — Returns the correct dashboard URL based on the user's role.
   * Customers → /orders, Vendors → /vendor/dashboard, Admins → /admin/dashboard
   */
  const getDashboardLink = () => {
    if (role === "vendor") return "/vendor/dashboard";
    if (role === "admin")  return "/admin/dashboard";
    return "/orders"; // customers go to their orders page
  };

  const getDashboardLabel = () => {
    if (role === "vendor") return "Vendor Dashboard";
    if (role === "admin")  return "Admin Dashboard";
    return "My Orders";
  };

  return (
    // ── NAVBAR WRAPPER ─────────────────────────────────────────────────────
    // `sticky top-0 z-50` → stays at the top when the user scrolls
    // `h-navbar` → 64px height from tailwind.config.js custom tokens
    <nav className="sticky top-0 z-50 bg-white border-b border-border shadow-sm">
      <div className="max-w-container mx-auto px-4">

        {/* ── MAIN ROW: Logo | Search | Actions ─────────────────────────── */}
        <div className="flex items-center gap-4 h-navbar">

          {/* ── LEFT: LOGO ────────────────────────────────────────────────── */}
          <Link
            to="/"
            className="flex-shrink-0 text-xl font-bold text-primary hover:text-primary-dark transition-colors"
          >
            MarketHub
          </Link>

          {/* ── CENTER: SEARCH BAR (hidden on mobile, shown on md+) ────────── */}
          {/* On mobile this row is hidden; the search bar appears below */}
          <form
            onSubmit={handleSearch}
            className="hidden md:flex flex-1 items-center max-w-xl"
          >
            <div className="relative w-full">
              {/* Search icon inside the input — decorative, not interactive */}
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-secondary pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search products..."
                className="w-full pl-9 pr-4 py-2 text-sm border border-border rounded-md
                           focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary
                           bg-background placeholder:text-text-secondary"
              />
            </div>
            {/* Hidden submit button — form submits when user presses Enter */}
            <button type="submit" className="sr-only">Search</button>
          </form>

          {/* ── RIGHT: ACTIONS ────────────────────────────────────────────── */}
          <div className="flex items-center gap-3 ml-auto">

            {/* CART ICON — shown to all users (even guests can browse then login) */}
            <Link
              to="/cart"
              className="relative p-2 text-text-secondary hover:text-primary transition-colors"
              aria-label="Shopping cart"
            >
              <ShoppingCart className="w-5 h-5" />
              {/* Cart count badge — only shown if there are items */}
              {totalItems > 0 && (
                <span className="absolute -top-1 -right-1 bg-primary text-white text-xs font-bold
                                 w-5 h-5 rounded-full flex items-center justify-center">
                  {/* Cap display at 99 to prevent badge overflow */}
                  {totalItems > 99 ? "99+" : totalItems}
                </span>
              )}
            </Link>

            {/* ── AUTH SECTION ──────────────────────────────────────────── */}
            {isAuthenticated ? (
              // ── LOGGED IN: User dropdown ─────────────────────────────────
              <div className="relative">
                {/* Dropdown trigger button */}
                <button
                  onClick={() => setIsDropdownOpen((prev) => !prev)}
                  className="flex items-center gap-2 p-2 rounded-md text-text-secondary
                             hover:text-primary hover:bg-primary-light transition-colors"
                  aria-expanded={isDropdownOpen}
                  aria-haspopup="true"
                >
                  {/* User avatar circle with first letter of username */}
                  <span className="w-7 h-7 bg-primary text-white rounded-full flex items-center justify-center text-sm font-semibold">
                    {user?.username?.[0]?.toUpperCase() ?? "U"}
                  </span>
                  {/* Show username on md+ screens */}
                  <span className="hidden md:block text-sm font-medium text-text-primary">
                    {user?.username}
                  </span>
                </button>

                {/* ── DROPDOWN MENU ────────────────────────────────────── */}
                {/* Only rendered when isDropdownOpen is true */}
                {isDropdownOpen && (
                  <>
                    {/* Invisible backdrop — clicking it closes the dropdown */}
                    <div
                      className="fixed inset-0 z-10"
                      onClick={() => setIsDropdownOpen(false)}
                    />
                    {/* Dropdown panel */}
                    <div className="absolute right-0 mt-2 w-52 bg-white border border-border
                                    rounded-lg shadow-lg z-20 overflow-hidden">
                      {/* User info header */}
                      <div className="px-4 py-3 border-b border-border bg-background">
                        <p className="text-sm font-semibold text-text-primary">{user?.username}</p>
                        <p className="text-xs text-text-secondary capitalize">{role}</p>
                      </div>

                      {/* Dashboard / Orders link — changes per role */}
                      <Link
                        to={getDashboardLink()}
                        onClick={() => setIsDropdownOpen(false)}
                        className="flex items-center gap-3 px-4 py-2.5 text-sm text-text-primary
                                   hover:bg-primary-light hover:text-primary transition-colors"
                      >
                        <LayoutDashboard className="w-4 h-4" />
                        {getDashboardLabel()}
                      </Link>

                      {/* Profile link */}
                      <Link
                        to="/profile"
                        onClick={() => setIsDropdownOpen(false)}
                        className="flex items-center gap-3 px-4 py-2.5 text-sm text-text-primary
                                   hover:bg-primary-light hover:text-primary transition-colors"
                      >
                        <User className="w-4 h-4" />
                        Profile
                      </Link>

                      {/* My Products — only visible to vendors */}
                      {role === "vendor" && (
                        <Link
                          to="/vendor/products"
                          onClick={() => setIsDropdownOpen(false)}
                          className="flex items-center gap-3 px-4 py-2.5 text-sm text-text-primary
                                     hover:bg-primary-light hover:text-primary transition-colors"
                        >
                          <Package className="w-4 h-4" />
                          My Products
                        </Link>
                      )}

                      <div className="border-t border-border" />

                      {/* Logout */}
                      <button
                        onClick={handleLogout}
                        className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-error
                                   hover:bg-red-50 transition-colors"
                      >
                        <LogOut className="w-4 h-4" />
                        Logout
                      </button>
                    </div>
                  </>
                )}
              </div>
            ) : (
              // ── NOT LOGGED IN: Login + Register buttons ───────────────────
              <div className="flex items-center gap-2">
                <Link
                  to="/login"
                  className="text-sm font-medium text-text-secondary hover:text-primary transition-colors px-3 py-1.5"
                >
                  Login
                </Link>
                <Link
                  to="/register"
                  className="text-sm font-medium bg-primary text-white px-3 py-1.5 rounded-md
                             hover:bg-primary-dark transition-colors"
                >
                  Register
                </Link>
              </div>
            )}

            {/* ── HAMBURGER: visible only on small screens ──────────────── */}
            <button
              onClick={() => setIsMobileMenuOpen((prev) => !prev)}
              className="md:hidden p-2 text-text-secondary hover:text-primary transition-colors"
              aria-label={isMobileMenuOpen ? "Close menu" : "Open menu"}
            >
              {isMobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* ── MOBILE SEARCH ROW (shown below main row on small screens) ──── */}
        <div className="md:hidden pb-3">
          <form onSubmit={handleSearch} className="flex items-center">
            <div className="relative w-full">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-secondary pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search products..."
                className="w-full pl-9 pr-4 py-2 text-sm border border-border rounded-md
                           focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary
                           bg-background placeholder:text-text-secondary"
              />
            </div>
            <button type="submit" className="sr-only">Search</button>
          </form>
        </div>

        {/* ── MOBILE SLIDE-DOWN MENU ────────────────────────────────────── */}
        {/* Only shown when hamburger is clicked */}
        {isMobileMenuOpen && (
          <div className="md:hidden border-t border-border pb-4 pt-2 space-y-1">
            <Link
              to="/products"
              onClick={() => setIsMobileMenuOpen(false)}
              className="block px-3 py-2 text-sm text-text-primary hover:bg-primary-light rounded-md"
            >
              Products
            </Link>
            {!isAuthenticated && (
              <>
                <Link
                  to="/login"
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="block px-3 py-2 text-sm text-text-primary hover:bg-primary-light rounded-md"
                >
                  Login
                </Link>
                <Link
                  to="/register"
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="block px-3 py-2 text-sm text-text-primary hover:bg-primary-light rounded-md"
                >
                  Register
                </Link>
              </>
            )}
            {isAuthenticated && (
              <>
                <Link
                  to={getDashboardLink()}
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="block px-3 py-2 text-sm text-text-primary hover:bg-primary-light rounded-md"
                >
                  {getDashboardLabel()}
                </Link>
                <Link
                  to="/profile"
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="block px-3 py-2 text-sm text-text-primary hover:bg-primary-light rounded-md"
                >
                  Profile
                </Link>
                <button
                  onClick={handleLogout}
                  className="block w-full text-left px-3 py-2 text-sm text-error hover:bg-red-50 rounded-md"
                >
                  Logout
                </button>
              </>
            )}
          </div>
        )}
      </div>
    </nav>
  );
};

export default Navbar;
