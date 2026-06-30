import { useState, useEffect } from "react";
import toast from "react-hot-toast";
import { formatPrice } from "../../utils/formatPrice";
import { getVendorOrders, updateOrderStatus } from "../../api/orders";

const STATUS_TABS = ["All", "Pending", "Processing", "Shipped", "Delivered"];

const STATUS_COLORS = {
  delivered:  "bg-green-100 text-green-700",
  shipped:    "bg-blue-100 text-blue-700",
  processing: "bg-yellow-100 text-yellow-700",
  pending:    "bg-orange-100 text-orange-700",
  cancelled:  "bg-red-100 text-red-700",
};

const NEXT_STATUSES = {
  pending:    ["processing", "shipped", "delivered"],
  processing: ["shipped", "delivered"],
  shipped:    ["delivered"],
  delivered:  [],
};

const VendorOrders = () => {
  const [orders, setOrders]       = useState([]);
  const [activeTab, setActiveTab] = useState("All");
  const [loading, setLoading]     = useState(true);

  useEffect(() => {
    const fetchOrders = async () => {
      try {
        const res = await getVendorOrders();
        setOrders(res.data.orders || []);
      } catch (err) {
        toast.error("Failed to load orders");
      } finally {
        setLoading(false);
      }
    };
    fetchOrders();
  }, []);

  const handleStatusUpdate = async (orderId, newStatus) => {
    try {
      await updateOrderStatus(orderId, newStatus);
      setOrders(prev => prev.map(o => o.id === orderId ? { ...o, status: newStatus } : o));
      toast.success(`Order ${orderId} updated to "${newStatus}".`);
    } catch (err) {
      toast.error(err?.response?.data?.error || "Failed to update order status");
    }
  };

  const filtered = activeTab === "All"
    ? orders
    : orders.filter(o => o.status === activeTab.toLowerCase());

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">My Orders</h1>
        <p className="text-sm text-gray-500 mt-1">Manage and update your order statuses.</p>
      </div>

      {/* Status filter tabs */}
      <div className="flex items-center gap-1 border-b border-gray-200">
        {STATUS_TABS.map(tab => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`px-4 py-3 text-sm font-medium border-b-2 -mb-px transition-colors ${
              activeTab === tab
                ? "border-indigo-600 text-indigo-600"
                : "border-transparent text-gray-500 hover:text-gray-900"
            }`}
          >
            {tab}
            {tab !== "All" && (
              <span className="ml-1.5 text-xs bg-gray-100 text-gray-600 px-1.5 py-0.5 rounded-full">
                {orders.filter(o => o.status === tab.toLowerCase()).length}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        {loading ? (
          <div className="py-16 text-center text-gray-400">Loading orders...</div>
        ) : filtered.length === 0 ? (
          <div className="py-16 text-center text-gray-400">No orders in this category.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gray-50 border-b border-gray-200">
                  {["Order ID", "Customer", "Items", "Amount", "Status", "Date", "Action"].map(h => (
                    <th key={h} className="text-left px-5 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filtered.map((order, idx) => (
                  <tr key={order.id} className={idx % 2 === 0 ? "bg-white" : "bg-gray-50"}>
                    <td className="px-5 py-3.5 font-medium text-indigo-600">{order.id}</td>
                    <td className="px-5 py-3.5 text-gray-700">{order.customer}</td>
                    <td className="px-5 py-3.5 text-gray-700">{order.items}</td>
                    <td className="px-5 py-3.5 font-semibold text-gray-900">{formatPrice(order.amount)}</td>
                    <td className="px-5 py-3.5">
                      <span className={`px-2 py-0.5 rounded-full text-xs font-semibold capitalize ${STATUS_COLORS[order.status] ?? "bg-gray-100 text-gray-600"}`}>
                        {order.status}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-gray-500 text-xs">{order.date}</td>
                    <td className="px-5 py-3.5">
                      {NEXT_STATUSES[order.status]?.length > 0 ? (
                        <select
                          value=""
                          onChange={e => e.target.value && handleStatusUpdate(order.id, e.target.value)}
                          className="text-xs border border-indigo-300 rounded-lg px-2 py-1.5 bg-white text-indigo-700 font-medium focus:outline-none focus:ring-2 focus:ring-indigo-400 cursor-pointer"
                        >
                          <option value="">Update Status ▼</option>
                          {NEXT_STATUSES[order.status].map(s => (
                            <option key={s} value={s} className="capitalize">{s.charAt(0).toUpperCase() + s.slice(1)}</option>
                          ))}
                        </select>
                      ) : (
                        <span className="text-xs text-gray-400 italic">
                          {order.status === "cancelled" ? "Cancelled" : "Completed"}
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default VendorOrders;
