// ─────────────────────────────────────────────────────────────────────────────
// src/components/layout/Footer.jsx
//
// PURPOSE:
//   Simple site-wide footer shown on all public pages.
//   Kept intentionally minimal — links and branding only.
// ─────────────────────────────────────────────────────────────────────────────

import { Link } from "react-router-dom";

const Footer = () => {
  // Current year for the copyright line — computed dynamically so it's always correct
  const currentYear = new Date().getFullYear();

  return (
    <footer className="bg-white border-t border-border mt-auto">
      {/* ── MAIN FOOTER CONTENT ─────────────────────────────────────────── */}
      <div className="max-w-container mx-auto px-4 py-10">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">

          {/* ── BRAND COLUMN ──────────────────────────────────────────────── */}
          <div className="col-span-1 md:col-span-1">
            <Link to="/" className="text-xl font-bold text-primary">
              MarketHub
            </Link>
            <p className="mt-2 text-sm text-text-secondary leading-relaxed">
              Shop everything, from everyone. A multi-vendor marketplace you can trust.
            </p>
          </div>

          {/* ── SHOP LINKS ────────────────────────────────────────────────── */}
          <div>
            <h3 className="text-sm font-semibold text-text-primary mb-3">Shop</h3>
            <ul className="space-y-2">
              <li>
                <Link to="/products" className="text-sm text-text-secondary hover:text-primary transition-colors">
                  All Products
                </Link>
              </li>
              <li>
                <Link to="/products?category=electronics" className="text-sm text-text-secondary hover:text-primary transition-colors">
                  Electronics
                </Link>
              </li>
              <li>
                <Link to="/products?category=fashion" className="text-sm text-text-secondary hover:text-primary transition-colors">
                  Fashion
                </Link>
              </li>
              <li>
                <Link to="/products?category=home" className="text-sm text-text-secondary hover:text-primary transition-colors">
                  Home & Living
                </Link>
              </li>
            </ul>
          </div>

          {/* ── SELL LINKS ────────────────────────────────────────────────── */}
          <div>
            <h3 className="text-sm font-semibold text-text-primary mb-3">Sell</h3>
            <ul className="space-y-2">
              <li>
                <Link to="/register" className="text-sm text-text-secondary hover:text-primary transition-colors">
                  Become a Vendor
                </Link>
              </li>
              <li>
                <Link to="/vendor/dashboard" className="text-sm text-text-secondary hover:text-primary transition-colors">
                  Vendor Dashboard
                </Link>
              </li>
            </ul>
          </div>

          {/* ── ACCOUNT LINKS ─────────────────────────────────────────────── */}
          <div>
            <h3 className="text-sm font-semibold text-text-primary mb-3">Account</h3>
            <ul className="space-y-2">
              <li>
                <Link to="/login" className="text-sm text-text-secondary hover:text-primary transition-colors">
                  Login
                </Link>
              </li>
              <li>
                <Link to="/register" className="text-sm text-text-secondary hover:text-primary transition-colors">
                  Register
                </Link>
              </li>
              <li>
                <Link to="/orders" className="text-sm text-text-secondary hover:text-primary transition-colors">
                  My Orders
                </Link>
              </li>
            </ul>
          </div>
        </div>
      </div>

      {/* ── BOTTOM BAR ──────────────────────────────────────────────────── */}
      <div className="border-t border-border">
        <div className="max-w-container mx-auto px-4 py-4 flex flex-col sm:flex-row items-center justify-between gap-2">
          <p className="text-xs text-text-secondary">
            © {currentYear} MarketHub. All rights reserved.
          </p>
          <p className="text-xs text-text-secondary">
            Built with React + Vite + Tailwind CSS
          </p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
