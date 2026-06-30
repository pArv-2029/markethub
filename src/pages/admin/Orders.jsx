import { useState, useEffect, useCallback } from "react";
import { Search, X, CheckCircle, Loader2, AlertCircle } from "lucide-react";
import { formatPrice } from "../../utils/formatPrice";
import { getAllOrders, getAllVendors } from "../../api/admin";

// ── CONSTANTS ─────────────────────────────────────────────────────────────────

const STATUS_COLORS = {
  delivered:  "bg-green-100 text-green-700",
  shipped:    "bg-blue-100 text-blue-700",
  processing: "bg-yellow-100 text-yellow-700",
  pending:    "bg-orange-100 text-orange-700",
  cancelled:  "bg-red-100 text-red-700",
};

const STATUSES = ["All", "Pending", "Processing", "Shipped", "Delivered", "Cancelled"];

// ── HELPERS ───────────────────────────────────────────────────────────────────

/**
 * Normalise a raw order object from GET /admin/orders into the shape
 * the UI needs.
 *
 * Key field mappings (backend → UI):
 *   id (int)            → id "ORD-{n}", rawId (int)
 *   shipping_name       → customer
 *   total_amount        → amount
 *   items (array)       → items (kept as-is), itemCount (sum of quantities)
 *   created_at (ISO)    → date (YYYY-MM-DD slice)
 *   shipping_* fields   → kept with same names for the modal
 *
 * Vendor name: the backend returns vendor_id (int) on each OrderItem but
 * no shop_name at the order level. We resolve it client-side via vendorMap
 * (id → shop_name) built from GET /admin/vendors. If the map is empty the
 * column shows "Vendor #{id}" as a fallback.
 */
function normalizeOrder(raw, vendorMap) {
  const vendorIds = [...new Set((raw.items || []).map(i => i.vendor_id))];
  let vendorName;
  if (vendorIds.length === 0) {
    vendorName = "—";
  } else if (vendorIds.length === 1) {
    vendorName = vendorMap[vendorIds[0]] ?? `Vendor #${vendorIds[0]}`;
  } else {
    vendorName = "Multiple Vendors";
  }

  return {
    id:              `ORD-${raw.id}`,
    rawId:           raw.id,
    customer:        raw.shipping_name,
    vendor:          vendorName,
    items:           raw.items || [],
    itemCount:       (raw.items || []).reduce((s, i) => s + i.quantity, 0),
    amount:          raw.total_amount,
    status:          raw.status,
    date:            (raw.created_at || "").slice(0, 10),
    shippingPhone:   raw.shipping_phone,
    shippingAddress: raw.shipping_address,
    shippingCity:    raw.shipping_city,
    shippingState:   raw.shipping_state,
    shippingPincode: raw.shipping_pincode,
    paymentMethod:   raw.payment_method,
    paymentStatus:   raw.payment_status,
    createdAt:       raw.created_at,
  };
}

/** Pretty-print an ISO datetime string → "01 Jun 2026, 10:30 AM" */
function fmtDateTime(iso) {
  if (!iso) return "—";
  return new Date(iso).toLocaleString("en-IN", {
    day: "2-digit", month: "short", year: "numeric",
    hour: "2-digit", minute: "2-digit", hour12: true,
  });
}

// ── ORDER DETAIL MODAL ────────────────────────────────────────────────────────

