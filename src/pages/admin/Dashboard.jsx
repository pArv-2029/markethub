// ─────────────────────────────────────────────────────────────────────────────
// src/pages/admin/Dashboard.jsx
//
// PURPOSE:
//   Admin dashboard — wired to real APIs.
//
// DATA FLOW:
//   On mount (parallel fetches):
//     • GET /admin/stats           via getPlatformStats()
//         → totalUsers, totalVendors, totalProducts, totalRevenue,
//           pendingVendors (count), ordersToday, revenueToday, recentOrders[]
//     • GET /admin/vendors/pending  via getPendingVendors()
//         → list of { id, shopName, owner, email, applied, status }
//
//   Approve button → PUT /admin/vendors/:id/approve  via approveVendor(id)
//     On success: remove from pending list, decrement pendingVendors count
//
//   Reject button  → PUT /admin/vendors/:id/reject   via rejectVendor(id, reason)
//     On success: remove from pending list, decrement pendingVendors count
//
// LOADING / ERROR:
//   Stat cards show skeleton pulse while loading.
//   If stats fail → error banner with Retry button.
//   If pending vendors fail → inline error with Retry.
//   recentOrders empty state handled gracefully.
// ─────────────────────────────────────────────────────────────────────────────

import { useState, useEffect, useCallback } from "react";
import { Link } from "react-router-dom";
import {
  Users, Store, Package, DollarSign, Clock,
  ShoppingCart, TrendingUp, CheckCircle, XCircle,
  ArrowRight, RefreshCw, AlertCircle,
} from "lucide-react";
import toast from "react-hot-toast";

import { formatPrice }      from "../../utils/formatPrice";
import { getPlatformStats, getPendingVendors, approveVendor, rejectVendor } from "../../api/admin";


// ── STATUS BADGE COLOURS ──────────────────────────────────────────────────────
const STATUS_COLORS = {
  delivered:  "bg-green-100 text-green-700",
  shipped:    "bg-blue-100 text-blue-700",
  processing: "bg-yellow-100 text-yellow-700",
  pending:    "bg-orange-100 text-orange-700",
  cancelled:  "bg-red-100 text-red-700",
};


// ── SKELETON — stat card ──────────────────────────────────────────────────────
const StatSkeleton = () => (
  <div className="bg-white rounded-xl border border-gray-200 p-5 flex items-center gap-4 animate-pulse">
    <div className="w-11 h-11 rounded-lg bg-gray-200 flex-shrink-0" />
    <div className="space-y-2 flex-1">
      <div className="h-5 bg-gray-200 rounded w-14" />
      <div className="h-3 bg-gray-200 rounded w-24" />
    </div>
  </div>
);


// ── MAIN COMPONENT ────────────────────────────────────────────────────────────

