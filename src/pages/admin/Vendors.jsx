// ─────────────────────────────────────────────────────────────────────────────
// src/pages/admin/Vendors.jsx
//
// PURPOSE:
//   Admin — full vendor management list. Wired to real APIs.
//
// DATA FLOW:
//   On mount:
//     GET /admin/vendors  via getAllVendors()
//     Returns paginated { vendors: [...], total, page, per_page, total_pages }
//     Each vendor: { id, user_id, shop_name, owner_username, owner_email,
//                    status, category, commission_rate, created_at, ... }
//
//   Approve (pending vendors only):
//     PUT /admin/vendors/:id/approve  via approveVendor(id)
//     On success → update vendor's status in local state to 'approved'
//
//   Reject modal (pending vendors):
//     PUT /admin/vendors/:id/reject   via rejectVendor(id, reason)
//     On success → update vendor's status in local state to 'rejected'
//
//   Reconsider (rejected vendors):
//     Calls approveVendor(id) — same endpoint, works from any status.
//     On success → update vendor's status to 'approved'
//
//   Suspend (approved vendors):
//     ⚠️  NO backend endpoint exists. Button is intentionally omitted.
//     If needed, add PUT /admin/vendors/:id/suspend to routes/admin.py first.
//
// FILTERS:
//   Tab filter (All/Pending/Approved/Rejected) — client-side on loaded data.
//   Search bar (shop name or owner username) — client-side.
//
// FIELD MAP (getAllVendors response → table):
//   v.shop_name      → Shop Name
//   v.owner_username → Owner
//   v.owner_email    → Email
//   v.status         → Status badge
//   v.created_at     → Applied (first 10 chars = YYYY-MM-DD)
//   NOTE: products count and revenue are NOT returned by this endpoint.
//         See /admin/commissions (Commissions page) for revenue data.
// ─────────────────────────────────────────────────────────────────────────────

import { useState, useEffect, useCallback } from "react";
import { Search, CheckCircle, XCircle, RefreshCw, AlertCircle, Loader2 } from "lucide-react";
import toast from "react-hot-toast";

import { getAllVendors, approveVendor, rejectVendor } from "../../api/admin";


// ── CONSTANTS ─────────────────────────────────────────────────────────────────

const TABS = [
  { key: "pending",  label: "Pending",  color: "orange" },
  { key: "approved", label: "Approved", color: "green"  },
  { key: "rejected", label: "Rejected", color: "red"    },
  { key: "all",      label: "All",      color: "gray"   },
];

const STATUS_STYLES = {
  approved: "bg-green-100 text-green-700",
  pending:  "bg-orange-100 text-orange-700",
  rejected: "bg-red-100 text-red-700",
};


// ── SKELETON ROW ──────────────────────────────────────────────────────────────
const SkeletonRow = () => (
  <tr className="animate-pulse">
    {[60, 120, 100, 160, 80, 80, 120].map((w, i) => (
      <td key={i} className="px-5 py-4">
        <div className={`h-3.5 bg-gray-200 rounded`} style={{ width: w }} />
      </td>
    ))}
  </tr>
);


// ── MAIN COMPONENT ────────────────────────────────────────────────────────────

