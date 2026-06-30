import { useState, useEffect } from "react";
import { Download, Edit2, Check, X } from "lucide-react";
import toast from "react-hot-toast";
import { formatPrice } from "../../utils/formatPrice";
import { getCommissions } from "../../api/admin";

const AdminCommissions = () => {
  const [defaultRate, setDefaultRate]   = useState(10);
  const [editingRate, setEditingRate]   = useState(false);
  const [draftRate, setDraftRate]       = useState(10);

  const [loading, setLoading] = useState(true);
  const [commissionData, setCommissionData] = useState([]);
  const [totals, setTotals] = useState({ orders: 0, revenue: 0, commission: 0 });

  useEffect(() => {
    const fetchCommissions = async () => {
      try {
        const response = await getCommissions();
        setCommissionData(response.data.vendors);
        setTotals(response.data.totals);
      } catch (error) {
        console.error("Failed to fetch commissions:", error);
        toast.error("Failed to load commission data.");
      } finally {
        setLoading(false);
      }
    };
    fetchCommissions();
  }, []);

  const saveRate = () => {
    const num = parseFloat(draftRate);
    if (isNaN(num) || num < 0 || num > 100) {
      toast.error("Rate must be between 0 and 100.");
      return;
    }
    setDefaultRate(num);
    setEditingRate(false);
    toast.success(`Commission rate updated to ${num}%`);
  };

  const handleExport = () => {
    const csv = [
      ["Vendor", "Orders", "Revenue (₹)", "Rate (%)", "Commission (₹)"],
      ...commissionData.map(r => [
        r.vendor, r.orders, r.revenue, r.rate, r.commission
      ]),
      ["TOTAL", totals.orders, totals.revenue, defaultRate, totals.commission],
    ].map(row => row.join(",")).join("\n");

    const blob = new Blob([csv], { type: "text/csv" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "commissions.csv";
    a.click();
    toast.success("CSV exported successfully!");
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <p className="text-gray-500">Loading commission data...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Commissions</h1>
        <p className="text-sm text-gray-500 mt-1">Manage platform commission rates and earnings.</p>
      </div>

      {/* Commission Settings Card */}
      <div className="bg-white rounded-xl border border-gray-200 p-6">
        <div className="flex items-start justify-between">
          <div>
            <h2 className="font-semibold text-gray-900 mb-1">Commission Settings</h2>
            <p className="text-sm text-gray-500">Default rate applied to all vendor sales.</p>
          </div>

          {editingRate ? (
            <div className="flex items-center gap-2">
              <input
                type="number" min="0" max="100" value={draftRate}
                onChange={e => setDraftRate(e.target.value)}
                className="w-20 px-3 py-1.5 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-400"
              />
              <span className="text-gray-600 text-sm font-medium">%</span>
              <button onClick={saveRate}
                className="p-1.5 rounded-lg bg-green-100 text-green-700 hover:bg-green-200 transition-colors">
                <Check className="w-4 h-4" />
              </button>
              <button onClick={() => setEditingRate(false)}
                className="p-1.5 rounded-lg bg-red-100 text-red-700 hover:bg-red-200 transition-colors">
                <X className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-3">
              <div className="text-right">
                <p className="text-3xl font-bold text-indigo-600">{defaultRate}%</p>
                <p className="text-xs text-gray-400">Default Commission Rate</p>
              </div>
              <button onClick={() => { setDraftRate(defaultRate); setEditingRate(true); }}
                className="flex items-center gap-2 px-3 py-1.5 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors">
                <Edit2 className="w-3.5 h-3.5" /> Edit Rate
              </button>
            </div>
          )}
        </div>

        <div className="mt-4 pt-4 border-t border-gray-100 grid grid-cols-3 gap-4 text-center">
          <div>
            <p className="text-xl font-bold text-gray-900">{formatPrice(totals.revenue)}</p>
            <p className="text-xs text-gray-500">Total Platform Revenue</p>
          </div>
          <div>
            <p className="text-xl font-bold text-indigo-600">{formatPrice(totals.commission)}</p>
            <p className="text-xs text-gray-500">Total Commission Earned</p>
          </div>
          <div>
            <p className="text-xl font-bold text-gray-900">{totals.orders}</p>
            <p className="text-xs text-gray-500">Total Orders</p>
          </div>
        </div>
      </div>

      {/* Earnings Table */}
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
          <h2 className="font-semibold text-gray-900">Commission Breakdown by Vendor</h2>
          <button onClick={handleExport}
            className="flex items-center gap-2 px-3 py-1.5 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors">
            <Download className="w-3.5 h-3.5" /> Export CSV
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-200">
                {["Vendor", "Orders", "Revenue", "Rate", "Commission Earned"].map(h => (
                  <th key={h} className="text-left px-5 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {commissionData.length === 0 ? (
                <tr>
                  <td colSpan="5" className="px-5 py-8 text-center text-gray-500">
                    No commission data available.
                  </td>
                </tr>
              ) : (
                <>
                  {commissionData.map((row, idx) => (
                    <tr key={row.id} className={idx % 2 === 0 ? "bg-white" : "bg-gray-50"}>
                      <td className="px-5 py-4 font-medium text-gray-900">{row.vendor}</td>
                      <td className="px-5 py-4 text-gray-700">{row.orders}</td>
                      <td className="px-5 py-4 text-gray-700">{formatPrice(row.revenue)}</td>
                      <td className="px-5 py-4">
                        <span className="bg-indigo-100 text-indigo-700 text-xs font-semibold px-2 py-0.5 rounded-full">{row.rate}%</span>
                      </td>
                      <td className="px-5 py-4 font-bold text-indigo-700">{formatPrice(row.commission)}</td>
                    </tr>
                  ))}
                  {/* Total row */}
                  <tr className="bg-indigo-50 border-t-2 border-indigo-200 font-bold">
                    <td className="px-5 py-4 text-indigo-900">TOTAL</td>
                    <td className="px-5 py-4 text-indigo-900">{totals.orders}</td>
                    <td className="px-5 py-4 text-indigo-900">{formatPrice(totals.revenue)}</td>
                    <td className="px-5 py-4 text-indigo-900">-</td>
                    <td className="px-5 py-4 text-indigo-900">{formatPrice(totals.commission)}</td>
                  </tr>
                </>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default AdminCommissions;
