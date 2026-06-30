// ─────────────────────────────────────────────────────────────────────────────
// src/pages/vendor/Profile.jsx
//
// PURPOSE:
//   Vendor profile page — wired to real APIs.
//
// DATA FLOW:
//   On mount:
//     • GET /vendors/status  → vendor_profile (shop + bank fields)
//     • GET /vendor/stats    → quick stats (totalProducts, totalOrders, etc.)
//     • authStore            → user (username, email, phone) for Personal Info tab
//
//   On Shop Info save:
//     PUT /vendors/me  { shop_name, shop_description, category }
//     On success → update local vendorProfile state, show green banner
//
//   On Bank Details save:
//     PUT /vendors/me  { bank_account_holder, bank_name, bank_account_number, bank_ifsc }
//     On success → update local vendorProfile state, show green banner
//
//   On Personal Info save:
//     PUT /auth/me  { username, phone }
//     On success → call authStore.updateUser() to persist the change,
//                  show green banner
//     Email is read-only — displayed but not submitted (same as customer Profile).
//
// FIELD MAP (vendor_profile.to_dict() → form fields):
//   shop_name           → shopForm.shop_name
//   shop_description    → shopForm.shop_description
//   category            → shopForm.category
//   bank_account_holder → bankForm.bank_account_holder
//   bank_name           → bankForm.bank_name
//   bank_account_number → bankForm.bank_account_number
//   bank_ifsc           → bankForm.bank_ifsc
//   status              → left card badge
//   created_at          → left card "Member since"
// ─────────────────────────────────────────────────────────────────────────────

import { useState, useEffect } from "react";
import {
  Store, User, CreditCard, Edit2, CheckCircle,
  Star, Package, ShoppingBag, DollarSign,
  AlertCircle, Loader2, Lock, Phone, Mail,
} from "lucide-react";
import toast from "react-hot-toast";

import { formatPrice }         from "../../utils/formatPrice";
import useAuthStore             from "../../stores/authStore";
import { getVendorStatus, updateVendorProfile } from "../../api/vendors";
import { getVendorStats }       from "../../api/vendors";
import { updateProfile }        from "../../api/auth";


// ── TABS ──────────────────────────────────────────────────────────────────────
const TABS = [
  { id: "shop",     label: "Shop Information", icon: Store      },
  { id: "personal", label: "Personal Info",    icon: User       },
  { id: "bank",     label: "Bank Details",     icon: CreditCard },
];

// ── STATUS BADGE CONFIG ───────────────────────────────────────────────────────
const STATUS_CONFIG = {
  approved: { label: "Approved Vendor",    cls: "bg-green-100  text-green-700"  },
  pending:  { label: "Pending Approval",   cls: "bg-amber-100  text-amber-700"  },
  rejected: { label: "Application Rejected", cls: "bg-red-100 text-red-700"    },
};

// ── FEEDBACK BANNER ───────────────────────────────────────────────────────────
const FeedbackBanner = ({ type, message }) => {
  if (!message) return null;
  const isSuccess = type === "success";
  return (
    <div className={`flex items-start gap-2.5 rounded-lg px-4 py-3 text-sm border mb-4 ${
      isSuccess
        ? "bg-green-50 border-green-200 text-green-800"
        : "bg-red-50 border-red-200 text-red-700"
    }`}>
      {isSuccess
        ? <CheckCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
        : <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
      }
      <span>{message}</span>
    </div>
  );
};

// ── CONTROLLED INPUT FIELD ────────────────────────────────────────────────────
const Field = ({ label, value, onChange, name, type = "text", placeholder = "" }) => (
  <div className="flex flex-col gap-1">
    <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
      {label}
    </label>
    <input
      type={type}
      name={name}
      value={value}
      onChange={onChange}
      placeholder={placeholder}
      className="px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none
                 focus:ring-2 focus:ring-indigo-400 bg-white"
    />
  </div>
);

