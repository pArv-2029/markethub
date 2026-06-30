// ─────────────────────────────────────────────────────────────────────────────
// src/pages/customer/OrderDetail.jsx
//
// PURPOSE:
//   Full detail view for a single customer order.
//   Fetches GET /orders/:id via getOrderDetail(id), then renders:
//     - Order header: ID, date, status badge
//     - Items table: image, name, qty, unit price, line total
//     - Order summary: subtotal, shipping, grand total, payment method
//     - Shipping address snapshot (as stored at time of order)
//
// ROUTE:  /orders/:id    (param read via useParams)
// ACCESS: JWT required — own order only (backend enforces this)
// ─────────────────────────────────────────────────────────────────────────────

import { useState, useEffect } from "react";
import { useParams, Link } from "react-router-dom";
import {
  ArrowLeft,
  Package,
  MapPin,
  CreditCard,
  RefreshCw,
  ShoppingBag,
} from "lucide-react";

import OrderStatusBadge from "../../components/order/OrderStatusBadge";
import Button from "../../components/common/Button";
import { getOrderDetail } from "../../api/orders";
import { formatPrice } from "../../utils/formatPrice";


// ── SKELETON ──────────────────────────────────────────────────────────────────
// Mimics the full detail layout while data is loading.

const DetailSkeleton = () => (
  <div className="animate-pulse space-y-5">
    {/* Header */}
    <div className="bg-white rounded-lg border border-border p-5 space-y-3">
      <div className="flex justify-between">
        <div className="h-5 bg-gray-200 rounded w-40" />
        <div className="h-5 bg-gray-200 rounded-full w-24" />
      </div>
      <div className="h-3.5 bg-gray-200 rounded w-32" />
    </div>

    {/* Items card */}
    <div className="bg-white rounded-lg border border-border p-5 space-y-4">
      <div className="h-4 bg-gray-200 rounded w-24" />
      {[1, 2].map((n) => (
        <div key={n} className="flex gap-4">
          <div className="w-16 h-16 bg-gray-200 rounded-md flex-shrink-0" />
          <div className="flex-1 space-y-2 py-1">
            <div className="h-3.5 bg-gray-200 rounded w-3/4" />
            <div className="h-3 bg-gray-200 rounded w-1/2" />
          </div>
          <div className="h-4 bg-gray-200 rounded w-16" />
        </div>
      ))}
    </div>

    {/* Two-column bottom */}
    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
      <div className="bg-white rounded-lg border border-border p-5 space-y-3">
        <div className="h-4 bg-gray-200 rounded w-32" />
        {[1, 2, 3].map((n) => (
          <div key={n} className="h-3.5 bg-gray-200 rounded w-full" />
        ))}
      </div>
      <div className="bg-white rounded-lg border border-border p-5 space-y-3">
        <div className="h-4 bg-gray-200 rounded w-32" />
        {[1, 2, 3].map((n) => (
          <div key={n} className="h-3.5 bg-gray-200 rounded w-full" />
        ))}
      </div>
    </div>
  </div>
);


// ── SECTION CARD ──────────────────────────────────────────────────────────────
// Reusable card wrapper with an icon + title header.

const SectionCard = ({ icon, title, children }) => (
  <div className="bg-white rounded-lg border border-border overflow-hidden">
    {/* Card header */}
    <div className="flex items-center gap-2.5 px-5 py-3.5 border-b border-border bg-gray-50">
      <span className="text-text-secondary">{icon}</span>
      <h2 className="text-sm font-semibold text-text-primary">{title}</h2>
    </div>
    {/* Card body */}
    <div className="p-5">{children}</div>
  </div>
);


// ── ITEM ROW ──────────────────────────────────────────────────────────────────
// One product line inside the "Items Ordered" card.

const ItemRow = ({ item }) => (
  <div className="flex items-start gap-4 py-3 border-b border-border last:border-0">
    {/* Product image — links to product page */}
    <Link to={`/products/${item.product_id}`} className="flex-shrink-0">
      <img
        src={item.product_image || "https://placehold.co/64x64?text=?"}
        alt={item.product_name}
        className="w-16 h-16 object-cover rounded-md border border-border"
      />
    </Link>

    {/* Name + unit price */}
    <div className="flex-1 min-w-0">
      <Link
        to={`/products/${item.product_id}`}
        className="text-sm font-medium text-text-primary hover:text-primary transition-colors line-clamp-2"
      >
        {item.product_name ?? "Product"}
      </Link>
      <p className="text-xs text-text-secondary mt-0.5">
        {formatPrice(item.unit_price)} × {item.quantity}
      </p>
    </div>

    {/* Line total */}
    <span className="text-sm font-semibold text-text-primary flex-shrink-0">
      {formatPrice(item.total_price)}
    </span>
  </div>
);


