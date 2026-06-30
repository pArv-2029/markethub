// ─────────────────────────────────────────────────────────────────────────────
// src/pages/customer/Orders.jsx
//
// PURPOSE:
//   Shows the logged-in customer's full order history.
//   Fetches from GET /orders via getMyOrders(), then renders each order as a
//   clickable row with: order ID, status badge, date, item count, and total.
//
// STATES:
//   loading  → skeleton shimmer rows
//   error    → inline error banner with retry button
//   empty    → EmptyState component with CTA to browse products
//   data     → list of OrderRow cards, one per order
// ─────────────────────────────────────────────────────────────────────────────

import { useState, useEffect, useCallback } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Package, ChevronRight, RefreshCw, ShoppingBag } from "lucide-react";

import OrderStatusBadge from "../../components/order/OrderStatusBadge";
import EmptyState from "../../components/common/EmptyState";
import Button from "../../components/common/Button";
import { getMyOrders } from "../../api/orders";
import { formatPrice } from "../../utils/formatPrice";


// ── ORDER ROW SKELETON ────────────────────────────────────────────────────────
// Shimmer placeholder shown while orders are loading.

const OrderRowSkeleton = () => (
  <div className="bg-white rounded-lg border border-border p-5 animate-pulse">
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div className="space-y-2 flex-1">
        {/* Order ID + badge placeholder */}
        <div className="flex items-center gap-3">
          <div className="h-4 bg-gray-200 rounded w-28" />
          <div className="h-5 bg-gray-200 rounded-full w-20" />
        </div>
        {/* Date + total placeholder */}
        <div className="flex gap-4">
          <div className="h-3.5 bg-gray-200 rounded w-24" />
          <div className="h-3.5 bg-gray-200 rounded w-16" />
        </div>
      </div>
      {/* Link placeholder */}
      <div className="h-4 bg-gray-200 rounded w-20 flex-shrink-0" />
    </div>
  </div>
);


// ── ORDER ROW ─────────────────────────────────────────────────────────────────
// A single order card. Renders the order summary and links to the detail page.

const OrderRow = ({ order }) => {
  const itemCount = order.items?.length ?? 0;

  return (
    <div className="bg-white rounded-lg border border-border overflow-hidden hover:shadow-md transition-shadow">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between p-5 gap-4">

        {/* ── LEFT: order metadata ─────────────────────────────────────── */}
        <div className="min-w-0">
          {/* Order ID + status badge */}
          <div className="flex items-center gap-3 mb-1.5 flex-wrap">
            <span className="font-semibold text-text-primary">
              Order #{order.id}
            </span>
            <OrderStatusBadge status={order.status} />
          </div>

          {/* Date · item count · total */}
          <div className="text-sm text-text-secondary flex flex-wrap items-center gap-1.5">
            <span>
              {new Date(order.created_at).toLocaleDateString("en-IN", {
                day: "numeric",
                month: "short",
                year: "numeric",
              })}
            </span>
            <span className="text-border">•</span>
            <span>
              {itemCount} item{itemCount !== 1 ? "s" : ""}
            </span>
            <span className="text-border">•</span>
            <span className="font-medium text-text-primary">
              {formatPrice(order.total_amount)}
            </span>
          </div>
        </div>

        {/* ── RIGHT: detail link ───────────────────────────────────────── */}
        <div className="flex-shrink-0">
          <Link
            to={`/orders/${order.id}`}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline transition-colors"
          >
            View Details
            <ChevronRight className="w-4 h-4" />
          </Link>
        </div>

      </div>
    </div>
  );
};


// ── MAIN PAGE ─────────────────────────────────────────────────────────────────

const MyOrdersPage = () => {
  const navigate = useNavigate();

  const [orders, setOrders]   = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError]     = useState(null);

  // Wrapped in useCallback so the retry button can re-trigger the same fetch
  const fetchOrders = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await getMyOrders();
      // Backend returns { orders: [...] }
      setOrders(response.data.orders ?? []);
    } catch (err) {
      console.error("Error fetching orders:", err);
      setError("We couldn't load your orders. Please try again.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);


  // ── RENDER ─────────────────────────────────────────────────────────────────

  return (
    <div className="max-w-container mx-auto px-4 py-8 min-h-[60vh]">

      {/* Page header */}
      <h1 className="text-2xl font-bold text-text-primary mb-6">
        My Orders
        {!loading && !error && orders.length > 0 && (
          <span className="ml-2 text-base font-normal text-text-secondary">
            ({orders.length} order{orders.length !== 1 ? "s" : ""})
          </span>
        )}
      </h1>

      {/* ── LOADING STATE — skeleton rows ─────────────────────────────── */}
      {loading && (
        <div className="space-y-4">
          {[1, 2, 3].map((n) => (
            <OrderRowSkeleton key={n} />
          ))}
        </div>
      )}

      {/* ── ERROR STATE ───────────────────────────────────────────────── */}
      {!loading && error && (
        <div className="bg-white rounded-lg border border-error/30 p-8 text-center">
          <div className="w-14 h-14 bg-error/10 rounded-full flex items-center justify-center mx-auto mb-4">
            <Package className="w-7 h-7 text-error" />
          </div>
          <h2 className="text-lg font-semibold text-text-primary mb-1">
            Something went wrong
          </h2>
          <p className="text-sm text-text-secondary mb-5">{error}</p>
          <Button
            variant="outline"
            size="sm"
            icon={<RefreshCw className="w-4 h-4" />}
            onClick={fetchOrders}
          >
            Try Again
          </Button>
        </div>
      )}

      {/* ── EMPTY STATE ───────────────────────────────────────────────── */}
      {!loading && !error && orders.length === 0 && (
        <EmptyState
          icon={<ShoppingBag className="w-9 h-9" />}
          title="No orders yet"
          message="When you place orders, they'll appear here. Start browsing to find something you love!"
          actionLabel="Browse Products"
          onAction={() => navigate("/products")}
        />
      )}

      {/* ── ORDER LIST ────────────────────────────────────────────────── */}
      {!loading && !error && orders.length > 0 && (
        <div className="space-y-4">
          {orders.map((order) => (
            <OrderRow key={order.id} order={order} />
          ))}

          {/* Continue shopping link */}
          <Link
            to="/products"
            className="inline-flex items-center gap-2 text-sm text-primary hover:underline mt-2"
          >
            ← Continue Shopping
          </Link>
        </div>
      )}

    </div>
  );
};

export default MyOrdersPage;