// ── READ-ONLY FIELD ───────────────────────────────────────────────────────────
const ReadOnlyField = ({ label, value, hint, icon: Icon }) => (
  <div className="flex flex-col gap-1">
    <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide flex items-center gap-1">
      {label} <Lock className="w-3 h-3 text-gray-300" />
    </label>
    <div className="relative">
      {Icon && (
        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none">
          <Icon className="w-4 h-4" />
        </span>
      )}
      <input
        type="text"
        value={value || ""}
        disabled
        readOnly
        className={`w-full py-2 text-sm border border-gray-200 rounded-lg
                    bg-gray-50 text-gray-400 cursor-not-allowed opacity-80
                    ${Icon ? "pl-9 pr-3" : "px-3"}`}
      />
    </div>
    {hint && <p className="text-xs text-gray-400">{hint}</p>}
  </div>
);

// ── SAVE BUTTON ───────────────────────────────────────────────────────────────
const SaveBtn = ({ saving, icon: Icon, label }) => (
  <button
    type="submit"
    disabled={saving}
    className="inline-flex items-center gap-2 bg-indigo-600 text-white px-5 py-2
               rounded-lg text-sm font-semibold hover:bg-indigo-700 transition-colors
               disabled:opacity-60"
  >
    {saving
      ? <><Loader2 className="w-3.5 h-3.5 animate-spin" /> Saving…</>
      : <><Icon className="w-3.5 h-3.5" /> {label}</>
    }
  </button>
);


// ─────────────────────────────────────────────────────────────────────────────
// SHOP INFO TAB
// ─────────────────────────────────────────────────────────────────────────────

const ShopInfoTab = ({ vendorProfile, onSaved }) => {
  const [form, setForm] = useState({
    shop_name:        vendorProfile?.shop_name        ?? "",
    shop_description: vendorProfile?.shop_description ?? "",
    category:         vendorProfile?.category         ?? "",
  });
  const [saving,   setSaving]   = useState(false);
  const [feedback, setFeedback] = useState({ type: null, msg: "" });

  // Sync if parent data loads late
  useEffect(() => {
    setForm({
      shop_name:        vendorProfile?.shop_name        ?? "",
      shop_description: vendorProfile?.shop_description ?? "",
      category:         vendorProfile?.category         ?? "",
    });
  }, [vendorProfile]);

  const handleChange = (e) => {
    setForm((p) => ({ ...p, [e.target.name]: e.target.value }));
    setFeedback({ type: null, msg: "" });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.shop_name.trim()) {
      setFeedback({ type: "error", msg: "Shop name cannot be empty." });
      return;
    }
    setSaving(true);
    setFeedback({ type: null, msg: "" });
    try {
      const res = await updateVendorProfile({
        shop_name:        form.shop_name.trim(),
        shop_description: form.shop_description.trim() || null,
        category:         form.category.trim()         || null,
      });
      onSaved(res.data);
      setFeedback({ type: "success", msg: "Shop information updated successfully!" });
    } catch (err) {
      const msg = err?.response?.data?.error ?? "Failed to save. Please try again.";
      setFeedback({ type: "error", msg });
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5" noValidate>
      <div>
        <h3 className="text-base font-semibold text-gray-900 mb-1">Shop Information</h3>
        <p className="text-xs text-gray-400">Update your shop details visible to customers.</p>
      </div>

      <FeedbackBanner type={feedback.type} message={feedback.msg} />

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Field
          label="Shop Name *"
          name="shop_name"
          value={form.shop_name}
          onChange={handleChange}
          placeholder="Your shop name"
        />
        <Field
          label="Category"
          name="category"
          value={form.category}
          onChange={handleChange}
          placeholder="e.g. Electronics, Fashion"
        />
      </div>

      <div className="flex flex-col gap-1">
        <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
          Shop Description
        </label>
        <textarea
          name="shop_description"
          value={form.shop_description}
          onChange={handleChange}
          rows={3}
          placeholder="Describe your shop to customers..."
          className="px-3 py-2 text-sm border border-gray-300 rounded-lg
                     focus:outline-none focus:ring-2 focus:ring-indigo-400 bg-white resize-none"
        />
      </div>

      <SaveBtn saving={saving} icon={Edit2} label="Save Shop Info" />
    </form>
  );
};


// ─────────────────────────────────────────────────────────────────────────────
// PERSONAL INFO TAB
// ─────────────────────────────────────────────────────────────────────────────