const OrderDetailModal = ({ order, onClose }) => {
  if (!order) return null;

  const subtotal = order.items.reduce((s, i) => s + i.total_price, 0);

  // Build status-based timeline steps
  const chain = ["pending", "processing", "shipped", "delivered"];
  const currentIdx = chain.indexOf(order.status);
  const timelineSteps = order.status === "cancelled"
    ? [
        { label: "Order Placed", reached: true },
        { label: "Cancelled",    reached: true },
      ]
    : [
        { label: "Order Placed",      reached: currentIdx >= 0 },
        { label: "Payment Confirmed", reached: currentIdx >= 0 },
        { label: "Processing",        reached: currentIdx >= 1 },
        { label: "Shipped",           reached: currentIdx >= 2 },
        { label: "Delivered",         reached: currentIdx >= 3 },
      ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4"
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden">

        {/* ── HEADER */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200 flex-shrink-0">
          <h2 className="text-base font-bold text-gray-900">
            Order Details — <span className="text-indigo-600">{order.id}</span>
          </h2>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-gray-100 transition-colors text-gray-500"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* ── SCROLLABLE BODY */}
        <div className="overflow-y-auto flex-1 px-6 py-5 space-y-6">

          {/* Section 1 — Order Info */}
          <section>
            <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-3">Order Info</h3>
            <div className="grid grid-cols-2 gap-x-6 gap-y-3">
              {[
                { label: "Order ID",       value: order.id },
                { label: "Date",           value: fmtDateTime(order.createdAt).split(",")[0] },
                { label: "Amount",         value: formatPrice(order.amount) },
                { label: "Customer",       value: order.customer },
                { label: "Vendor",         value: order.vendor },
                { label: "Payment Method", value: order.paymentMethod?.toUpperCase() ?? "—" },
                { label: "Payment Status", value: order.paymentStatus },
              ].map(({ label, value }) => (
                <div key={label} className="flex flex-col gap-0.5">
                  <span className="text-xs text-gray-400">{label}</span>
                  <span className="text-sm font-semibold text-gray-800">{value}</span>
                </div>
              ))}
              <div className="flex flex-col gap-0.5">
                <span className="text-xs text-gray-400">Status</span>
                <span className={`inline-block w-fit px-2 py-0.5 rounded-full text-xs font-semibold capitalize ${STATUS_COLORS[order.status] ?? "bg-gray-100 text-gray-600"}`}>
                  {order.status}
                </span>
              </div>
            </div>
          </section>

          <hr className="border-gray-100" />

          {/* Section 2 — Delivery Address */}
          <section>
            <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-3">Delivery Address</h3>
            <div className="grid grid-cols-2 gap-x-6 gap-y-3">
              {[
                { label: "Name",    value: order.customer },
                { label: "Phone",   value: order.shippingPhone },
                { label: "Address", value: order.shippingAddress },
                { label: "City",    value: order.shippingCity },
                { label: "State",   value: order.shippingState },
                { label: "Pincode", value: order.shippingPincode },
              ].map(({ label, value }) => (
                <div key={label} className="flex flex-col gap-0.5">
                  <span className="text-xs text-gray-400">{label}</span>
                  <span className="text-sm font-semibold text-gray-800">{value ?? "—"}</span>
                </div>
              ))}
            </div>
          </section>

          <hr className="border-gray-100" />

          {/* Section 3 — Order Items */}
          <section>
            <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-3">Order Items</h3>
            {order.items.length === 0 ? (
              <p className="text-sm text-gray-400">No items found.</p>
            ) : (
              <div className="border border-gray-200 rounded-xl overflow-hidden">
                <table className="w-full text-sm">
                  <thead className="bg-gray-50 border-b border-gray-200">
                    <tr>
                      {["Image", "Product", "Qty", "Unit Price", "Total"].map(h => (
                        <th key={h} className="text-left px-4 py-2.5 text-xs font-semibold text-gray-500 uppercase tracking-wide">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {order.items.map((item) => (
                      <tr key={item.id} className="hover:bg-gray-50">
                        <td className="px-4 py-3">
                          {item.product_image ? (
                            <img
                              src={item.product_image}
                              alt={item.product_name}
                              className="w-9 h-9 rounded-lg object-cover border border-gray-200"
                            />
                          ) : (
                            <div className="w-9 h-9 rounded-lg bg-gray-100 flex items-center justify-center text-xs text-gray-400">?</div>
                          )}
                        </td>
                        <td className="px-4 py-3 font-medium text-gray-800">{item.product_name ?? `Product #${item.product_id}`}</td>
                        <td className="px-4 py-3 text-gray-600">{item.quantity}</td>
                        <td className="px-4 py-3 text-gray-700">{formatPrice(item.unit_price)}</td>
                        <td className="px-4 py-3 font-semibold text-gray-900">{formatPrice(item.total_price)}</td>
                      </tr>
                    ))}
                    <tr className="bg-indigo-50 border-t border-indigo-100">
                      <td colSpan={3} />
                      <td className="px-4 py-3 text-xs font-bold text-indigo-700 uppercase">Subtotal</td>
                      <td className="px-4 py-3 font-bold text-indigo-700">{formatPrice(subtotal)}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <hr className="border-gray-100" />

          {/* Section 4 — Order Timeline (status-based; no per-step timestamps from backend) */}
          <section>
            <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-4">Order Timeline</h3>
            <ol className="relative border-l-2 border-indigo-200 ml-2 space-y-4">
              {timelineSteps.map(({ label, reached }, idx) => (
                <li key={idx} className="ml-5 relative">
                  <span className={`absolute -left-[28px] top-0.5 w-5 h-5 rounded-full flex items-center justify-center shadow-sm ${reached ? "bg-indigo-600" : "bg-gray-200"}`}>
                    <CheckCircle className={`w-3 h-3 ${reached ? "text-white" : "text-gray-400"}`} />
                  </span>
                  <p className={`text-sm font-semibold ${reached ? "text-gray-800" : "text-gray-400"}`}>{label}</p>
                  {idx === 0 && (
                    <p className="text-xs text-gray-400 mt-0.5">{fmtDateTime(order.createdAt)}</p>
                  )}
                </li>
              ))}
            </ol>
          </section>
        </div>

        {/* ── FOOTER */}
        <div className="flex justify-end px-6 py-4 border-t border-gray-200 flex-shrink-0">
          <button
            onClick={onClose}
            className="px-5 py-2 rounded-lg border border-gray-300 text-sm font-semibold text-gray-700 hover:bg-gray-50 transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};

// ── MAIN PAGE ─────────────────────────────────────────────────────────────────

const AdminOrders = () => {
  const [orders, setOrders]               = useState([]);
  const [vendorMap, setVendorMap]         = useState({});  // { vendor_id (int) → shop_name }
  const [loading, setLoading]             = useState(true);
  const [error, setError]                 = useState(null);
  const [searchQuery, setSearchQuery]     = useState("");
  const [statusFilter, setStatusFilter]   = useState("All");
  const [selectedOrder, setSelectedOrder] = useState(null);

  // ── Fetch vendor id→name map once so vendor names resolve client-side.
  //    GET /admin/orders returns vendor_id (int) on each OrderItem but no
  //    shop_name at the order level. We call GET /admin/vendors separately
  //    and build a lookup map. Vendor names fall back to "Vendor #{id}" if
  //    the call fails or the vendor isn't in the list.
  const fetchVendorMap = useCallback(async () => {
    try {
      const res = await getAllVendors();
      const vendors = res.data?.vendors ?? [];
      const map = {};
      vendors.forEach(v => { map[v.id] = v.shop_name; });
      setVendorMap(map);
      return map;
    } catch {
      return {};  // non-fatal; vendor column degrades gracefully
    }
  }, []);

  // ── Fetch orders. The backend supports ?status= as a query param, so we
  //    pass it when a status is selected (avoids fetching all records just
  //    to filter client-side). Search (by ID / customer / vendor) has no
  //    backend param and is handled client-side on the fetched page.
  const fetchOrders = useCallback(async (map) => {
    setLoading(true);
    setError(null);
    try {
      const params = { per_page: 100 };
      if (statusFilter !== "All") params.status = statusFilter.toLowerCase();

      const res = await getAllOrders(params);
      const raw = res.data?.orders ?? [];
      setOrders(raw.map(o => normalizeOrder(o, map ?? vendorMap)));
    } catch (err) {
      setError(err?.response?.data?.error ?? "Failed to load orders.");
    } finally {
      setLoading(false);
    }
  }, [statusFilter, vendorMap]);

  // Initial load: fetch vendor map first so names are available immediately.
  useEffect(() => {
    (async () => {
      const map = await fetchVendorMap();
      await fetchOrders(map);
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Re-fetch when status filter changes (uses backend ?status= param).
  useEffect(() => {
    fetchOrders();
  }, [statusFilter]); // eslint-disable-line react-hooks/exhaustive-deps

  // ── Client-side search (no backend search param on /admin/orders)
  const filtered = orders.filter(o => {
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    return (
      o.id.toLowerCase().includes(q) ||
      o.customer.toLowerCase().includes(q) ||
      o.vendor.toLowerCase().includes(q)
    );
  });

  // Stats derived from the fetched (and status-filtered) orders list.
  const countFor = (s) =>
    s === "All" ? orders.length : orders.filter(o => o.status === s.toLowerCase()).length;

  const stats = {
    total:      orders.length,
    pending:    countFor("Pending"),
    processing: countFor("Processing"),
    delivered:  countFor("Delivered"),
    cancelled:  countFor("Cancelled"),
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">All Orders</h1>
        <p className="text-sm text-gray-500 mt-1">Platform-wide order management.</p>
      </div>

      {/* Stats bar */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        {[
          { label: "Total",      count: stats.total,      color: "indigo" },
          { label: "Pending",    count: stats.pending,    color: "orange" },
          { label: "Processing", count: stats.processing, color: "yellow" },
          { label: "Delivered",  count: stats.delivered,  color: "green"  },
          { label: "Cancelled",  count: stats.cancelled,  color: "red"    },
        ].map(({ label, count, color }) => (
          <div key={label} className={`bg-${color}-50 border border-${color}-200 rounded-xl p-4 text-center`}>
            <p className={`text-2xl font-bold text-${color}-700`}>{loading ? "—" : count}</p>
            <p className={`text-xs font-semibold text-${color}-600`}>{label}</p>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3 max-w-2xl">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
          <input
            type="text"
            placeholder="Search by order ID, customer, vendor..."
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-4 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-400 bg-white"
          />
        </div>
        <select
          value={statusFilter}
          onChange={e => setStatusFilter(e.target.value)}
          className="px-3 py-2 text-sm border border-gray-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-indigo-400"
        >
          {STATUSES.map(s => <option key={s}>{s}</option>)}
        </select>
      </div>

      {/* Loading state */}
      {loading && (
        <div className="flex items-center gap-2 text-sm text-gray-500 py-8 justify-center">
          <Loader2 className="w-4 h-4 animate-spin" />
          Loading orders…
        </div>
      )}

      {/* Error state */}
      {!loading && error && (
        <div className="flex items-center gap-2 text-sm text-red-600 bg-red-50 border border-red-200 rounded-xl px-4 py-3">
          <AlertCircle className="w-4 h-4 flex-shrink-0" />
          {error}
        </div>
      )}

      {/* Table */}
      {!loading && !error && (
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          {filtered.length === 0 ? (
            <div className="py-16 text-center text-gray-400">No orders match your filters.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-gray-50 border-b border-gray-200">
                    {["Order ID", "Customer", "Vendor", "Items", "Amount", "Status", "Date", "Actions"].map(h => (
                      <th key={h} className="text-left px-5 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {filtered.map((o, idx) => (
                    <tr key={o.rawId} className={idx % 2 === 0 ? "bg-white" : "bg-gray-50"}>
                      <td className="px-5 py-3.5 font-medium text-indigo-600">{o.id}</td>
                      <td className="px-5 py-3.5 text-gray-700">{o.customer}</td>
                      <td className="px-5 py-3.5 text-gray-500 text-xs">{o.vendor}</td>
                      <td className="px-5 py-3.5 text-gray-700">{o.itemCount}</td>
                      <td className="px-5 py-3.5 font-semibold text-gray-900">{formatPrice(o.amount)}</td>
                      <td className="px-5 py-3.5">
                        <span className={`px-2 py-0.5 rounded-full text-xs font-semibold capitalize ${STATUS_COLORS[o.status] ?? "bg-gray-100 text-gray-600"}`}>
                          {o.status}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-gray-400 text-xs">{o.date}</td>
                      <td className="px-5 py-3.5">
                        <button
                          onClick={() => setSelectedOrder(o)}
                          className="text-xs font-medium text-indigo-600 hover:underline"
                        >
                          View Details
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Order detail modal */}
      {selectedOrder && (
        <OrderDetailModal
          order={selectedOrder}
          onClose={() => setSelectedOrder(null)}
        />
      )}
    </div>
  );
};

export default AdminOrders;
