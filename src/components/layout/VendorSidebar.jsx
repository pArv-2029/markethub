import { NavLink } from "react-router-dom";
import {
  LayoutDashboard,
  Package,
  Plus,
  ShoppingCart,
  User,
  Zap,
} from "lucide-react";

const NAV_ITEMS = [
  { label: "Dashboard",    icon: LayoutDashboard, to: "/vendor/dashboard" },
  { label: "My Products",  icon: Package,         to: "/vendor/products"  },
  { label: "Add Product",  icon: Plus,            to: "/vendor/products/new" },
  { label: "Orders",       icon: ShoppingCart,    to: "/vendor/orders"    },
  { label: "Profile",      icon: User,            to: "/vendor/profile"   },
];

const VendorSidebar = () => (
  <aside className="w-64 flex-shrink-0 bg-white border-r border-gray-200 min-h-screen flex flex-col">
    {/* Navigation items */}
    <nav className="flex-1 px-3 py-4 space-y-1">
      {NAV_ITEMS.map(({ label, icon: Icon, to }) => (
        <NavLink
          key={to}
          to={to}
          end={to === "/vendor/dashboard"}
          className={({ isActive }) =>
            `flex items-center gap-3 px-3 py-2.5 rounded-md text-sm font-medium transition-colors border-l-4 ${
              isActive
                ? "bg-indigo-50 text-indigo-600 border-indigo-600"
                : "text-gray-600 hover:bg-gray-50 hover:text-gray-900 border-transparent"
            }`
          }
        >
          <Icon className="w-4 h-4 flex-shrink-0" />
          {label}
        </NavLink>
      ))}
    </nav>

    {/* Bottom: Free Plan badge */}
    <div className="px-4 py-4 border-t border-gray-200">
      <div className="bg-indigo-50 rounded-lg p-3 text-center">
        <p className="text-xs font-semibold text-indigo-700 mb-0.5">Free Plan</p>
        <p className="text-xs text-indigo-500 mb-2">List up to 10 products</p>
        <button className="w-full flex items-center justify-center gap-1.5 bg-indigo-600 text-white text-xs font-semibold px-3 py-1.5 rounded-md hover:bg-indigo-700 transition-colors">
          <Zap className="w-3 h-3" />
          Upgrade
        </button>
      </div>
    </div>
  </aside>
);

export default VendorSidebar;