const AdminDashboard = () => {
  const [stats,          setStats]          = useState(null);
  const [statsLoading,   setStatsLoading]   = useState(true);
  const [statsError,     setStatsError]     = useState(null);

  const [pendingVendors,   setPendingVendors]   = useState([]);
  const [vendorsLoading,   setVendorsLoading]   = useState(true);
  const [vendorsError,     setVendorsError]     = useState(null);

  // Per-vendor loading state for approve/reject buttons
  const [actionLoading, setActionLoading] = useState({});  // { [id]: true }


  // ── Fetch stats ─────────────────────────────────────────────────────────────
  const fetchStats = useCallback(async () => {
    setStatsLoading(true);
    setStatsError(null);
    try {
      const res = await getPlatformStats();
      setStats(res.data);
    } catch (err) {
      setStatsError("Could not load platform statistics. Please try again.");
    } finally {
      setStatsLoading(false);
    }
  }, []);

  // ── Fetch pending vendors list ───────────────────────────────────────────────
  const fetchPendingVendors = useCallback(async () => {
    setVendorsLoading(true);
    setVendorsError(null);
    try {
      const res = await getPendingVendors();
      setPendingVendors(res.data);
    } catch (err) {
      setVendorsError("Could not load pending vendors.");
    } finally {
      setVendorsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchStats();
    fetchPendingVendors();
  }, [fetchStats, fetchPendingVendors]);


  // ── Approve ─────────────────────────────────────────────────────────────────
  const handleApprove = async (id, shopName) => {
    setActionLoading((prev) => ({ ...prev, [id]: true }));
    try {
      await approveVendor(id);
      // Remove from list immediately; stats pendingVendors count stays stale
      // until next full fetch — that's acceptable for a dashboard.
      setPendingVendors((prev) => prev.filter((v) => v.id !== id));
      // Also decrement the stats counter so the secondary card stays consistent
      setStats((prev) =>
        prev ? { ...prev, pendingVendors: Math.max(0, (prev.pendingVendors ?? 1) - 1) } : prev
      );
      toast.success(`"${shopName}" approved! ✅`);
    } catch (err) {
      const msg = err?.response?.data?.error ?? "Failed to approve vendor.";
      toast.error(msg);
    } finally {
      setActionLoading((prev) => ({ ...prev, [id]: false }));
    }
  };

  // ── Reject ──────────────────────────────────────────────────────────────────
  const handleReject = async (id, shopName) => {
    const reason = window.prompt(`Reason for rejecting "${shopName}" (optional):`);
    if (reason === null) return;   // user cancelled the prompt

    setActionLoading((prev) => ({ ...prev, [id]: true }));
    try {
      await rejectVendor(id, reason.trim());
      setPendingVendors((prev) => prev.filter((v) => v.id !== id));
      setStats((prev) =>
        prev ? { ...prev, pendingVendors: Math.max(0, (prev.pendingVendors ?? 1) - 1) } : prev
      );
      toast.error(`"${shopName}" rejected.`);
    } catch (err) {
      const msg = err?.response?.data?.error ?? "Failed to reject vendor.";
      toast.error(msg);
    } finally {
      setActionLoading((prev) => ({ ...prev, [id]: false }));
    }
  };


  // ── Stat card configs — built from real API data ───────────────────────────
  const primaryCards = stats ? [
    { label: "Total Users",    value: stats.totalUsers,              icon: Users,       color: "blue"   },
    { label: "Total Vendors",  value: stats.totalVendors,            icon: Store,       color: "indigo" },
    { label: "Total Products", value: stats.totalProducts,           icon: Package,     color: "green"  },
    { label: "Total Revenue",  value: formatPrice(stats.totalRevenue), icon: DollarSign, color: "amber" },
  ] : [];

  // Safe fallback for numeric values while loading
  const sv = (key, fallback = 0) => stats?.[key] ?? fallback;


  // ── RENDER ─────────────────────────────────────────────────────────────────
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Platform Overview</h1>
        <p className="text-sm text-gray-500 mt-1">Welcome to the MarketHub admin panel.</p>
      </div>

      {/* ── STATS ERROR BANNER ──────────────────────────────────────────────── */}
      {!statsLoading && statsError && (
        <div className="bg-red-50 border border-red-200 rounded-xl px-5 py-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 text-sm text-red-700">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            {statsError}
          </div>
          <button
            onClick={fetchStats}
            className="flex items-center gap-1.5 text-xs font-medium text-red-600 hover:underline flex-shrink-0"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Retry
          </button>
        </div>
      )}

      {/* ── ROW 1 — 4 primary stat cards ───────────────────────────────────── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {statsLoading
          ? [1, 2, 3, 4].map((n) => <StatSkeleton key={n} />)
          : primaryCards.map(({ label, value, icon: Icon, color }) => (
              <div key={label} className="bg-white rounded-xl border border-gray-200 p-5 flex items-center gap-4">
                <div className={`w-11 h-11 rounded-lg flex items-center justify-center bg-${color}-100 text-${color}-600 flex-shrink-0`}>
                  <Icon className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-xl font-bold text-gray-900">{value}</p>
                  <p className="text-xs font-semibold text-gray-600">{label}</p>
                </div>
              </div>
            ))
        }
      </div>

      {/* ── ROW 2 — 3 secondary cards ───────────────────────────────────────── */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {/* Pending Approvals — links to /admin/vendors */}
        <Link
          to="/admin/vendors"
          className="bg-orange-50 border border-orange-200 rounded-xl p-5 flex items-center gap-4 hover:shadow-sm transition-shadow"
        >
          <div className="w-11 h-11 rounded-lg flex items-center justify-center bg-orange-100 text-orange-600 flex-shrink-0">
            <Clock className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xl font-bold text-gray-900">
              {statsLoading ? "…" : sv("pendingVendors")}
            </p>
            <p className="text-xs font-semibold text-orange-700">Pending Approvals</p>
            <p className="text-xs text-orange-500">Click to review</p>
          </div>
        </Link>

        {/* Orders Today */}
        <div className="bg-blue-50 border border-blue-200 rounded-xl p-5 flex items-center gap-4">
          <div className="w-11 h-11 rounded-lg flex items-center justify-center bg-blue-100 text-blue-600 flex-shrink-0">
            <ShoppingCart className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xl font-bold text-gray-900">
              {statsLoading ? "…" : sv("ordersToday")}
            </p>
            <p className="text-xs font-semibold text-blue-700">Orders Today</p>
          </div>
        </div>

        {/* Revenue Today */}
        <div className="bg-green-50 border border-green-200 rounded-xl p-5 flex items-center gap-4">
          <div className="w-11 h-11 rounded-lg flex items-center justify-center bg-green-100 text-green-600 flex-shrink-0">
            <TrendingUp className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xl font-bold text-gray-900">
              {statsLoading ? "…" : formatPrice(sv("revenueToday"))}
            </p>
            <p className="text-xs font-semibold text-green-700">Revenue Today</p>
          </div>
        </div>
      </div>

      {/* ── PENDING VENDOR APPROVALS ────────────────────────────────────────── */}
      <div className="bg-white rounded-xl border border-gray-200">
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
          <div className="flex items-center gap-3">
            <h2 className="font-semibold text-gray-900">Pending Vendor Approvals</h2>
            {!vendorsLoading && pendingVendors.length > 0 && (
              <span className="bg-orange-100 text-orange-700 text-xs font-bold px-2 py-0.5 rounded-full">
                {pendingVendors.length} pending
              </span>
            )}
          </div>
          <Link to="/admin/vendors" className="flex items-center gap-1 text-sm text-indigo-600 hover:underline">
            View All Vendors <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {vendorsLoading ? (
          /* Skeleton rows */
          <div className="divide-y divide-gray-100 animate-pulse">
            {[1, 2].map((n) => (
              <div key={n} className="flex items-center justify-between px-5 py-4">
                <div className="space-y-2">
                  <div className="h-4 bg-gray-200 rounded w-32" />
                  <div className="h-3 bg-gray-200 rounded w-48" />
                </div>
                <div className="flex gap-2">
                  <div className="h-7 w-20 bg-gray-200 rounded-lg" />
                  <div className="h-7 w-16 bg-gray-200 rounded-lg" />
                </div>
              </div>
            ))}
          </div>
        ) : vendorsError ? (
          <div className="py-8 text-center">
            <p className="text-sm text-red-600 mb-2">{vendorsError}</p>
            <button
              onClick={fetchPendingVendors}
              className="text-xs text-indigo-600 hover:underline flex items-center gap-1 mx-auto"
            >
              <RefreshCw className="w-3 h-3" /> Retry
            </button>
          </div>
        ) : pendingVendors.length === 0 ? (
          <div className="py-12 text-center">
            <CheckCircle className="w-10 h-10 text-green-400 mx-auto mb-3" />
            <p className="text-sm font-medium text-gray-700">All caught up!</p>
            <p className="text-xs text-gray-400 mt-1">No pending vendor applications.</p>
          </div>
        ) : (
          <div className="divide-y divide-gray-100">
            {pendingVendors.map((v) => {
              const busy = actionLoading[v.id];
              return (
                <div key={v.id} className="flex items-center justify-between px-5 py-4">
                  <div>
                    <p className="font-semibold text-gray-900">{v.shopName}</p>
                    <p className="text-xs text-gray-500">{v.owner} · {v.email}</p>
                    <p className="text-xs text-gray-400 mt-0.5">Applied: {v.applied}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handleApprove(v.id, v.shopName)}
                      disabled={busy}
                      className="flex items-center gap-1.5 text-xs font-semibold text-green-600 border border-green-400
                                 rounded-lg px-3 py-1.5 hover:bg-green-50 transition-colors disabled:opacity-50"
                    >
                      <CheckCircle className="w-3.5 h-3.5" />
                      {busy ? "…" : "Approve"}
                    </button>
                    <button
                      onClick={() => handleReject(v.id, v.shopName)}
                      disabled={busy}
                      className="flex items-center gap-1.5 text-xs font-semibold text-red-600 border border-red-400
                                 rounded-lg px-3 py-1.5 hover:bg-red-50 transition-colors disabled:opacity-50"
                    >
                      <XCircle className="w-3.5 h-3.5" />
                      {busy ? "…" : "Reject"}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* ── RECENT ORDERS ────────────────────────────────────────────────────── */}
      <div className="bg-white rounded-xl border border-gray-200">
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
          <h2 className="font-semibold text-gray-900">Recent Orders</h2>
          <Link to="/admin/orders" className="flex items-center gap-1 text-sm text-indigo-600 hover:underline">
            View All <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-100">
                {["Order ID", "Customer", "Vendor", "Items", "Amount", "Status", "Date"].map((h) => (
                  <th key={h} className="text-left px-5 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {statsLoading ? (
                /* Skeleton rows */
                [1, 2, 3].map((n) => (
                  <tr key={n} className="animate-pulse">
                    {[1, 2, 3, 4, 5, 6, 7].map((c) => (
                      <td key={c} className="px-5 py-3">
                        <div className="h-3.5 bg-gray-200 rounded w-full" />
                      </td>
                    ))}
                  </tr>
                ))
              ) : !stats?.recentOrders?.length ? (
                <tr>
                  <td colSpan={7} className="px-5 py-10 text-center text-sm text-gray-400">
                    No orders yet.
                  </td>
                </tr>
              ) : (
                stats.recentOrders.map((o, idx) => (
                  <tr key={o.id} className={idx % 2 === 0 ? "bg-white" : "bg-gray-50"}>
                    <td className="px-5 py-3 font-medium text-indigo-600">{o.id}</td>
                    <td className="px-5 py-3 text-gray-700">{o.customer}</td>
                    <td className="px-5 py-3 text-gray-500 text-xs">{o.vendor}</td>
                    <td className="px-5 py-3 text-gray-700">{o.items}</td>
                    <td className="px-5 py-3 font-semibold text-gray-900">{formatPrice(o.amount)}</td>
                    <td className="px-5 py-3">
                      <span className={`px-2 py-0.5 rounded-full text-xs font-semibold capitalize ${
                        STATUS_COLORS[o.status] ?? "bg-gray-100 text-gray-600"
                      }`}>
                        {o.status}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-gray-400 text-xs">{o.date}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;
