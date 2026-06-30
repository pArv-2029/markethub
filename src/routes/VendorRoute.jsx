import { Navigate, Outlet, useLocation } from "react-router-dom";
import useAuthStore from "../stores/authStore";

const VendorRoute = () => {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const role            = useAuthStore((state) => state.role);
  const location        = useLocation();

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (role !== "vendor") {
    return <Navigate to="/" replace />;
  }

  return <Outlet />;
};

export default VendorRoute;
