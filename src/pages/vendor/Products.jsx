// ─────────────────────────────────────────────────────────────────────────────
// src/pages/vendor/Products.jsx
//
// PURPOSE:
//   Vendor product management list. Wired to real APIs:
//     - Fetch:  GET /vendor/products  via getVendorProducts()
//     - Delete: DELETE /products/:id  via deleteProduct(id), then re-fetches
//
// FIELD MAPPING (backend product.to_dict() → UI):
//   All fields (id, name, price, stock, status, primary_image, category_name) 
//   are exact matches from the backend.
//
// UI PRESERVED EXACTLY:
//   - Search input
//   - Category dropdown filter
//   - Collapsible category sections with product count badge
//   - Per-row: image, name, price, stock, status badge
//   - Edit link → /vendor/products/:id/edit
//   - Delete button → confirm dialog → deleteProduct() → re-fetch + toast
// ─────────────────────────────────────────────────────────────────────────────

import { useState, useMemo, useEffect, useCallback } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Plus, Search, Pencil, Trash2, ChevronDown, Package, RefreshCw } from "lucide-react";
import toast from "react-hot-toast";

import { formatPrice } from "../../utils/formatPrice";
import { getVendorProducts } from "../../api/vendors";
import { deleteProduct }    from "../../api/products";


// ── SKELETON ROW ──────────────────────────────────────────────────────────────
const SkeletonRow = () => (
  <tr className="animate-pulse">
    {/* image */}
    <td className="px-5 py-3"><div className="w-10 h-10 bg-gray-200 rounded" /></td>
    {/* name */}
    <td className="px-5 py-3"><div className="h-3.5 bg-gray-200 rounded w-40" /></td>
    {/* price */}
    <td className="px-5 py-3"><div className="h-3.5 bg-gray-200 rounded w-20" /></td>
    {/* stock */}
    <td className="px-5 py-3"><div className="h-3.5 bg-gray-200 rounded w-8" /></td>
    {/* status */}
    <td className="px-5 py-3"><div className="h-5 bg-gray-200 rounded-full w-14" /></td>
    {/* actions */}
    <td className="px-5 py-3"><div className="h-3.5 bg-gray-200 rounded w-24" /></td>
  </tr>
);


// ── MAIN COMPONENT ────────────────────────────────────────────────────────────

