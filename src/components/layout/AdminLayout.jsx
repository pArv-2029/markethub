import { Outlet, Link } from "react-router-dom";
import { Bell, LogOut, ShieldCheck } from "lucide-react";
import useAuthStore from "../../stores/authStore";
import AdminSidebar from "./AdminSidebar";

const AdminLayout = () => {
  const user   = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);

  return (
    <div className="min-h-screen flex flex-col bg-gray-100">
      {/* ── ADMIN NAVBAR ────────────────────────────────────────────────── */}
      <header className="bg-indigo-900 sticky top-0 z-30 flex-shrink-0">
        <div className="flex items-center justify-between h-14 px-6">
          {/* Logo + badge */}
          <div className="flex items-center gap-3">
            <Link to="/admin/dashboard" className="flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-indigo-300" />
              <span className="text-lg font-bold text-white">MarketHub Admin</span>
            </Link>
            <span className="text-xs font-semibold bg-red-500 text-white px-2 py-0.5 rounded-full">
              Admin
            </span>
          </div>

          {/* Right: notifications + avatar + logout */}
          <div className="flex items-center gap-4">
            <button className="relative text-indigo-300 hover:text-white transition-colors">
              <Bell className="w-5 h-5" />
              <span className="absolute -top-1 -right-1 w-2 h-2 bg-red-500 rounded-full"></span>
            </button>
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-full bg-indigo-600 flex items-center justify-center">
                <span className="text-xs font-bold text-white">
                  {user?.username?.[0]?.toUpperCase() ?? "A"}
                </span>
              </div>
              <span className="text-sm font-medium text-indigo-100 hidden sm:block">
                {user?.username ?? "Admin"}
              </span>
            </div>
            <button
              onClick={logout}
              className="flex items-center gap-1.5 text-sm text-indigo-300 hover:text-red-400 transition-colors"
            >
              <LogOut className="w-4 h-4" />
              <span className="hidden sm:block">Logout</span>
            </button>
          </div>
        </div>
      </header>

      {/* ── BODY: Sidebar + Content ──────────────────────────────────────── */}
      <div className="flex flex-1 overflow-hidden">
        <AdminSidebar />
        <main className="flex-1 overflow-y-auto p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default AdminLayout;
