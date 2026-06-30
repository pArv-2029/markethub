// ─────────────────────────────────────────────────────────────────────────────
// src/routes/ProtectedRoute.jsx
//
// PURPOSE:
//   A wrapper component that checks if the user is logged in before allowing
//   access to a page. If not logged in → redirect to /login.
//
// HOW IT WORKS:
//   React Router v6 uses <Outlet /> to render nested child routes.
//   We check `isAuthenticated` from the Zustand auth store.
//   - If logged in   → render <Outlet /> (the actual page)
//   - If NOT logged in → redirect to /login
//
// USAGE (in App.jsx):
//   <Route element={<ProtectedRoute />}>
//     <Route path="/cart" element={<Cart />} />
//     <Route path="/orders" element={<Orders />} />
//   </Route>
//
// The `state={{ from: location }}` passes the current URL to the login page
// so after login the user can be sent BACK to where they tried to go.
// ─────────────────────────────────────────────────────────────────────────────

import { Navigate, Outlet, useLocation } from "react-router-dom";
import useAuthStore from "../stores/authStore";

const ProtectedRoute = () => {
  // Read the authentication state from Zustand store
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);

  // `useLocation` gives us the current URL so we can redirect back after login
  const location = useLocation();

  if (!isAuthenticated) {
    // User is NOT logged in → send them to the login page.
    // `replace` replaces the current history entry (so "back" button works correctly).
    // `state.from` stores where they came from so we can redirect back post-login.
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  // User IS logged in → render the child route's element via <Outlet />
  return <Outlet />;
};

export default ProtectedRoute;
