// ─────────────────────────────────────────────────────────────────────────────
// src/routes/AdminRoute.jsx
//
// PURPOSE:
//   Protects admin-only pages. Checks that the logged-in user has role='admin'.
//
// REDIRECT LOGIC:
//   - Not logged in         → /login
//   - Logged in, not admin  → / (home page)
//
// USAGE (in App.jsx):
//   <Route element={<AdminRoute />}>
//     <Route path="/admin/dashboard" element={<AdminDashboard />} />
//   </Route>
// ─────────────────────────────────────────────────────────────────────────────

import { Navigate, Outlet, useLocation } from "react-router-dom";
import useAuthStore from "../stores/authStore";

const AdminRoute = () => {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const role            = useAuthStore((state) => state.role);

  const location = useLocation();

  // ── CHECK 1: Must be logged in ────────────────────────────────────────────
  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  // ── CHECK 2: Must have admin role ─────────────────────────────────────────
  if (role !== "admin") {
    return <Navigate to="/" replace />;
  }

  // All checks passed → render the admin page
  return <Outlet />;
};

export default AdminRoute;
