// ─────────────────────────────────────────────────────────────────────────────
// src/pages/admin/Products.jsx
//
// PURPOSE:
//   Admin — platform-wide product list. Wired to real API.
//
// DATA FLOW:
//   On mount:
//     GET /admin/products  via getAllProducts()
//     Returns { products: [...], total, page, per_page, total_pages }
//     Each product: product.to_dict() which includes:
//       id, name, vendor_name, category_name, price, stock, status,
//       primary_image, slug, created_at, ...
//
// FILTERS (all client-side — backend only supports ?status, everything fits in one page):
//   Search      — matches product name (case-insensitive)
//   Category    — derived from real category_name values in the loaded list
//   Vendor      — derived from real vendor_name values in the loaded list
//   Status      — All / Active / Inactive
//
// GROUPING:
//   Products grouped by category_name, displayed as collapsible sections.
//   Expanded state initialised from real data on load.
//
// DELETE BUTTON:
//   ⚠️  No DELETE or deactivate endpoint exists in routes/admin.py yet.
//   Button is rendered but disabled, with a tooltip explaining why.
//   To enable it, add PUT /admin/products/<id>/status to routes/admin.py first.
//
// VIEW button:
//   Links to /products/:id (public product detail page) — no backend needed.
//
// FIELD MAP (product.to_dict() → table columns):
//   primary_image → Image (was p.image)
//   name          → Name
//   vendor_name   → Vendor badge (was p.vendor)
//   category_name → used for grouping (was p.category)
//   price         → Price
//   stock         → Stock
//   status        → Status badge
// ─────────────────────────────────────────────────────────────────────────────

import { useState, useEffect, useMemo, useCallback } from "react";
import { Link } from "react-router-dom";
import { Search, ChevronDown, Eye, Trash2, RefreshCw, AlertCircle } from "lucide-react";
import toast from "react-hot-toast";

import { formatPrice }   from "../../utils/formatPrice";
import { getAllProducts } from "../../api/admin";


// ── SKELETON ROW ──────────────────────────────────────────────────────────────
const SkeletonRow = () => (
  <tr className="animate-pulse">
    <td className="px-5 py-3"><div className="w-10 h-10 bg-gray-200 rounded" /></td>
    {[140, 80, 60, 40, 60].map((w, i) => (
      <td key={i} className="px-5 py-3">
        <div className="h-3.5 bg-gray-200 rounded" style={{ width: w }} />
      </td>
    ))}
    <td className="px-5 py-3">
      <div className="flex gap-3">
        <div className="w-4 h-4 bg-gray-200 rounded" />
        <div className="w-4 h-4 bg-gray-200 rounded" />
      </div>
    </td>
  </tr>
);


// ── MAIN COMPONENT ────────────────────────────────────────────────────────────

