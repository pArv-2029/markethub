// ─────────────────────────────────────────────────────────────────────────────
// src/pages/vendor/AddProduct.jsx
//
// PURPOSE:
//   Add new product form, wired to POST /products via createProduct().
//   On success: redirects to /vendor/products.
//   On API error: displays inline server error message.
//
// FIELD MAPPING (form → backend):
//   form.name        → name          (required)
//   form.category_id → category_id   (required, integer)
//   form.price       → price         (required, float)
//   form.compare_price → compare_price (optional, float)
//   form.stock       → stock         (optional, int)
//   form.description → description   (optional)
//   form.status      → status        ('active'|'inactive')
//   images           → NOT sent (Cloudinary not yet configured — see note below)
//

//
// IMAGE UPLOAD: The UI is preserved but disabled with a clear notice.
//   When Cloudinary is set up, re-enable the input and include imageFiles in
//   the payload as { images: [{ image_url, is_primary, display_order }] }.
// ─────────────────────────────────────────────────────────────────────────────

import { useState, useEffect, useRef } from "react";
import { useNavigate, Link } from "react-router-dom";
import { Upload, X, ImagePlus, ChevronLeft, AlertCircle } from "lucide-react";
import toast from "react-hot-toast";

import { createProduct, getCategories } from "../../api/products";





// ── COMPONENT ─────────────────────────────────────────────────────────────────