const PersonalInfoTab = () => {
  const user       = useAuthStore((s) => s.user);
  const updateUser = useAuthStore((s) => s.updateUser);

  const [form, setForm] = useState({
    username: user?.username ?? "",
    phone:    user?.phone    ?? "",
  });
  const [saving,   setSaving]   = useState(false);
  const [feedback, setFeedback] = useState({ type: null, msg: "" });

  const handleChange = (e) => {
    setForm((p) => ({ ...p, [e.target.name]: e.target.value }));
    setFeedback({ type: null, msg: "" });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const username = form.username.trim();
    const phone    = form.phone.trim();

    if (username.length < 2) {
      setFeedback({ type: "error", msg: "Username must be at least 2 characters." });
      return;
    }
    if (phone && !/^\d{10}$/.test(phone)) {
      setFeedback({ type: "error", msg: "Phone must be exactly 10 digits, or leave blank." });
      return;
    }

    setSaving(true);
    setFeedback({ type: null, msg: "" });
    try {
      const res = await updateProfile({ username, phone: phone || null });
      // response.data = { user: { ...updatedUser } }
      updateUser(res.data.user);
      setFeedback({ type: "success", msg: "Personal info updated successfully!" });
    } catch (err) {
      const msg = err?.response?.data?.error ?? "Failed to save. Please try again.";
      setFeedback({ type: "error", msg });
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5" noValidate>
      <div>
        <h3 className="text-base font-semibold text-gray-900 mb-1">Personal Information</h3>
        <p className="text-xs text-gray-400">Your personal account details.</p>
      </div>

      <FeedbackBanner type={feedback.type} message={feedback.msg} />

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Field
          label="Username"
          name="username"
          value={form.username}
          onChange={handleChange}
          placeholder="Your display name"
        />
        <Field
          label="Phone"
          name="phone"
          value={form.phone}
          onChange={handleChange}
          type="tel"
          placeholder="10-digit mobile (optional)"
        />
      </div>

      {/* Email — read-only, cannot be changed via this form */}
      <ReadOnlyField
        label="Email address"
        value={user?.email}
        icon={Mail}
        hint="Email cannot be changed here. Contact support if needed."
      />

      <SaveBtn saving={saving} icon={User} label="Update Profile" />
    </form>
  );
};


// ─────────────────────────────────────────────────────────────────────────────
// BANK DETAILS TAB
// ─────────────────────────────────────────────────────────────────────────────

const BankDetailsTab = ({ vendorProfile, onSaved }) => {
  const [form, setForm] = useState({
    bank_account_holder: vendorProfile?.bank_account_holder ?? "",
    bank_name:           vendorProfile?.bank_name           ?? "",
    bank_account_number: vendorProfile?.bank_account_number ?? "",
    bank_ifsc:           vendorProfile?.bank_ifsc           ?? "",
  });
  const [saving,   setSaving]   = useState(false);
  const [feedback, setFeedback] = useState({ type: null, msg: "" });

  // Sync if parent data loads late
  useEffect(() => {
    setForm({
      bank_account_holder: vendorProfile?.bank_account_holder ?? "",
      bank_name:           vendorProfile?.bank_name           ?? "",
      bank_account_number: vendorProfile?.bank_account_number ?? "",
      bank_ifsc:           vendorProfile?.bank_ifsc           ?? "",
    });
  }, [vendorProfile]);

  const handleChange = (e) => {
    setForm((p) => ({ ...p, [e.target.name]: e.target.value }));
    setFeedback({ type: null, msg: "" });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setFeedback({ type: null, msg: "" });
    try {
      const res = await updateVendorProfile({
        bank_account_holder: form.bank_account_holder.trim() || null,
        bank_name:           form.bank_name.trim()           || null,
        bank_account_number: form.bank_account_number.trim() || null,
        bank_ifsc:           form.bank_ifsc.trim()           || null,
      });
      onSaved(res.data);
      setFeedback({ type: "success", msg: "Bank details updated successfully!" });
    } catch (err) {
      const msg = err?.response?.data?.error ?? "Failed to save. Please try again.";
      setFeedback({ type: "error", msg });
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5" noValidate>
      <div>
        <h3 className="text-base font-semibold text-gray-900 mb-1">Bank Details</h3>
        <p className="text-xs text-gray-400">Used for commission payouts from MarketHub.</p>
      </div>

      <FeedbackBanner type={feedback.type} message={feedback.msg} />

      {/* Info banner */}
      <div className="flex items-start gap-2.5 bg-amber-50 border border-amber-200 rounded-lg px-4 py-3">
        <AlertCircle className="w-4 h-4 text-amber-600 mt-0.5 flex-shrink-0" />
        <p className="text-xs text-amber-700">
          Bank details are used for commission payouts. Please ensure they are accurate.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Field
          label="Account Holder Name"
          name="bank_account_holder"
          value={form.bank_account_holder}
          onChange={handleChange}
          placeholder="Full name on bank account"
        />
        <Field
          label="Bank Name"
          name="bank_name"
          value={form.bank_name}
          onChange={handleChange}
          placeholder="e.g. HDFC Bank"
        />
        <Field
          label="Account Number"
          name="bank_account_number"
          value={form.bank_account_number}
          onChange={handleChange}
          placeholder="Your account number"
        />
        <Field
          label="IFSC Code"
          name="bank_ifsc"
          value={form.bank_ifsc}
          onChange={handleChange}
          placeholder="e.g. HDFC0001234"
        />
      </div>

      <SaveBtn saving={saving} icon={CreditCard} label="Update Bank Details" />
    </form>
  );
};


// ─────────────────────────────────────────────────────────────────────────────
// MAIN PAGE
// ─────────────────────────────────────────────────────────────────────────────

const VendorProfile = () => {
  const user = useAuthStore((s) => s.user);

  const [activeTab,      setActiveTab]      = useState("shop");
  const [vendorProfile,  setVendorProfile]  = useState(null);
  const [stats,          setStats]          = useState(null);
  const [profileLoading, setProfileLoading] = useState(true);
  const [statsLoading,   setStatsLoading]   = useState(true);

  // ── Fetch vendor profile on mount ─────────────────────────────────────────
  useEffect(() => {
    const load = async () => {
      try {
        const res = await getVendorStatus();
        setVendorProfile(res.data.vendor_profile ?? null);
      } catch (err) {
        toast.error("Failed to load vendor profile.");
      } finally {
        setProfileLoading(false);
      }
    };
    load();
  }, []);

  // ── Fetch stats on mount ──────────────────────────────────────────────────
  useEffect(() => {
    const load = async () => {
      try {
        const res = await getVendorStats();
        setStats(res.data);
      } catch {
        // stats are non-critical — fail silently, show dashes
      } finally {
        setStatsLoading(false);
      }
    };
    load();
  }, []);

  // Called by Shop Info and Bank Details tabs after a successful PUT
  const handleVendorSaved = (updatedProfile) => {
    setVendorProfile(updatedProfile);
  };

  // ── Avatar initials from shop name ────────────────────────────────────────
  const shopName = vendorProfile?.shop_name ?? user?.username ?? "V";
  const initials = shopName
    .split(" ")
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const statusCfg = STATUS_CONFIG[vendorProfile?.status] ?? STATUS_CONFIG.pending;

  // ── Member since ──────────────────────────────────────────────────────────
  const memberSince = vendorProfile?.created_at
    ? new Date(vendorProfile.created_at).toLocaleDateString("en-IN", {
        month: "long", year: "numeric",
      })
    : "—";

  // ── Quick stats rows ──────────────────────────────────────────────────────
  const statRows = [
    {
      icon: Package,     label: "Total Products",
      value: statsLoading ? "…" : (stats?.totalProducts ?? "—"),
      color: "indigo",
    },
    {
      icon: ShoppingBag, label: "Total Orders",
      value: statsLoading ? "…" : (stats?.totalOrders ?? "—"),
      color: "green",
    },
    {
      icon: DollarSign,  label: "Monthly Revenue",
      value: statsLoading ? "…" : (stats != null ? formatPrice(stats.monthlyRevenue) : "—"),
      color: "amber",
    },
    {
      icon: Star,        label: "Pending Orders",
      value: statsLoading ? "…" : (stats?.pendingOrders ?? "—"),
      color: "yellow",
    },
  ];

  const renderTab = () => {
    if (profileLoading) {
      return (
        <div className="animate-pulse space-y-4">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="h-9 bg-gray-200 rounded-lg w-full" />
          ))}
        </div>
      );
    }
    if (activeTab === "shop")
      return <ShopInfoTab vendorProfile={vendorProfile} onSaved={handleVendorSaved} />;
    if (activeTab === "personal")
      return <PersonalInfoTab />;
    if (activeTab === "bank")
      return <BankDetailsTab vendorProfile={vendorProfile} onSaved={handleVendorSaved} />;
    return null;
  };

  return (
    <div className="space-y-6">
      {/* Page heading */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">My Profile</h1>
        <p className="text-sm text-gray-500 mt-1">Manage your shop and personal information.</p>
      </div>

      {/* Two-column layout */}
      <div className="flex flex-col lg:flex-row gap-6 items-start">

        {/* ── LEFT COLUMN (40%) ──────────────────────────────────────────────── */}
        <div className="w-full lg:w-[40%] flex flex-col gap-5">

          {/* Shop card */}
          <div className="bg-white rounded-xl border border-gray-200 p-6 flex flex-col items-center text-center gap-4">
            {/* Circle avatar with initials */}
            <div className="w-20 h-20 rounded-full bg-indigo-600 flex items-center justify-center flex-shrink-0">
              <span className="text-2xl font-bold text-white">{initials}</span>
            </div>

            {/* Shop name */}
            <div className="space-y-1">
              {profileLoading
                ? <div className="h-5 bg-gray-200 rounded animate-pulse w-32 mx-auto" />
                : <h2 className="text-xl font-bold text-gray-900">{shopName}</h2>
              }
              {/* Status badge */}
              {!profileLoading && (
                <span className={`inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-0.5 rounded-full ${statusCfg.cls}`}>
                  <CheckCircle className="w-3 h-3" />
                  {statusCfg.label}
                </span>
              )}
            </div>

            {/* Member since */}
            <p className="text-xs text-gray-400">
              {profileLoading ? "Loading…" : `Member since: ${memberSince}`}
            </p>

            {/* Jump to shop info tab */}
            <button
              onClick={() => setActiveTab("shop")}
              className="inline-flex items-center gap-2 border border-indigo-500 text-indigo-600 px-4 py-1.5 rounded-lg text-sm font-semibold hover:bg-indigo-50 transition-colors"
            >
              <Edit2 className="w-3.5 h-3.5" />
              Edit Shop Info
            </button>
          </div>

          {/* Quick stats */}
          <div className="bg-white rounded-xl border border-gray-200 p-5 space-y-1">
            <h3 className="text-sm font-semibold text-gray-700 mb-3">Quick Stats</h3>
            {statRows.map(({ icon: Icon, label, value, color }) => (
              <div
                key={label}
                className="flex items-center justify-between py-2.5 border-b border-gray-100 last:border-0"
              >
                <div className="flex items-center gap-2.5">
                  <div className={`w-7 h-7 rounded-md flex items-center justify-center bg-${color}-100 text-${color}-600`}>
                    <Icon className="w-3.5 h-3.5" />
                  </div>
                  <span className="text-sm text-gray-600">{label}</span>
                </div>
                <span className="text-sm font-bold text-gray-900">{value}</span>
              </div>
            ))}
          </div>
        </div>

        {/* ── RIGHT COLUMN (60%) ─────────────────────────────────────────────── */}
        <div className="w-full lg:w-[60%] bg-white rounded-xl border border-gray-200 overflow-hidden">

          {/* Tab bar */}
          <div className="flex border-b border-gray-200 overflow-x-auto">
            {TABS.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                onClick={() => setActiveTab(id)}
                className={`flex items-center gap-2 px-5 py-3.5 text-sm font-medium whitespace-nowrap transition-colors border-b-2 ${
                  activeTab === id
                    ? "border-indigo-600 text-indigo-600 bg-indigo-50/50"
                    : "border-transparent text-gray-500 hover:text-gray-800 hover:bg-gray-50"
                }`}
              >
                <Icon className="w-4 h-4" />
                {label}
              </button>
            ))}
          </div>

          {/* Tab content */}
          <div className="p-6">
            {renderTab()}
          </div>
        </div>
      </div>
    </div>
  );
};

export default VendorProfile;