const AdminVendors = () => {
  const [vendors,      setVendors]      = useState([]);
  const [loading,      setLoading]      = useState(true);
  const [error,        setError]        = useState(null);
  const [activeTab,    setActiveTab]    = useState("pending");
  const [searchQuery,  setSearchQuery]  = useState("");

  // Reject modal state
  const [rejectModal,  setRejectModal]  = useState(null);  // vendor being rejected
  const [rejectReason, setRejectReason] = useState("");
  const [rejectSaving, setRejectSaving] = useState(false);

  // Per-vendor action spinner: { [vendorId]: true }
  const [actionLoading, setActionLoading] = useState({});


  // ── Fetch all vendors ──────────────────────────────────────────────────────
  const fetchVendors = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      // per_page=100 to get all vendors in one shot (unlikely to exceed 100 on this platform)
      const res = await getAllVendors();
      setVendors(res.data.vendors ?? []);
    } catch (err) {
      setError("Could not load vendors. Please try again.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchVendors(); }, [fetchVendors]);


  // ── Approve ────────────────────────────────────────────────────────────────
  const handleApprove = async (id, shopName) => {
    setActionLoading((prev) => ({ ...prev, [id]: true }));
    try {
      await approveVendor(id);
      // Update status in local state — no page reload
      setVendors((prev) =>
        prev.map((v) => v.id === id ? { ...v, status: "approved", rejection_reason: null } : v)
      );
      toast.success(`"${shopName}" approved! ✅`);
    } catch (err) {
      const msg = err?.response?.data?.error ?? "Failed to approve vendor.";
      toast.error(msg);
    } finally {
      setActionLoading((prev) => ({ ...prev, [id]: false }));
    }
  };


  // ── Open reject modal ──────────────────────────────────────────────────────
  const openRejectModal = (vendor) => {
    setRejectModal(vendor);
    setRejectReason("");
  };


  // ── Confirm reject (called from modal) ────────────────────────────────────
  const confirmReject = async () => {
    if (!rejectModal) return;
    const { id, shop_name } = rejectModal;

    setRejectSaving(true);
    try {
      await rejectVendor(id, rejectReason.trim());
      setVendors((prev) =>
        prev.map((v) => v.id === id
          ? { ...v, status: "rejected", rejection_reason: rejectReason.trim() || null }
          : v
        )
      );
      toast.error(`"${shop_name}" rejected.`);
      setRejectModal(null);
    } catch (err) {
      const msg = err?.response?.data?.error ?? "Failed to reject vendor.";
      toast.error(msg);
    } finally {
      setRejectSaving(false);
    }
  };


  // ── Client-side filter ─────────────────────────────────────────────────────
  const tabFiltered = activeTab === "all"
    ? vendors
    : vendors.filter((v) => v.status === activeTab);

  const q = searchQuery.toLowerCase();
  const filtered = q
    ? tabFiltered.filter(
        (v) =>
          (v.shop_name      ?? "").toLowerCase().includes(q) ||
          (v.owner_username ?? "").toLowerCase().includes(q)
      )
    : tabFiltered;

  const countFor = (key) =>
    key === "all" ? vendors.length : vendors.filter((v) => v.status === key).length;


  // ── RENDER ─────────────────────────────────────────────────────────────────
  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Vendor Management</h1>
        <p className="text-sm text-gray-500 mt-1">Review and manage all vendor applications.</p>
      </div>

      {/* Error banner */}
      {!loading && error && (
        <div className="bg-red-50 border border-red-200 rounded-xl px-5 py-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 text-sm text-red-700">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            {error}
          </div>
          <button
            onClick={fetchVendors}
            className="flex items-center gap-1.5 text-xs font-medium text-red-600 hover:underline flex-shrink-0"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Retry
          </button>
        </div>
      )}

      {/* Tabs */}
      <div className="flex items-center gap-1 border-b border-gray-200">
        {TABS.map(({ key, label, color }) => {
          const count = countFor(key);
          return (
            <button
              key={key}
              onClick={() => { setActiveTab(key); setSearchQuery(""); }}
              className={`flex items-center gap-2 px-4 py-3 text-sm font-medium border-b-2 -mb-px transition-colors ${
                activeTab === key
                  ? "border-indigo-600 text-indigo-600"
                  : "border-transparent text-gray-500 hover:text-gray-900"
              }`}
            >
              {label}
              {!loading && count > 0 && (
                <span className={`text-xs font-bold px-1.5 py-0.5 rounded-full bg-${color}-100 text-${color}-700`}>
                  {count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Search */}
      <div className="relative max-w-sm">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search by shop or owner name..."
          className="w-full pl-9 pr-4 py-2 text-sm border border-gray-300 rounded-lg
                     focus:outline-none focus:ring-2 focus:ring-indigo-400 bg-white"
        />
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-200">
                {["#", "Shop Name", "Owner", "Email", "Category", "Status", "Applied", "Actions"].map((h) => (
                  <th key={h} className="text-left px-5 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {loading ? (
                [1, 2, 3, 4].map((n) => <SkeletonRow key={n} />)
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-16 text-center text-gray-400 text-sm">
                    No vendors found.
                  </td>
                </tr>
              ) : (
                filtered.map((v, idx) => {
                  const busy = actionLoading[v.id];
                  const appliedDate = v.created_at ? v.created_at.slice(0, 10) : "—";

                  return (
                    <tr key={v.id} className={idx % 2 === 0 ? "bg-white" : "bg-gray-50"}>
                      <td className="px-5 py-4 text-gray-400 text-xs">#{v.id}</td>
                      <td className="px-5 py-4 font-semibold text-gray-900">{v.shop_name}</td>
                      <td className="px-5 py-4 text-gray-700">{v.owner_username ?? "—"}</td>
                      <td className="px-5 py-4 text-gray-500 text-xs">{v.owner_email ?? "—"}</td>
                      <td className="px-5 py-4 text-gray-500 text-xs">{v.category ?? "—"}</td>

                      {/* Status badge */}
                      <td className="px-5 py-4">
                        <span className={`px-2 py-0.5 rounded-full text-xs font-semibold capitalize ${
                          STATUS_STYLES[v.status] ?? "bg-gray-100 text-gray-600"
                        }`}>
                          {v.status}
                        </span>
                        {/* Show rejection reason as tooltip-style sub-text */}
                        {v.status === "rejected" && v.rejection_reason && (
                          <p className="text-xs text-red-400 mt-0.5 max-w-[140px] truncate" title={v.rejection_reason}>
                            {v.rejection_reason}
                          </p>
                        )}
                      </td>

                      <td className="px-5 py-4 text-gray-500 text-xs whitespace-nowrap">{appliedDate}</td>

                      {/* Action buttons */}
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-2 flex-wrap">

                          {/* PENDING → Approve + Reject */}
                          {v.status === "pending" && (
                            <>
                              <button
                                onClick={() => handleApprove(v.id, v.shop_name)}
                                disabled={busy}
                                className="flex items-center gap-1 text-xs font-semibold text-green-600 border border-green-400
                                           rounded px-2.5 py-1 hover:bg-green-50 transition-colors disabled:opacity-50"
                              >
                                {busy
                                  ? <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                  : <CheckCircle className="w-3.5 h-3.5" />
                                }
                                {busy ? "…" : "Approve"}
                              </button>
                              <button
                                onClick={() => openRejectModal(v)}
                                disabled={busy}
                                className="flex items-center gap-1 text-xs font-semibold text-red-600 border border-red-400
                                           rounded px-2.5 py-1 hover:bg-red-50 transition-colors disabled:opacity-50"
                              >
                                <XCircle className="w-3.5 h-3.5" /> Reject
                              </button>
                            </>
                          )}

                          {/* APPROVED → status badge only (no Suspend — no backend endpoint) */}
                          {v.status === "approved" && (
                            <span className="text-xs text-gray-400 italic">No actions</span>
                          )}

                          {/* REJECTED → Reconsider (calls approveVendor) */}
                          {v.status === "rejected" && (
                            <button
                              onClick={() => handleApprove(v.id, v.shop_name)}
                              disabled={busy}
                              className="flex items-center gap-1 text-xs font-semibold text-green-600 border border-green-400
                                         rounded px-2.5 py-1 hover:bg-green-50 transition-colors disabled:opacity-50"
                            >
                              {busy
                                ? <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                : <CheckCircle className="w-3.5 h-3.5" />
                              }
                              {busy ? "…" : "Reconsider"}
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ── REJECT MODAL ───────────────────────────────────────────────────── */}
      {rejectModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md p-6">
            <h3 className="text-lg font-bold text-gray-900 mb-2">Reject Vendor</h3>
            <p className="text-sm text-gray-600 mb-4">
              You are about to reject{" "}
              <span className="font-semibold">"{rejectModal.shop_name}"</span>.
              Please provide a reason (optional).
            </p>
            <textarea
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              rows={3}
              placeholder="Reason for rejection..."
              className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg
                         focus:outline-none focus:ring-2 focus:ring-red-400 resize-none mb-4"
            />
            <div className="flex gap-3 justify-end">
              <button
                onClick={() => setRejectModal(null)}
                disabled={rejectSaving}
                className="px-4 py-2 text-sm font-semibold text-gray-700 border border-gray-300
                           rounded-lg hover:bg-gray-50 transition-colors disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                onClick={confirmReject}
                disabled={rejectSaving}
                className="px-4 py-2 text-sm font-semibold text-white bg-red-600
                           rounded-lg hover:bg-red-700 transition-colors disabled:opacity-60
                           flex items-center gap-2"
              >
                {rejectSaving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                {rejectSaving ? "Rejecting…" : "Confirm Reject"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminVendors;
