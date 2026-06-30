// ─────────────────────────────────────────────────────────────────────────────
// src/App.jsx
//
// PURPOSE:
//   The root component — defines the COMPLETE routing tree for the app.
//   Every URL is mapped to a page component here.
//
// HOW NESTED ROUTES WORK (React Router v6):
//   A parent <Route element={<SomeLayout />}> renders its layout component.
//   Child <Route> elements render inside the layout's <Outlet />.
//   This lets us share a layout (Navbar + Footer, or Sidebar) across pages.
//
// ROUTE TREE:
//   / (public — Navbar + Footer wrapper)
//     /               → Home
//     /products       → Products
//     /products/:id   → ProductDetail
//     /login          → Login
//     /register       → Register
//
//   / (ProtectedRoute — must be logged in)
//     /cart           → Cart
//     /checkout       → Checkout
//     /orders         → Orders
//     /orders/:id     → OrderDetail
//     /profile        → Profile
//
//   / (VendorRoute → VendorLayout — must be approved vendor)
//     /vendor/dashboard       → Vendor Dashboard
//     /vendor/products        → Vendor Products list
//     /vendor/products/new    → Add Product
//     /vendor/products/:id/edit → Edit Product
//     /vendor/orders          → Vendor Orders
//
//   / (AdminRoute → AdminLayout — must be admin)
//     /admin/dashboard        → Admin Dashboard
//     /admin/vendors          → Manage Vendors
//     /admin/products         → Manage Products
//     /admin/orders           → Manage Orders
//     /admin/commissions      → Commissions
// ─────────────────────────────────────────────────────────────────────────────

import { Routes, Route, Outlet } from "react-router-dom";

// ── LAYOUT COMPONENTS ─────────────────────────────────────────────────────────
import Navbar        from "./components/layout/Navbar";
import Footer        from "./components/layout/Footer";
import VendorLayout  from "./components/layout/VendorLayout";
import AdminLayout   from "./components/layout/AdminLayout";

// ── ROUTE GUARDS ──────────────────────────────────────────────────────────────
import ProtectedRoute from "./routes/ProtectedRoute";
import VendorRoute    from "./routes/VendorRoute";
import AdminRoute     from "./routes/AdminRoute";

// ── PUBLIC PAGES ──────────────────────────────────────────────────────────────
import Home          from "./pages/public/Home";
import Products      from "./pages/public/Products";
import ProductDetail from "./pages/public/ProductDetail";
import Login         from "./pages/public/Login";
import Register      from "./pages/public/Register";

// ── CUSTOMER PAGES ────────────────────────────────────────────────────────────
import Cart        from "./pages/customer/Cart";
import Checkout    from "./pages/customer/Checkout";
import Orders      from "./pages/customer/Orders";
import OrderDetail from "./pages/customer/OrderDetail";
import Profile     from "./pages/customer/Profile";

// ── VENDOR PAGES ──────────────────────────────────────────────────────────────
import VendorDashboard from "./pages/vendor/Dashboard";
import VendorProducts  from "./pages/vendor/Products";
import AddProduct      from "./pages/vendor/AddProduct";
import EditProduct     from "./pages/vendor/EditProduct";
import VendorOrders    from "./pages/vendor/Orders";
import VendorProfile   from "./pages/vendor/Profile";

// ── ADMIN PAGES ───────────────────────────────────────────────────────────────
import AdminDashboard   from "./pages/admin/Dashboard";
import AdminVendors     from "./pages/admin/Vendors";
import AdminProducts    from "./pages/admin/Products";
import AdminOrders      from "./pages/admin/Orders";
import AdminCommissions from "./pages/admin/Commissions";