// ── MAIN PAGE ─────────────────────────────────────────────────────────────────

const OrderDetailPage = () => {
  const { id } = useParams(); // /orders/:id

  const [order, setOrder]   = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError]   = useState(null);

  useEffect(() => {
    const fetchOrder = async () => {
      setLoading(true);
      setError(null);
      try {
        const response = await getOrderDetail(id);
        setOrder(response.data);
      } catch (err) {
        const status = err?.response?.status;
        if (status === 404) {
          setError("This order doesn't exist or could not be found.");
        } else if (status === 403) {
          setError("You don't have permission to view this order.");
        } else {
          setError("Failed to load order details. Please try again.");
        }
      } finally {
        setLoading(false);
      }
    };

    fetchOrder();
  }, [id]);


  // ── DERIVED VALUES (only computed when order is loaded) ───────────────────
  const subtotal     = order?.items?.reduce((sum, i) => sum + i.total_price, 0) ?? 0;
  const shippingCost = 0; // shipping was free or already baked into total_amount
  const grandTotal   = order?.total_amount ?? subtotal;

  // Payment method display label
  const PAYMENT_LABELS = {
    cod:    "Cash on Delivery",
    online: "Online Payment",
  };

  const paymentLabel = order
    ? (PAYMENT_LABELS[order.payment_method] ?? order.payment_method)
    : "";

  const paymentStatusLabel =
    order?.payment_status === "paid" ? "✅ Paid" :
    order?.payment_status === "pending" ? "⏳ Pending" :
    order?.payment_status ?? "";


  // ── RENDER ─────────────────────────────────────────────────────────────────

  return (
    <div className="max-w-container mx-auto px-4 py-8 min-h-[60vh]">

      {/* Back nav */}
      <Link
        to="/orders"
        className="inline-flex items-center gap-2 text-sm text-text-secondary hover:text-primary transition-colors mb-5"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to My Orders
      </Link>

      {/* ── LOADING ────────────────────────────────────────────────────────── */}
      {loading && <DetailSkeleton />}

      {/* ── ERROR ──────────────────────────────────────────────────────────── */}
      {!loading && error && (
        <div className="bg-white rounded-lg border border-error/30 p-10 text-center">
          <div className="w-14 h-14 bg-error/10 rounded-full flex items-center justify-center mx-auto mb-4">
            <Package className="w-7 h-7 text-error" />
          </div>
          <h2 className="text-lg font-semibold text-text-primary mb-1">
            Order not found
          </h2>
          <p className="text-sm text-text-secondary mb-5">{error}</p>
          <Button
            variant="outline"
            size="sm"
            icon={<RefreshCw className="w-4 h-4" />}
            onClick={() => window.location.reload()}
          >
            Try Again
          </Button>
        </div>
      )}

      {/* ── ORDER DETAIL ───────────────────────────────────────────────────── */}
      {!loading && order && (
        <div className="space-y-5">

          {/* ── HEADER CARD ─────────────────────────────────────────────── */}
          <div className="bg-white rounded-lg border border-border p-5">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
              {/* Order ID + date */}
              <div>
                <h1 className="text-xl font-bold text-text-primary">
                  Order #{order.id}
                </h1>
                <p className="text-sm text-text-secondary mt-0.5">
                  Placed on{" "}
                  {new Date(order.created_at).toLocaleDateString("en-IN", {
                    weekday: "long",
                    day:     "numeric",
                    month:   "long",
                    year:    "numeric",
                  })}
                </p>
              </div>

              {/* Status badge (large) */}
              <div className="flex-shrink-0">
                <OrderStatusBadge status={order.status} />
              </div>
            </div>
          </div>

          {/* ── ITEMS ORDERED ────────────────────────────────────────────── */}
          <SectionCard
            icon={<ShoppingBag className="w-4 h-4" />}
            title={`Items Ordered (${order.items?.length ?? 0})`}
          >
            {order.items?.length > 0 ? (
              <div className="divide-y divide-border -my-3">
                {order.items.map((item) => (
                  <ItemRow key={item.id} item={item} />
                ))}
              </div>
            ) : (
              <p className="text-sm text-text-secondary">No items found.</p>
            )}
          </SectionCard>

          {/* ── BOTTOM TWO COLUMNS ───────────────────────────────────────── */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">

            {/* ── SHIPPING ADDRESS ─────────────────────────────────────── */}
            <SectionCard
              icon={<MapPin className="w-4 h-4" />}
              title="Shipping Address"
            >
              <address className="not-italic text-sm text-text-secondary space-y-1 leading-relaxed">
                <p className="font-semibold text-text-primary">
                  {order.shipping_name}
                </p>
                <p>{order.shipping_address}</p>
                <p>
                  {order.shipping_city}, {order.shipping_state} –{" "}
                  {order.shipping_pincode}
                </p>
                <p className="mt-1.5 text-text-secondary">
                  📞 {order.shipping_phone}
                </p>
              </address>
            </SectionCard>

            {/* ── ORDER SUMMARY + PAYMENT ──────────────────────────────── */}
            <SectionCard
              icon={<CreditCard className="w-4 h-4" />}
              title="Payment & Summary"
            >
              <div className="space-y-2.5 text-sm">
                {/* Subtotal */}
                <div className="flex justify-between text-text-secondary">
                  <span>
                    Subtotal ({order.items?.length ?? 0} item
                    {order.items?.length !== 1 ? "s" : ""})
                  </span>
                  <span className="font-medium text-text-primary">
                    {formatPrice(subtotal)}
                  </span>
                </div>

                {/* Shipping */}
                <div className="flex justify-between text-text-secondary">
                  <span>Shipping</span>
                  <span className="font-medium text-success">FREE</span>
                </div>

                {/* Divider */}
                <div className="border-t border-border" />

                {/* Grand total */}
                <div className="flex justify-between font-semibold">
                  <span className="text-text-primary">Total</span>
                  <span className="text-lg text-text-primary">
                    {formatPrice(grandTotal)}
                  </span>
                </div>

                {/* Payment method */}
                <div className="pt-2 border-t border-border space-y-1.5">
                  <div className="flex justify-between text-text-secondary">
                    <span>Payment Method</span>
                    <span className="font-medium text-text-primary">
                      {paymentLabel}
                    </span>
                  </div>
                  <div className="flex justify-between text-text-secondary">
                    <span>Payment Status</span>
                    <span className="font-medium text-text-primary">
                      {paymentStatusLabel}
                    </span>
                  </div>
                </div>
              </div>
            </SectionCard>

          </div>

          {/* ── STATUS TIMELINE (visual guide) ────────────────────────── */}
          <div className="bg-white rounded-lg border border-border p-5">
            <h2 className="text-sm font-semibold text-text-primary mb-4">
              Order Timeline
            </h2>
            <OrderTimeline status={order.status} />
          </div>

        </div>
      )}
    </div>
  );
};