const AddProduct = () => {
  const navigate = useNavigate();

  // Form state — category_id is the integer the backend expects
  const [categories, setCategories] = useState([]);

  useEffect(() => {
    getCategories()
      .then(res => setCategories(res.data))
      .catch(err => console.error("Failed to load categories", err));
  }, []);
  const [form, setForm] = useState({
    name:          "",
    description:   "",
    category_id:   "",      // int id, not a string label
    price:         "",
    compare_price: "",      // optional MRP / crossed-out price
    stock:         "",
    status:        "active",
  });

  // Image state — kept for UI but not submitted until Cloudinary is configured
  const [imagePreviews, setImagePreviews] = useState([]);
  const [imageFiles,    setImageFiles]    = useState([]);
  const fileInputRef = useRef(null);

  const [errors,     setErrors]     = useState({});  // field-level errors
  const [apiError,   setApiError]   = useState("");  // top-level server error
  const [saving,     setSaving]     = useState(false);

  // ── FIELD CHANGE ──────────────────────────────────────────────────────────
  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    // Clear the field's error as the user types
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: "" }));
    if (apiError)     setApiError("");
  };

  // ── IMAGE HANDLERS (UI only — not submitted yet) ──────────────────────────
  const handleImageSelect = (e) => {
    const files = Array.from(e.target.files).slice(0, 4 - imageFiles.length);
    const valid = files.filter((f) => f.size <= 5 * 1024 * 1024);
    setImageFiles((prev) => [...prev, ...valid]);
    valid.forEach((f) => {
      const url = URL.createObjectURL(f);
      setImagePreviews((prev) => [...prev, url]);
    });
    e.target.value = "";
  };

  const handleRemoveImage = (idx) => {
    URL.revokeObjectURL(imagePreviews[idx]);
    setImageFiles((prev)    => prev.filter((_, i) => i !== idx));
    setImagePreviews((prev) => prev.filter((_, i) => i !== idx));
  };

  // ── CLIENT-SIDE VALIDATION ────────────────────────────────────────────────
  const validate = () => {
    const e = {};
    if (!form.name.trim() || form.name.trim().length < 3)
      e.name = "Name must be at least 3 characters";
    if (!form.description.trim() || form.description.trim().length < 20)
      e.description = "Description must be at least 20 characters";
    if (!form.category_id)
      e.category_id = "Please select a category";
    if (!form.price || isNaN(form.price) || +form.price <= 0)
      e.price = "Enter a valid positive price";
    if (form.compare_price && (isNaN(form.compare_price) || +form.compare_price <= 0))
      e.compare_price = "Compare price must be a positive number";
    if (form.stock !== "" && (!Number.isInteger(+form.stock) || +form.stock < 0))
      e.stock = "Enter a valid stock quantity (0 or more)";
    return e;
  };

  // ── SUBMIT ────────────────────────────────────────────────────────────────
  const handleSubmit = async (e) => {
    e.preventDefault();
    setApiError("");

    // 1. Client-side validation
    const errs = validate();
    if (Object.keys(errs).length) {
      setErrors(errs);
      return;
    }

    // 2. Build JSON payload (images excluded — Cloudinary not configured)
    const payload = {
      name:        form.name.trim(),
      description: form.description.trim() || undefined,
      category_id: parseInt(form.category_id, 10),
      price:       parseFloat(form.price),
      stock:       form.stock !== "" ? parseInt(form.stock, 10) : 0,
      status:      form.status,
    };

    // Only include compare_price if the user actually filled it in
    if (form.compare_price !== "") {
      payload.compare_price = parseFloat(form.compare_price);
    }

    // NOTE: `images` is intentionally omitted here.
    // When Cloudinary is configured, upload each file and append:
    //   payload.images = [ { image_url, is_primary: idx === 0, display_order: idx }, ... ]

    setSaving(true);
    try {
      const res = await createProduct(payload);
      const created = res.data;
      toast.success(`"${created.name}" added successfully!`);
      navigate("/vendor/products");
    } catch (err) {
      const status    = err?.response?.status;
      const serverMsg = err?.response?.data?.error;

      if (status === 403) {
        // Vendor not approved or wrong role
        setApiError(serverMsg ?? "You are not authorised to create products.");
      } else if (status === 404) {
        // Category invalid
        setErrors((prev) => ({ ...prev, category_id: serverMsg ?? "Category not found." }));
      } else if (status === 400) {
        // Generic validation error from server
        setApiError(serverMsg ?? "Validation failed. Please check your inputs.");
      } else {
        setApiError("Something went wrong. Please try again.");
      }
    } finally {
      setSaving(false);
    }
  };


  // ── RENDER ────────────────────────────────────────────────────────────────
  return (
    <div className="max-w-4xl mx-auto">

      {/* ── HEADER ────────────────────────────────────────────────────────── */}
      <div className="flex items-center gap-3 mb-6">
        <Link to="/vendor/products" className="p-1.5 rounded-lg hover:bg-gray-100 transition-colors">
          <ChevronLeft className="w-5 h-5 text-gray-500" />
        </Link>
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Add New Product</h1>
          <p className="text-sm text-gray-500 mt-0.5">Fill in the details to list your product.</p>
        </div>
      </div>

      {/* ── TOP-LEVEL API ERROR BANNER ────────────────────────────────────── */}
      {apiError && (
        <div className="flex items-start gap-3 bg-red-50 border border-red-200 rounded-xl px-4 py-3 mb-5 text-sm text-red-700">
          <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
          <span>{apiError}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate>

        {/* ── TWO-COLUMN: Basic info + Pricing ─────────────────────────── */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 mb-5">

          {/* LEFT — Basic Information */}
          <div className="bg-white rounded-xl border border-gray-200 p-5 space-y-4">
            <h2 className="font-semibold text-gray-900">Basic Information</h2>

            {/* Product Name */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Product Name <span className="text-red-500">*</span>
              </label>
              <input
                name="name"
                value={form.name}
                onChange={handleChange}
                placeholder="e.g. Sony WH-1000XM5 Headphones"
                className={`w-full px-3 py-2 text-sm border rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-400 ${
                  errors.name ? "border-red-400" : "border-gray-300"
                }`}
              />
              {errors.name && <p className="text-xs text-red-500 mt-1">{errors.name}</p>}
            </div>

            {/* Description */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-sm font-medium text-gray-700">
                  Description <span className="text-red-500">*</span>
                </label>
                <span className={`text-xs ${form.description.length >= 20 ? "text-green-500" : "text-gray-400"}`}>
                  {form.description.length} chars
                </span>
              </div>
              <textarea
                name="description"
                value={form.description}
                onChange={handleChange}
                rows={4}
                placeholder="Describe your product in detail..."
                className={`w-full px-3 py-2 text-sm border rounded-lg resize-y focus:outline-none focus:ring-2 focus:ring-indigo-400 ${
                  errors.description ? "border-red-400" : "border-gray-300"
                }`}
              />
              {errors.description && <p className="text-xs text-red-500 mt-1">{errors.description}</p>}
            </div>

            {/* Category — sends category_id (int) not category name */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Category <span className="text-red-500">*</span>
              </label>
              <select
                name="category_id"
                value={form.category_id}
                onChange={handleChange}
                className={`w-full px-3 py-2 text-sm border rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-indigo-400 ${
                  errors.category_id ? "border-red-400" : "border-gray-300"
                }`}
              >
                <option value="">— Select a category —</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
              {errors.category_id && <p className="text-xs text-red-500 mt-1">{errors.category_id}</p>}
            </div>
          </div>

          {/* RIGHT — Pricing & Inventory */}
          <div className="bg-white rounded-xl border border-gray-200 p-5 space-y-4">
            <h2 className="font-semibold text-gray-900">Pricing &amp; Inventory</h2>

            {/* Selling Price */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Price (₹) <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 text-sm">₹</span>
                <input
                  name="price"
                  type="number"
                  min="0"
                  value={form.price}
                  onChange={handleChange}
                  placeholder="e.g. 24999"
                  className={`w-full pl-7 pr-3 py-2 text-sm border rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-400 ${
                    errors.price ? "border-red-400" : "border-gray-300"
                  }`}
                />
              </div>
              {errors.price && <p className="text-xs text-red-500 mt-1">{errors.price}</p>}
            </div>

            {/* Compare Price (MRP / crossed-out) */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Compare Price (₹){" "}
                <span className="text-gray-400 font-normal text-xs">optional — shown as MRP</span>
              </label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 text-sm">₹</span>
                <input
                  name="compare_price"
                  type="number"
                  min="0"
                  value={form.compare_price}
                  onChange={handleChange}
                  placeholder="e.g. 29999"
                  className={`w-full pl-7 pr-3 py-2 text-sm border rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-400 ${
                    errors.compare_price ? "border-red-400" : "border-gray-300"
                  }`}
                />
              </div>
              {errors.compare_price && (
                <p className="text-xs text-red-500 mt-1">{errors.compare_price}</p>
              )}
            </div>

            {/* Stock */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Stock Quantity <span className="text-red-500">*</span>
              </label>
              <input
                name="stock"
                type="number"
                min="0"
                value={form.stock}
                onChange={handleChange}
                placeholder="e.g. 50"
                className={`w-full px-3 py-2 text-sm border rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-400 ${
                  errors.stock ? "border-red-400" : "border-gray-300"
                }`}
              />
              {errors.stock && <p className="text-xs text-red-500 mt-1">{errors.stock}</p>}
            </div>

            {/* Status toggle */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Status</label>
              <div className="flex gap-3">
                {["active", "inactive"].map((s) => (
                  <label
                    key={s}
                    className={`flex-1 flex items-center justify-center gap-2 px-3 py-2 rounded-lg border cursor-pointer transition-colors text-sm font-medium ${
                      form.status === s
                        ? "border-indigo-600 bg-indigo-50 text-indigo-700"
                        : "border-gray-300 text-gray-500 hover:bg-gray-50"
                    }`}
                  >
                    <input
                      type="radio"
                      name="status"
                      value={s}
                      checked={form.status === s}
                      onChange={handleChange}
                      className="sr-only"
                    />
                    {s === "active" ? "✅ Active" : "⏸️ Inactive"}
                  </label>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* ── IMAGE UPLOAD — UI preserved, disabled until Cloudinary is configured */}
        <div className="bg-white rounded-xl border border-gray-200 p-5 space-y-4 mb-5">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold text-gray-900">Product Images</h2>
            <span className="text-xs text-gray-400">{imageFiles.length}/4 images</span>
          </div>

          {/* Cloudinary notice */}
          <div className="flex items-start gap-2 text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
            <AlertCircle className="w-3.5 h-3.5 mt-0.5 flex-shrink-0" />
            <span>
              Image upload is currently unavailable (Cloudinary not configured).
              Your product will be saved without images — you can add them later once Cloudinary is set up.
            </span>
          </div>

          <p className="text-xs text-gray-400">PNG, JPG up to 5MB (max 4 images). First image is the thumbnail.</p>

          {/* Existing previews (if user already selected before reading the notice) */}
          {imagePreviews.length > 0 && (
            <div className="flex flex-wrap gap-3">
              {imagePreviews.map((url, idx) => (
                <div key={url} className="relative group w-24 h-24 rounded-lg overflow-hidden border border-gray-200">
                  <img src={url} alt="" className="w-full h-full object-cover" />
                  <button
                    type="button"
                    onClick={() => handleRemoveImage(idx)}
                    className="absolute inset-0 bg-black/50 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                  >
                    <X className="w-5 h-5 text-white" />
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* Upload zone — disabled/muted until Cloudinary is ready */}
          {imageFiles.length < 4 && (
            <>
              <input
                ref={fileInputRef}
                type="file"
                multiple
                accept="image/jpeg,image/png,image/webp"
                onChange={handleImageSelect}
                className="hidden"
                disabled
              />
              <button
                type="button"
                disabled
                className="w-full flex flex-col items-center justify-center gap-3 border-2 border-dashed border-gray-200 rounded-xl p-8 cursor-not-allowed opacity-50"
              >
                <ImagePlus className="w-8 h-8 text-gray-300" />
                <div className="text-center">
                  <p className="text-sm font-medium text-gray-400">Image upload coming soon</p>
                  <p className="text-xs text-gray-300 mt-1">Configure Cloudinary to enable uploads</p>
                </div>
              </button>
            </>
          )}
        </div>

        {/* ── FOOTER BUTTONS ──────────────────────────────────────────────── */}
        <div className="flex items-center justify-end gap-3 pb-6">
          <Link to="/vendor/products">
            <button
              type="button"
              className="px-5 py-2.5 rounded-lg border border-gray-300 text-sm font-semibold text-gray-700 hover:bg-gray-50 transition-colors"
            >
              Cancel
            </button>
          </Link>
          <button
            type="submit"
            disabled={saving}
            className="flex items-center gap-2 px-5 py-2.5 rounded-lg bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700 transition-colors disabled:opacity-60"
          >
            <Upload className="w-4 h-4" />
            {saving ? "Saving…" : "Save Product"}
          </button>
        </div>
      </form>
    </div>
  );
};

export default AddProduct;
