import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Settings, X } from "lucide-react";
import useAuthStore from "../../stores/authStore";

const ROLES = [
  { label: "👤 Customer", role: "customer", redirect: "/" },
  { label: "🏪 Vendor",   role: "vendor",   redirect: "/vendor/dashboard" },
  { label: "⚙️ Admin",    role: "admin",    redirect: "/admin/dashboard" },
];

const RoleSwitcher = () => {
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  const currentRole = useAuthStore((s) => s.role);
  const switchRole  = useAuthStore((s) => s.switchRole);

  const handleSwitch = (role, redirect) => {
    switchRole(role);
    setOpen(false);
    navigate(redirect);
  };

  return (
    <div className="fixed bottom-6 right-6 z-50 flex flex-col items-end gap-2">
      {/* Expanded card */}
      {open && (
        <div className="bg-white rounded-xl shadow-2xl border border-gray-200 w-52 p-4 mb-1">
          <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3">
            Testing Role
          </p>
          <div className="space-y-2">
            {ROLES.map(({ label, role, redirect }) => (
              <button
                key={role}
                onClick={() => handleSwitch(role, redirect)}
                className={`w-full text-left px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                  currentRole === role
                    ? "bg-indigo-600 text-white"
                    : "bg-gray-100 text-gray-700 hover:bg-indigo-50 hover:text-indigo-700"
                }`}
              >
                {label}
                {currentRole === role && (
                  <span className="ml-2 text-xs opacity-75">(active)</span>
                )}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Toggle button */}
      <button
        onClick={() => setOpen((o) => !o)}
        className="flex items-center gap-2 bg-indigo-600 text-white px-4 py-2.5 rounded-full shadow-lg hover:bg-indigo-700 transition-colors text-sm font-semibold"
      >
        {open ? <X className="w-4 h-4" /> : <Settings className="w-4 h-4" />}
        {open ? "Close" : "Switch Role"}
      </button>
    </div>
  );
};

export default RoleSwitcher;