// ── ORDER TIMELINE ────────────────────────────────────────────────────────────
// Visual step-by-step progress bar for the order status.

const STEPS = [
  { key: "pending",    label: "Order Placed",  emoji: "🧾" },
  { key: "processing", label: "Processing",    emoji: "⚙️" },
  { key: "shipped",    label: "Shipped",       emoji: "🚚" },
  { key: "delivered",  label: "Delivered",     emoji: "✅" },
];

const STATUS_INDEX = {
  pending:    0,
  processing: 1,
  shipped:    2,
  delivered:  3,
  cancelled:  -1, // special case
};

const OrderTimeline = ({ status }) => {
  if (status === "cancelled") {
    return (
      <div className="flex items-center gap-2 text-sm text-error">
        <span className="text-base">❌</span>
        <span className="font-medium">This order has been cancelled.</span>
      </div>
    );
  }

  const activeIndex = STATUS_INDEX[status] ?? 0;

  return (
    <div className="flex items-start gap-0">
      {STEPS.map((step, idx) => {
        const isDone   = idx < activeIndex;
        const isActive = idx === activeIndex;

        return (
          <div key={step.key} className="flex-1 flex flex-col items-center relative">
            {/* Connector line (between steps) */}
            {idx > 0 && (
              <div
                className={`absolute top-4 right-1/2 w-full h-0.5 -z-0 ${
                  isDone || isActive ? "bg-primary" : "bg-gray-200"
                }`}
              />
            )}

            {/* Step circle */}
            <div
              className={`relative z-10 w-8 h-8 rounded-full flex items-center justify-center text-sm border-2 transition-colors ${
                isActive
                  ? "border-primary bg-primary text-white"
                  : isDone
                  ? "border-primary bg-primary/10 text-primary"
                  : "border-gray-200 bg-white text-text-secondary"
              }`}
            >
              {isDone ? "✓" : step.emoji}
            </div>

            {/* Step label */}
            <p
              className={`mt-2 text-xs text-center leading-tight px-1 ${
                isActive
                  ? "font-semibold text-primary"
                  : isDone
                  ? "text-text-secondary"
                  : "text-text-secondary/60"
              }`}
            >
              {step.label}
            </p>
          </div>
        );
      })}
    </div>
  );
};


export default OrderDetailPage;
