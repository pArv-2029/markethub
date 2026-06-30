import { Outlet, Link } from "react-router-dom";
import { Store, LogOut } from "lucide-react";
import useAuthStore from "../../stores/authStore";
import VendorSidebar from "./VendorSidebar";

const VendorLayout = () => {
  const user   = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);

  return (
    <div className="min-h-screen flex flex-col bg-gray-50">
      {/* ── VENDOR NAVBAR ───────────────────────────────────────────────── */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-30 flex-shrink-0">
        <div className="flex items-center justify-between h-14 px-6">
          {/* Logo + badge */}
          <div className="flex items-center gap-3">
            <Link to="/vendor/dashboard" className="flex items-center gap-2">
              <Store className="w-5 h-5 text-indigo-600" />
              <span className="text-lg font-bold text-gray-900">MarketHub</span>
            </Link>
            <span className="text-xs font-semibold bg-indigo-100 text-indigo-700 px-2 py-0.5 rounded-full">
              Vendor Panel
            </span>
          </div>

          {/* Right: username + logout */}
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-full bg-indigo-100 flex items-center justify-center">
                <span className="text-xs font-bold text-indigo-600">
                  {user?.username?.[0]?.toUpperCase() ?? "V"}
                </span>
              </div>
              <span className="text-sm font-medium text-gray-700 hidden sm:block">
                {user?.username ?? "Vendor"}
              </span>
            </div>
            <button
              onClick={logout}
              className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-red-600 transition-colors"
            >
              <LogOut className="w-4 h-4" />
              <span className="hidden sm:block">Logout</span>
            </button>
          </div>
        </div>
      </header>

      {/* ── BODY: Sidebar + Content ──────────────────────────────────────── */}
      <div className="flex flex-1 overflow-hidden">
        <VendorSidebar />
        <main className="flex-1 overflow-y-auto p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default VendorLayout;
