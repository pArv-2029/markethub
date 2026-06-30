// ─────────────────────────────────────────────────────────────────────────────
// src/pages/vendor/Dashboard.jsx
//
// PURPOSE:
//   Vendor dashboard — wired to real APIs.
//   Fetches GET /vendor/stats (via getVendorStats) which returns:
//     { totalProducts, totalOrders, monthlyRevenue, pendingOrders,
//       recentOrders, recentProducts }
//
// FIELD AUDIT (backend → Dashboard):
//   totalProducts   ✅ exact match
//   totalOrders     ✅ exact match
//   monthlyRevenue  ✅ exact match
//   pendingOrders   ✅ exact match
//   recentOrders[].{id,customer,items,amount,status,date} ✅ exact match
//   recentProducts[].primary_image  ✅ exact match
//   recentProducts[].category_name  ✅ exact match
// ─────────────────────────────────────────────────────────────────────────────

import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import {
  Package, ShoppingBag, DollarSign, Clock,
  ArrowRight, RefreshCw, TrendingUp,
} from "lucide-react";

import { formatPrice } from "../../utils/formatPrice";
import useAuthStore from "../../stores/authStore";
import { getVendorStats } from "../../api/vendors";


// ── STATUS BADGE COLOURS ──────────────────────────────────────────────────────
const STATUS_COLORS = {
  delivered:  "bg-green-100  text-green-700",
  shipped:    "bg-blue-100   text-blue-700",
  processing: "bg-yellow-100 text-yellow-700",
  pending:    "bg-orange-100 text-orange-700",
  cancelled:  "bg-red-100    text-red-700",
};


// ── SKELETON: STAT CARD ───────────────────────────────────────────────────────
const StatCardSkeleton = () => (
  <div className="bg-white rounded-xl border border-gray-200 p-5 flex items-center gap-4 animate-pulse">
    <div className="w-11 h-11 rounded-lg bg-gray-200 flex-shrink-0" />
    <div className="space-y-2 flex-1">
      <div className="h-6 bg-gray-200 rounded w-16" />
      <div className="h-3 bg-gray-200 rounded w-24" />
      <div className="h-3 bg-gray-200 rounded w-16" />
    </div>
  </div>
);

// ── SKELETON: TABLE ROW ───────────────────────────────────────────────────────
const TableRowSkeleton = () => (
  <tr className="animate-pulse">
    {[1, 2, 3, 4, 5, 6].map((n) => (
      <td key={n} className="px-5 py-3.5">
        <div className="h-3.5 bg-gray-200 rounded w-full" />
      </td>
    ))}
  </tr>
);

// ── SKELETON: PRODUCT CARD ────────────────────────────────────────────────────
const ProductCardSkeleton = () => (
  <div className="border border-gray-200 rounded-lg p-3 animate-pulse space-y-2">
    <div className="w-10 h-10 bg-gray-200 rounded" />
    <div className="h-3.5 bg-gray-200 rounded w-3/4" />
    <div className="h-3.5 bg-gray-200 rounded w-1/2" />
    <div className="h-4 bg-gray-200 rounded-full w-12" />
  </div>
);


// ── STAT CARD ─────────────────────────────────────────────────────────────────
const StatCard = ({ label, value, icon: Icon, color, sub }) => (
  <div className="bg-white rounded-xl border border-gray-200 p-5 flex items-center gap-4">
    <div className={`w-11 h-11 rounded-lg flex items-center justify-center flex-shrink-0 bg-${color}-100 text-${color}-600`}>
      <Icon className="w-5 h-5" />
    </div>
    <div>
      <p className="text-2xl font-bold text-gray-900">{value}</p>
      <p className="text-xs font-semibold text-gray-700">{label}</p>
      <p className="text-xs text-gray-400">{sub}</p>
    </div>
  </div>
);


// ── MAIN COMPONENT ────────────────────────────────────────────────────────────