// ── MAIN LAYOUT ─────────────────────────────────────────────────────────────
// Wraps public + customer pages with the Navbar and Footer.
// <Outlet /> is where React Router renders the matched child page.
const MainLayout = () => (
  <div className="min-h-screen flex flex-col bg-background">
    {/* Navbar is always visible on public pages */}
    <Navbar />
    {/* The matched child route (Home, Products, etc.) renders here */}
    <main className="flex-1">
      <Outlet />
    </main>
    {/* Footer is always visible on public pages */}
    <Footer />
  </div>
);


// ── APP COMPONENT ─────────────────────────────────────────────────────────────

const App = () => {
  return (
    <>
      <Routes>

        {/* ══════════════════════════════════════════════════════════════════
            PUBLIC ROUTES — wrapped in MainLayout (Navbar + Footer)
            Anyone can visit these pages without logging in.
        ══════════════════════════════════════════════════════════════════ */}
        <Route element={<MainLayout />}>
          <Route path="/"             element={<Home />} />
          <Route path="/products"     element={<Products />} />
          <Route path="/products/:id" element={<ProductDetail />} />
          <Route path="/login"        element={<Login />} />
          <Route path="/register"     element={<Register />} />
        </Route>

        {/* ══════════════════════════════════════════════════════════════════
            CUSTOMER ROUTES — protected (must be logged in)
            ProtectedRoute checks isAuthenticated. If not → /login.
            Still uses MainLayout so Navbar + Footer are visible.
        ══════════════════════════════════════════════════════════════════ */}
        <Route element={<MainLayout />}>
          <Route element={<ProtectedRoute />}>
            <Route path="/cart"        element={<Cart />} />
            <Route path="/checkout"    element={<Checkout />} />
            <Route path="/orders"      element={<Orders />} />
            <Route path="/orders/:id"  element={<OrderDetail />} />
            <Route path="/profile"     element={<Profile />} />
          </Route>
        </Route>

        {/* ══════════════════════════════════════════════════════════════════
            VENDOR ROUTES — uses VendorLayout (custom sidebar + navbar)
            VendorRoute: TEMPORARILY bypassed for UI testing
        ══════════════════════════════════════════════════════════════════ */}
        <Route element={<VendorRoute />}>
          <Route element={<VendorLayout />}>
            <Route path="/vendor/dashboard"         element={<VendorDashboard />} />
            <Route path="/vendor/products"          element={<VendorProducts />} />
            <Route path="/vendor/products/new"      element={<AddProduct />} />
            <Route path="/vendor/products/:id/edit" element={<EditProduct />} />
            <Route path="/vendor/orders"            element={<VendorOrders />} />
            <Route path="/vendor/profile"           element={<VendorProfile />} />
          </Route>
        </Route>

        {/* ══════════════════════════════════════════════════════════════════
            ADMIN ROUTES — uses AdminLayout (dark indigo sidebar + navbar)
            AdminRoute: TEMPORARILY bypassed for UI testing
        ══════════════════════════════════════════════════════════════════ */}
        <Route element={<AdminRoute />}>
          <Route element={<AdminLayout />}>
            <Route path="/admin/dashboard"   element={<AdminDashboard />} />
            <Route path="/admin/vendors"     element={<AdminVendors />} />
            <Route path="/admin/products"    element={<AdminProducts />} />
            <Route path="/admin/orders"      element={<AdminOrders />} />
            <Route path="/admin/commissions" element={<AdminCommissions />} />
          </Route>
        </Route>

        {/* ══════════════════════════════════════════════════════════════════
            404 FALLBACK — catches any URL that doesn't match above
        ══════════════════════════════════════════════════════════════════ */}
        <Route
          path="*"
          element={
            <div className="flex items-center justify-center min-h-screen bg-background">
              <div className="text-center">
                <h1 className="text-6xl font-bold text-primary mb-4">404</h1>
                <p className="text-xl text-text-secondary mb-6">Page not found</p>
                <a href="/" className="text-primary hover:underline">← Back to Home</a>
              </div>
            </div>
          }
        />

      </Routes>


    </>
  );
};

export default App;