const AdminProducts = () => {
  const [products,          setProducts]          = useState([]);
  const [loading,           setLoading]           = useState(true);
  const [error,             setError]             = useState(null);

  const [searchQuery,       setSearchQuery]       = useState("");
  const [selectedCategory,  setSelectedCategory]  = useState("All");
  const [selectedVendor,    setSelectedVendor]    = useState("All");
  const [selectedStatus,    setSelectedStatus]    = useState("All");

  // Tracks which category sections are expanded { [categoryName]: bool }
  const [expandedCategories, setExpandedCategories] = useState({});

  const toggleCategory = (cat) =>
    setExpandedCategories((prev) => ({ ...prev, [cat]: !prev[cat] }));


  // ── Fetch products ──────────────────────────────────────────────────────────
  const fetchProducts = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      // per_page=200: all products on the platform fit comfortably in one call.
      // Client-side filtering handles category/vendor/search.
      const res = await getAllProducts();
      const list = res.data.products ?? [];
      setProducts(list);

      // Initialise all category sections as expanded
      const cats = [...new Set(list.map((p) => p.category_name ?? "Uncategorised"))];
      const initExpanded = {};
      cats.forEach((c) => { initExpanded[c] = true; });
      setExpandedCategories(initExpanded);
    } catch (err) {
      setError("Could not load products. Please try again.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchProducts(); }, [fetchProducts]);


  // ── Delete handler — DISABLED (no backend endpoint yet) ────────────────────
  // When a PUT /admin/products/<id>/status endpoint is added to routes/admin.py,
  // replace the toast.error with an actual API call.
  const handleDelete = (id, name) => {
    toast.error("Product removal requires a backend endpoint that hasn't been built yet.");
  };


  // ── Derived filter options from real data ──────────────────────────────────
  const categories = useMemo(
    () => ["All", ...new Set(products.map((p) => p.category_name ?? "Uncategorised"))],
    [products]
  );
  const vendors = useMemo(
    () => ["All", ...new Set(products.map((p) => p.vendor_name ?? "Unknown"))],
    [products]
  );


  // ── Client-side filtering ──────────────────────────────────────────────────
  const filtered = useMemo(() => {
    const q = searchQuery.toLowerCase();
    return products.filter((p) => {
      const matchSearch  = !q || (p.name ?? "").toLowerCase().includes(q);
      const matchCat     = selectedCategory === "All" || (p.category_name ?? "Uncategorised") === selectedCategory;
      const matchVendor  = selectedVendor   === "All" || (p.vendor_name   ?? "Unknown")       === selectedVendor;
      const matchStatus  = selectedStatus   === "All" || p.status === selectedStatus.toLowerCase();
      return matchSearch && matchCat && matchVendor && matchStatus;
    });
  }, [products, searchQuery, selectedCategory, selectedVendor, selectedStatus]);


  // ── Group filtered products by category ────────────────────────────────────
  const grouped = useMemo(() =>
    filtered.reduce((acc, p) => {
      const cat = p.category_name ?? "Uncategorised";
      (acc[cat] = acc[cat] || []).push(p);
      return acc;
    }, {}),
  [filtered]);


  // ── RENDER ─────────────────────────────────────────────────────────────────
  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">All Products</h1>
        <p className="text-sm text-gray-500 mt-1">
          Manage all products on the platform.
          {!loading && ` ${products.length} total.`}
        </p>
      </div>

      {/* Error banner */}
      {!loading && error && (
        <div className="bg-red-50 border border-red-200 rounded-xl px-5 py-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 text-sm text-red-700">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            {error}
          </div>
          <button
            onClick={fetchProducts}
            className="flex items-center gap-1.5 text-xs font-medium text-red-600 hover:underline flex-shrink-0"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Retry
          </button>
        </div>
      )}

      {/* Filters */}
      <div className="flex flex-wrap gap-3">
        {/* Search */}
        <div className="relative flex-1 min-w-48">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
          <input
            type="text"
            placeholder="Search products..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-4 py-2 text-sm border border-gray-300 rounded-lg
                       focus:outline-none focus:ring-2 focus:ring-indigo-400 bg-white"
          />
        </div>

        {/* Dropdowns */}
        {[
          { value: selectedCategory, setter: setSelectedCategory, opts: categories,                          label: "Category" },
          { value: selectedVendor,   setter: setSelectedVendor,   opts: vendors,                             label: "Vendor"   },
          { value: selectedStatus,   setter: setSelectedStatus,   opts: ["All", "Active", "Inactive"],       label: "Status"   },
        ].map(({ value, setter, opts, label }) => (
          <select
            key={label}
            value={value}
            onChange={(e) => setter(e.target.value)}
            className="px-3 py-2 text-sm border border-gray-300 rounded-lg bg-white
                       focus:outline-none focus:ring-2 focus:ring-indigo-400"
          >
            {opts.map((o) => <option key={o}>{o}</option>)}
          </select>
        ))}
      </div>

      {/* Loading — skeleton sections */}
      {loading && (
        <div className="space-y-4">
          {[1, 2].map((n) => (
            <div key={n} className="bg-white rounded-xl border border-gray-200 overflow-hidden shadow-sm">
              {/* Category header skeleton */}
              <div className="px-5 py-3.5 bg-indigo-900 animate-pulse">
                <div className="h-4 bg-indigo-700 rounded w-32" />
              </div>
              <table className="w-full text-sm">
                <tbody>
                  {[1, 2, 3].map((r) => <SkeletonRow key={r} />)}
                </tbody>
              </table>
            </div>
          ))}
        </div>
      )}

      {/* Loaded — category sections */}
      {!loading && (
        <div className="space-y-4">
          {Object.keys(grouped).length === 0 ? (
            <div className="bg-white rounded-xl border border-gray-200 p-12 text-center text-gray-400">
              {error ? "Failed to load products." : "No products match your filters."}
            </div>
          ) : (
            Object.entries(grouped).map(([category, items]) => {
              const isExpanded = expandedCategories[category] !== false; // default open
              return (
                <div key={category} className="bg-white rounded-xl border border-gray-200 overflow-hidden shadow-sm">
                  {/* Category header — collapsible */}
                  <button
                    onClick={() => toggleCategory(category)}
                    className="w-full flex items-center justify-between px-5 py-3.5 bg-indigo-900 text-white hover:bg-indigo-800 transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      <ChevronDown className={`w-5 h-5 transition-transform duration-200 ${isExpanded ? "rotate-0" : "-rotate-90"}`} />
                      <span className="font-bold">{category}</span>
                      <span className="bg-white text-indigo-900 rounded-full px-2 py-0.5 text-xs font-bold">
                        {items.length} product{items.length !== 1 ? "s" : ""}
                      </span>
                    </div>
                  </button>

                  {isExpanded && (
                    <div className="overflow-x-auto">
                      <table className="w-full text-sm">
                        <thead>
                          <tr className="bg-gray-50 border-b border-gray-200">
                            {["Image", "Name", "Vendor", "Price", "Stock", "Status", "Actions"].map((h) => (
                              <th key={h} className="text-left px-5 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">
                                {h}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                          {items.map((p, idx) => (
                            <tr key={p.id} className={idx % 2 === 0 ? "bg-white" : "bg-gray-50"}>
                              {/* Image — uses primary_image from to_dict() */}
                              <td className="px-5 py-3">
                                <img
                                  src={p.primary_image || "https://placehold.co/40x40?text=?"}
                                  alt={p.name}
                                  className="w-10 h-10 rounded border border-gray-200 object-cover"
                                />
                              </td>

                              {/* Name */}
                              <td className="px-5 py-3 font-medium text-gray-900">{p.name}</td>

                              {/* Vendor — uses vendor_name from to_dict() */}
                              <td className="px-5 py-3">
                                <span className="bg-blue-100 text-blue-700 text-xs font-semibold px-2 py-0.5 rounded-full">
                                  {p.vendor_name ?? "—"}
                                </span>
                              </td>

                              {/* Price */}
                              <td className="px-5 py-3 text-gray-700">{formatPrice(p.price)}</td>

                              {/* Stock — warn if low */}
                              <td className="px-5 py-3">
                                <span className={p.stock <= 5 ? "text-red-600 font-semibold" : "text-gray-700"}>
                                  {p.stock}
                                </span>
                              </td>

                              {/* Status badge */}
                              <td className="px-5 py-3">
                                <span className={`px-2 py-0.5 rounded-full text-xs font-semibold capitalize ${
                                  p.status === "active"
                                    ? "bg-green-100 text-green-700"
                                    : p.status === "deleted"
                                    ? "bg-red-100 text-red-600"
                                    : "bg-gray-100 text-gray-500"
                                }`}>
                                  {p.status}
                                </span>
                              </td>

                              {/* Actions */}
                              <td className="px-5 py-3">
                                <div className="flex items-center gap-3">
                                  {/* View — links to public product page */}
                                  <Link
                                    to={`/products/${p.id}`}
                                    target="_blank"
                                    className="text-blue-500 hover:text-blue-700 transition-colors"
                                    title="View product page"
                                  >
                                    <Eye className="w-4 h-4" />
                                  </Link>

                                  {/* Delete — disabled until backend endpoint exists */}
                                  <button
                                    onClick={() => handleDelete(p.id, p.name)}
                                    className="text-red-300 cursor-not-allowed"
                                    title="Product removal requires a backend endpoint (PUT /admin/products/:id/status)"
                                  >
                                    <Trash2 className="w-4 h-4" />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}
    </div>
  );
};

export default AdminProducts;