const VendorProducts = () => {
  const navigate = useNavigate();

  // ── DATA STATE ──────────────────────────────────────────────────────────────
  const [products,  setProducts]  = useState([]);
  const [loading,   setLoading]   = useState(true);
  const [error,     setError]     = useState(null);
  // Track which product id is currently being deleted (shows spinner on that row)
  const [deletingId, setDeletingId] = useState(null);

  // ── FILTER STATE ────────────────────────────────────────────────────────────
  const [searchQuery,       setSearchQuery]       = useState("");
  const [selectedCategory,  setSelectedCategory]  = useState("All");
  const [expandedCategories, setExpandedCategories] = useState({});

  // ── FETCH ───────────────────────────────────────────────────────────────────
  const fetchProducts = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await getVendorProducts();
      const list = res.data?.products ?? [];
      setProducts(list);

      // Auto-expand all category sections that come back from the API
      const map = {};
      list.forEach((p) => { map[p.category_name] = true; });
      setExpandedCategories(map);
    } catch (err) {
      console.error("Failed to load products:", err);
      setError("Could not load products. Please try again.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchProducts(); }, [fetchProducts]);

  // ── DELETE ──────────────────────────────────────────────────────────────────
  const handleDelete = async (id, name) => {
    if (!window.confirm(`Delete "${name}"? This cannot be undone.`)) return;

    setDeletingId(id);
    try {
      await deleteProduct(id);
      toast.success(`"${name}" deleted.`);
      // Re-fetch instead of local splice so list stays in sync with backend
      await fetchProducts();
    } catch (err) {
      const msg = err?.response?.data?.error ?? "Failed to delete product.";
      toast.error(msg);
    } finally {
      setDeletingId(null);
    }
  };

  const toggleCategory = (cat) =>
    setExpandedCategories((prev) => ({ ...prev, [cat]: !prev[cat] }));

  // ── DERIVED: CATEGORIES LIST (for the dropdown) ───────────────────────────
  const categories = useMemo(
    () => ["All", ...new Set(products.map((p) => p.category_name))],
    [products]
  );

  // ── DERIVED: FILTERED + GROUPED ───────────────────────────────────────────
  const filtered = useMemo(
    () =>
      products.filter((p) => {
        const matchSearch =
          p.name.toLowerCase().includes(searchQuery.toLowerCase());
        const matchCat =
          selectedCategory === "All" || p.category_name === selectedCategory;
        return matchSearch && matchCat;
      }),
    [products, searchQuery, selectedCategory]
  );

  const grouped = useMemo(
    () =>
      filtered.reduce((acc, p) => {
        const cat = p.category_name ?? "Uncategorised";
        (acc[cat] = acc[cat] || []).push(p);
        return acc;
      }, {}),
    [filtered]
  );


  // ── RENDER ──────────────────────────────────────────────────────────────────
  return (
    <div className="space-y-5">

      {/* ── HEADER ──────────────────────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">My Products</h1>
          <p className="text-sm text-gray-500 mt-1">
            {loading ? "Loading…" : `${products.length} product${products.length !== 1 ? "s" : ""} listed`}
          </p>
        </div>
        <Link
          to="/vendor/products/new"
          className="inline-flex items-center gap-2 bg-indigo-600 text-white px-4 py-2 rounded-lg text-sm font-semibold hover:bg-indigo-700 transition-colors"
        >
          <Plus className="w-4 h-4" /> Add Product
        </Link>
      </div>

      {/* ── ERROR BANNER ────────────────────────────────────────────────── */}
      {!loading && error && (
        <div className="bg-red-50 border border-red-200 rounded-xl px-5 py-4 flex items-center justify-between gap-4">
          <p className="text-sm text-red-700">{error}</p>
          <button
            onClick={fetchProducts}
            className="flex items-center gap-1.5 text-xs font-medium text-red-600 hover:underline"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Retry
          </button>
        </div>
      )}

      {/* ── FILTERS ─────────────────────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row gap-3 max-w-2xl">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
          <input
            type="text"
            placeholder="Search products..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-4 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-400 bg-white"
          />
        </div>
        <select
          value={selectedCategory}
          onChange={(e) => setSelectedCategory(e.target.value)}
          className="px-3 py-2 text-sm border border-gray-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-indigo-400"
        >
          {categories.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
      </div>

      {/* ── SKELETON WHILE LOADING ──────────────────────────────────────── */}
      {loading && (
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden shadow-sm">
          {/* Fake category header */}
          <div className="w-full px-5 py-3.5 bg-indigo-600 flex items-center gap-3 animate-pulse">
            <div className="h-4 bg-indigo-400 rounded w-24" />
            <div className="h-5 bg-indigo-400 rounded-full w-8" />
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gray-50 border-b border-gray-200">
                  {["Image", "Name", "Price", "Stock", "Status", "Actions"].map((h) => (
                    <th key={h} className="text-left px-5 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {[1, 2, 3, 4].map((n) => <SkeletonRow key={n} />)}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ── CATEGORY SECTIONS ───────────────────────────────────────────── */}
      {!loading && (
        <div className="space-y-4">
          {Object.keys(grouped).length === 0 ? (
            /* Empty state */
            <div className="bg-white rounded-xl border border-gray-200 p-12 text-center">
              <Package className="w-12 h-12 text-gray-300 mx-auto mb-3" />
              <p className="text-gray-500 font-medium">
                {products.length === 0
                  ? "You haven't added any products yet."
                  : "No products match your search."}
              </p>
              <button
                onClick={() => navigate("/vendor/products/new")}
                className="mt-3 text-indigo-600 hover:underline text-sm"
              >
                + Add your first product
              </button>
            </div>
          ) : (
            Object.entries(grouped).map(([category, items]) => {
              const isExpanded = expandedCategories[category] ?? true;
              return (
                <div
                  key={category}
                  className="bg-white rounded-xl border border-gray-200 overflow-hidden shadow-sm"
                >
                  {/* ── Category header toggle ──────────────────────────── */}
                  <button
                    onClick={() => toggleCategory(category)}
                    className="w-full flex items-center justify-between px-5 py-3.5 bg-indigo-600 text-white hover:bg-indigo-700 transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      <ChevronDown
                        className={`w-5 h-5 transition-transform duration-200 ${
                          isExpanded ? "rotate-0" : "-rotate-90"
                        }`}
                      />
                      <span className="font-bold">{category}</span>
                      <span className="bg-white text-indigo-600 rounded-full px-2 py-0.5 text-xs font-bold">
                        {items.length} product{items.length !== 1 ? "s" : ""}
                      </span>
                    </div>
                  </button>

                  {/* ── Product table ───────────────────────────────────── */}
                  {isExpanded && (
                    <div className="overflow-x-auto">
                      <table className="w-full text-sm">
                        <thead>
                          <tr className="bg-gray-50 border-b border-gray-200">
                            {["Image", "Name", "Price", "Stock", "Status", "Actions"].map((h) => (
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
                          {items.map((p, idx) => {
                            const isDeleting = deletingId === p.id;
                            return (
                              <tr
                                key={p.id}
                                className={`transition-colors ${
                                  isDeleting
                                    ? "opacity-40 pointer-events-none"
                                    : idx % 2 === 0
                                    ? "bg-white hover:bg-gray-50"
                                    : "bg-gray-50 hover:bg-gray-100"
                                }`}
                              >
                                {/* Image — uses primary_image from backend */}
                                <td className="px-5 py-3">
                                  <img
                                    src={p.primary_image || "https://placehold.co/40x40?text=?"}
                                    alt={p.name}
                                    className="w-10 h-10 rounded border border-gray-200 object-cover"
                                  />
                                </td>

                                <td className="px-5 py-3 font-medium text-gray-900">
                                  {p.name}
                                </td>
                                <td className="px-5 py-3 text-gray-700">
                                  {formatPrice(p.price)}
                                </td>
                                <td className="px-5 py-3 text-gray-700">
                                  {p.stock}
                                </td>

                                {/* Status badge */}
                                <td className="px-5 py-3">
                                  <span
                                    className={`px-2 py-0.5 rounded-full text-xs font-semibold ${
                                      p.status === "active"
                                        ? "bg-green-100 text-green-700"
                                        : "bg-gray-100 text-gray-500"
                                    }`}
                                  >
                                    {p.status === "active" ? "Active" : "Inactive"}
                                  </span>
                                </td>

                                {/* Actions */}
                                <td className="px-5 py-3">
                                  <div className="flex items-center gap-3">
                                    <Link
                                      to={`/vendor/products/${p.id}/edit`}
                                      className="text-indigo-600 hover:text-indigo-800 flex items-center gap-1 text-xs font-medium"
                                    >
                                      <Pencil className="w-3.5 h-3.5" /> Edit
                                    </Link>
                                    <button
                                      onClick={() => handleDelete(p.id, p.name)}
                                      disabled={isDeleting}
                                      className="text-red-500 hover:text-red-700 flex items-center gap-1 text-xs font-medium disabled:opacity-50"
                                    >
                                      {isDeleting ? (
                                        <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                                      ) : (
                                        <Trash2 className="w-3.5 h-3.5" />
                                      )}
                                      {isDeleting ? "Deleting…" : "Delete"}
                                    </button>
                                  </div>
                                </td>
                              </tr>
                            );
                          })}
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

export default VendorProducts;
