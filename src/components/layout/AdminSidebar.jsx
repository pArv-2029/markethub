import { NavLink } from "react-router-dom";
import {
  LayoutDashboard,
  Store,
  Package,
  ShoppingCart,
  BadgeDollarSign,
} from "lucide-react";
import useAuthStore from "../../stores/authStore";

const NAV_ITEMS = [
  { label: "Dashboard",   icon: LayoutDashboard,   to: "/admin/dashboard"   },
  { label: "Vendors",     icon: Store,             to: "/admin/vendors"     },
  { label: "Products",    icon: Package,           to: "/admin/products"    },
  { label: "Orders",      icon: ShoppingCart,      to: "/admin/orders"      },
  { label: "Commissions", icon: BadgeDollarSign,   to: "/admin/commissions" },
];

const AdminSidebar = () => {
  const user = useAuthStore((s) => s.user);

  return (
    <aside className="w-64 flex-shrink-0 bg-indigo-900 min-h-screen flex flex-col">
      <nav className="flex-1 px-3 py-4 space-y-1">
        {NAV_ITEMS.map(({ label, icon: Icon, to }) => (
          <NavLink
            key={to}
            to={to}
            end={to === "/admin/dashboard"}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 rounded-md text-sm font-medium transition-colors ${
                isActive
                  ? "bg-indigo-700 text-white"
                  : "text-indigo-200 hover:bg-indigo-800 hover:text-white"
              }`
            }
          >
            <Icon className="w-4 h-4 flex-shrink-0" />
            {label}
          </NavLink>
        ))}
      </nav>

      {/* Bottom: Admin user info */}
      <div className="px-4 py-4 border-t border-indigo-700">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-full bg-indigo-600 flex items-center justify-center text-white text-sm font-bold flex-shrink-0">
            {user?.username?.[0]?.toUpperCase() ?? "A"}
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-white truncate">{user?.username ?? "Admin"}</p>
            <p className="text-xs text-indigo-300">Administrator</p>
          </div>
        </div>
      </div>
    </aside>
  );
};

export default AdminSidebar;