const VendorDashboard = () => {
  const user = useAuthStore((s) => s.user);

  const [stats,   setStats]   = useState(null);
  const [loading, setLoading] = useState(true);
  const [error,   setError]   = useState(null);

  const fetchStats = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await getVendorStats();
      setStats(res.data);
    } catch (err) {
      console.error("Failed to load vendor stats:", err);
      setError("Could not load dashboard data. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchStats(); }, []);

  // Current month label for the revenue card sub-text
  const monthLabel = new Date().toLocaleString("en-IN", { month: "long", year: "numeric" });

  // Stat card configs — values filled from real API data
  const statCards = stats ? [
    {
      label: "Total Products",
      value: stats.totalProducts,
      icon:  Package,
      color: "indigo",
      sub:   "In your store",
    },
    {
      label: "Total Orders",
      value: stats.totalOrders,
      icon:  ShoppingBag,
      color: "green",
      sub:   "All time",
    },
    {
      label: "Monthly Revenue",
      value: formatPrice(stats.monthlyRevenue),
      icon:  DollarSign,
      color: "amber",
      sub:   monthLabel,
    },
    {
      label: "Pending Orders",
      value: stats.pendingOrders,
      icon:  Clock,
      color: "orange",
      sub:   "Needs attention",
    },
  ] : [];

  return (
    <div className="space-y-6">

      {/* ── HEADER ──────────────────────────────────────────────────────── */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            Welcome back, {user?.username ?? "Vendor"} 👋
          </h1>
          <p className="text-sm text-gray-500 mt-1">Here's your store overview.</p>
        </div>
        <Link
          to="/vendor/products/new"
          className="inline-flex items-center gap-2 bg-indigo-600 text-white px-4 py-2 rounded-lg text-sm font-semibold hover:bg-indigo-700 transition-colors"
        >
          + Add Product
        </Link>
      </div>

      {/* ── ERROR BANNER ────────────────────────────────────────────────── */}
      {!loading && error && (
        <div className="bg-red-50 border border-red-200 rounded-xl px-5 py-4 flex items-center justify-between gap-4">
          <p className="text-sm text-red-700">{error}</p>
          <button
            onClick={fetchStats}
            className="flex items-center gap-1.5 text-xs font-medium text-red-600 hover:underline"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Retry
          </button>
        </div>
      )}

      {/* ── STAT CARDS ──────────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {loading
          ? [1, 2, 3, 4].map((n) => <StatCardSkeleton key={n} />)
          : statCards.map((card) => <StatCard key={card.label} {...card} />)
        }
      </div>

      {/* ── RECENT ORDERS TABLE ──────────────────────────────────────────── */}
      <div className="bg-white rounded-xl border border-gray-200">
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
          <h2 className="font-semibold text-gray-900">Recent Orders</h2>
          <Link
            to="/vendor/orders"
            className="flex items-center gap-1 text-sm text-indigo-600 hover:underline"
          >
            View All <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-100">
                {["Order ID", "Customer", "Items", "Amount", "Status", "Date"].map((h) => (
                  <th
                    key={h}
                    className="text-left px-5 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide"
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {loading ? (
                // Skeleton rows
                [1, 2, 3].map((n) => <TableRowSkeleton key={n} />)
              ) : !stats?.recentOrders?.length ? (
                // Empty state
                <tr>
                  <td colSpan={6} className="px-5 py-10 text-center">
                    <div className="flex flex-col items-center gap-2 text-gray-400">
                      <TrendingUp className="w-8 h-8 opacity-40" />
                      <p className="text-sm font-medium">No orders yet</p>
                      <p className="text-xs">Orders will appear here once customers start buying.</p>
                    </div>
                  </td>
                </tr>
              ) : (
                // Real data rows
                stats.recentOrders.map((order) => (
                  <tr key={order.id} className="hover:bg-gray-50 transition-colors">
                    {/* Order ID — links to a future /vendor/orders/:id page */}
                    <td className="px-5 py-3.5 font-medium text-indigo-600 whitespace-nowrap">
                      #{order.id}
                    </td>
                    <td className="px-5 py-3.5 text-gray-700 whitespace-nowrap">
                      {order.customer}
                    </td>
                    <td className="px-5 py-3.5 text-gray-700">{order.items}</td>
                    <td className="px-5 py-3.5 font-semibold text-gray-900 whitespace-nowrap">
                      {formatPrice(order.amount)}
                    </td>
                    <td className="px-5 py-3.5">
                      <span
                        className={`px-2 py-0.5 rounded-full text-xs font-semibold capitalize ${
                          STATUS_COLORS[order.status] ?? "bg-gray-100 text-gray-600"
                        }`}
                      >
                        {order.status}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-gray-500 text-xs whitespace-nowrap">
                      {new Date(order.date).toLocaleDateString("en-IN", {
                        day: "numeric", month: "short", year: "numeric",
                      })}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ── RECENT PRODUCTS GRID ─────────────────────────────────────────── */}
      <div className="bg-white rounded-xl border border-gray-200">
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
          <h2 className="font-semibold text-gray-900">My Products</h2>
          <Link
            to="/vendor/products"
            className="flex items-center gap-1 text-sm text-indigo-600 hover:underline"
          >
            View All <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 p-4">
          {loading ? (
            [1, 2, 3, 4].map((n) => <ProductCardSkeleton key={n} />)
          ) : !stats?.recentProducts?.length ? (
            <div className="col-span-4 py-8 text-center text-sm text-gray-400">
              No products yet.{" "}
              <Link to="/vendor/products/new" className="text-indigo-600 hover:underline">
                Add your first product →
              </Link>
            </div>
          ) : (
            stats.recentProducts.map((p) => (
              <Link
                key={p.id}
                to={`/vendor/products/${p.id}/edit`}
                className="border border-gray-200 rounded-lg p-3 hover:shadow-sm hover:border-indigo-200 transition-all block"
              >
                {/* Product image — uses primary_image from backend */}
                <img
                  src={p.primary_image || "https://placehold.co/40x40?text=?"}
                  alt={p.name}
                  className="w-10 h-10 object-cover rounded mb-2"
                />
                <p className="text-sm font-medium text-gray-800 truncate">{p.name}</p>
                {/* Category — uses category_name from backend */}
                <p className="text-xs text-gray-400 truncate">{p.category_name}</p>
                <p className="text-sm font-bold text-indigo-600 mt-0.5">
                  {formatPrice(p.price)}
                </p>
                <span
                  className={`mt-1 inline-block px-1.5 py-0.5 text-xs rounded-full font-semibold ${
                    p.status === "active"
                      ? "bg-green-100 text-green-700"
                      : "bg-gray-100 text-gray-500"
                  }`}
                >
                  {p.status === "active" ? "Active" : "Inactive"}
                </span>
              </Link>
            ))
          )}
        </div>
      </div>

    </div>
  );
};

export default VendorDashboard;
