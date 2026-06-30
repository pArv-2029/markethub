// ─────────────────────────────────────────────────────────────────────────────
// src/pages/vendor/EditProduct.jsx
//
// PURPOSE:
//   Edit an existing product. Wired to real APIs:
//     - On mount:  GET /products/:id  via getProduct(id) — populates the form
//     - On submit: PUT /products/:id  via updateProduct(id, data) — saves changes
//
// AUTHORIZATION (enforced by the backend — verified):
//   PUT /products/:id returns 403 "You do not own this product." if the JWT
//   belongs to a vendor who is not the product's owner.
//   Admins bypass ownership. Customers always get 403.
//
// FIELD MAPPING (form → backend):
//   form.name          → name
//   form.description   → description
//   form.category_id   → category_id  (int)
//   form.price         → price        (float)
//   form.compare_price → compare_price (float | null)
//   form.stock         → stock        (int)
//   form.status        → status       ('active'|'inactive')
//   images             → NOT sent (Cloudinary not yet configured)
//
// The form is pre-populated from the API response:
//   category_id  ← product.category_id
//   compare_price← product.compare_price ?? ""
//   existing images ← shown as read-only previews from product.images[]
// ─────────────────────────────────────────────────────────────────────────────

import { useRef, useState, useEffect } from "react";
import { useNavigate, useParams, Link } from "react-router-dom";
import {
  Upload, X, ImagePlus, ChevronLeft,
  AlertCircle, RefreshCw, Loader2,
} from "lucide-react";
import toast from "react-hot-toast";

import { getProduct, updateProduct, getCategories } from "../../api/products";

// ── EMPTY FORM SHAPE ──────────────────────────────────────────────────────────
const EMPTY_FORM = {
  name:          "",
  description:   "",
  category_id:   "",
  price:         "",
  compare_price: "",
  stock:         "",
  status:        "active",
};


// ── SKELETON ──────────────────────────────────────────────────────────────────
const FormSkeleton = () => (
  <div className="animate-pulse space-y-5">
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
      {[0, 1].map((n) => (
        <div key={n} className="bg-white rounded-xl border border-gray-200 p-5 space-y-4">
          <div className="h-4 bg-gray-200 rounded w-32" />
          {[1, 2, 3].map((i) => (
            <div key={i} className="space-y-1.5">
              <div className="h-3 bg-gray-200 rounded w-24" />
              <div className="h-9 bg-gray-200 rounded-lg w-full" />
            </div>
          ))}
        </div>
      ))}
    </div>
    <div className="bg-white rounded-xl border border-gray-200 p-5 space-y-3">
      <div className="h-4 bg-gray-200 rounded w-28" />
      <div className="h-28 bg-gray-200 rounded-xl w-full" />
    </div>
  </div>
);


// ── MAIN COMPONENT ────────────────────────────────────────────────────────────

const EditProduct = () => {
  const { id }   = useParams();          // /vendor/products/:id/edit
  const navigate = useNavigate();
  const fileInputRef = useRef(null);

  // ── STATE ────────────────────────────────────────────────────────────────
  const [form,     setForm]     = useState(EMPTY_FORM);
  const [errors,   setErrors]   = useState({});
  const [apiError, setApiError] = useState("");
  const [categories, setCategories] = useState([]);

  // Existing images from the API (shown read-only)
  const [existingImages, setExistingImages] = useState([]);

  // New local image files (not submitted yet — Cloudinary pending)
  const [imagePreviews, setImagePreviews] = useState([]);
  const [imageFiles,    setImageFiles]    = useState([]);

  const [loadState, setLoadState] = useState("loading"); // "loading" | "error" | "forbidden" | "ready"
  const [saving,    setSaving]    = useState(false);

  // ── LOAD PRODUCT ─────────────────────────────────────────────────────────
  useEffect(() => {
    const load = async () => {
      setLoadState("loading");
      setApiError("");
      try {
        const [res, catRes] = await Promise.all([
          getProduct(id),
          getCategories()
        ]);
        const p   = res.data;
        setCategories(catRes.data);

        // Populate form — all fields come from the real API response
        setForm({
          name:          p.name          ?? "",
          description:   p.description   ?? "",
          category_id:   p.category_id   ?? "",
          price:         p.price         != null ? String(p.price)         : "",
          compare_price: p.compare_price != null ? String(p.compare_price) : "",
          stock:         p.stock         != null ? String(p.stock)         : "",
          status:        p.status        ?? "active",
        });

        // Show existing images as read-only previews
        setExistingImages(p.images ?? []);
        setLoadState("ready");
      } catch (err) {
        const status = err?.response?.status;
        if (status === 404) {
          setApiError("Product not found. It may have been deleted.");
          setLoadState("error");
        } else if (status === 403) {
          setApiError("You don't have permission to edit this product.");
          setLoadState("forbidden");
        } else {
          setApiError("Failed to load product. Please try again.");
          setLoadState("error");
        }
      }
    };
    load();
  }, [id]);

  // ── FIELD CHANGE ─────────────────────────────────────────────────────────
  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (errors[name])  setErrors((prev) => ({ ...prev, [name]: "" }));
    if (apiError)      setApiError("");
  };

  // ── NEW IMAGE HANDLERS (UI only — not submitted) ──────────────────────────
  const handleImageSelect = (e) => {
    const slots = 4 - existingImages.length - imageFiles.length;
    const files = Array.from(e.target.files).slice(0, slots);
    const valid = files.filter((f) => f.size <= 5 * 1024 * 1024);
    setImageFiles((prev) => [...prev, ...valid]);
    valid.forEach((f) => {
      setImagePreviews((prev) => [...prev, URL.createObjectURL(f)]);
    });
    e.target.value = "";
  };

  const handleRemoveNewImage = (idx) => {
    URL.revokeObjectURL(imagePreviews[idx]);
    setImageFiles((prev)    => prev.filter((_, i) => i !== idx));
    setImagePreviews((prev) => prev.filter((_, i) => i !== idx));
  };

  // ── VALIDATION ────────────────────────────────────────────────────────────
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

    const errs = validate();
    if (Object.keys(errs).length) {
      setErrors(errs);
      return;
    }

    // Build the JSON payload — only include fields that are actually set.
    // The backend applies a patch (only sent keys are updated).
    const payload = {
      name:        form.name.trim(),
      description: form.description.trim(),
      category_id: parseInt(form.category_id, 10),
      price:       parseFloat(form.price),
      stock:       form.stock !== "" ? parseInt(form.stock, 10) : 0,
      status:      form.status,
      // Explicitly null if the field was cleared, send value if set
      compare_price: form.compare_price !== ""
        ? parseFloat(form.compare_price)
        : null,
    };

    // NOTE: `images` intentionally omitted until Cloudinary is configured.
    // When ready, build: payload.images = [{ image_url, is_primary, display_order }]

    setSaving(true);
    try {
      const res = await updateProduct(id, payload);
      toast.success(`"${res.data.name}" updated successfully!`);
      navigate("/vendor/products");
    } catch (err) {
      const status    = err?.response?.status;
      const serverMsg = err?.response?.data?.error;

      if (status === 403) {
        setApiError(serverMsg ?? "You do not have permission to edit this product.");
      } else if (status === 404) {
        setApiError(serverMsg ?? "Product not found.");
      } else if (status === 400) {
        setApiError(serverMsg ?? "Validation failed. Please check your inputs.");
      } else {
        setApiError("Something went wrong. Please try again.");
      }
    } finally {
      setSaving(false);
    }
  };


  // ── RENDER: load / error states ───────────────────────────────────────────

  if (loadState === "loading") {
    return (
      <div className="max-w-4xl mx-auto">
        <div className="flex items-center gap-3 mb-6">
          <Link to="/vendor/products" className="p-1.5 rounded-lg hover:bg-gray-100 transition-colors">
            <ChevronLeft className="w-5 h-5 text-gray-500" />
          </Link>
          <div>
            <div className="h-6 bg-gray-200 rounded w-32 animate-pulse" />
            <div className="h-3.5 bg-gray-200 rounded w-48 mt-1.5 animate-pulse" />
          </div>
        </div>
        <FormSkeleton />
      </div>
    );
  }

  if (loadState === "error" || loadState === "forbidden") {
    return (
      <div className="max-w-4xl mx-auto">
        <div className="flex items-center gap-3 mb-6">
          <Link to="/vendor/products" className="p-1.5 rounded-lg hover:bg-gray-100 transition-colors">
            <ChevronLeft className="w-5 h-5 text-gray-500" />
          </Link>
          <h1 className="text-2xl font-bold text-gray-900">Edit Product</h1>
        </div>
        <div className="bg-white rounded-xl border border-red-200 p-10 text-center">
          <AlertCircle className="w-10 h-10 text-red-400 mx-auto mb-3" />
          <p className="text-gray-700 font-medium mb-1">{apiError}</p>
          <div className="flex items-center justify-center gap-3 mt-4">
            {loadState === "error" && (
              <button
                onClick={() => window.location.reload()}
                className="flex items-center gap-1.5 text-sm text-indigo-600 hover:underline"
              >
                <RefreshCw className="w-3.5 h-3.5" /> Retry
              </button>
            )}
            <Link to="/vendor/products" className="text-sm text-gray-500 hover:underline">
              ← Back to products
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // ── RENDER: main form ─────────────────────────────────────────────────────

  const totalImages = existingImages.length + imageFiles.length;

  return (
    <div className="max-w-4xl mx-auto">

      {/* ── HEADER ──────────────────────────────────────────────────────── */}
      <div className="flex items-center gap-3 mb-6">
        <Link to="/vendor/products" className="p-1.5 rounded-lg hover:bg-gray-100 transition-colors">
          <ChevronLeft className="w-5 h-5 text-gray-500" />
        </Link>
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Edit Product</h1>
          <p className="text-sm text-gray-500 mt-0.5">Update the details of your product.</p>
        </div>
      </div>

      {/* ── TOP API ERROR BANNER ────────────────────────────────────────── */}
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
                className={`w-full px-3 py-2 text-sm border rounded-lg resize-y focus:outline-none focus:ring-2 focus:ring-indigo-400 ${
                  errors.description ? "border-red-400" : "border-gray-300"
                }`}
              />
              {errors.description && <p className="text-xs text-red-500 mt-1">{errors.description}</p>}
            </div>

            {/* Category */}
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
                  // Pre-selected when category_id matches loaded product
                  <option key={c.id} value={c.id}>{c.name}</option>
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
                  className={`w-full pl-7 pr-3 py-2 text-sm border rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-400 ${
                    errors.price ? "border-red-400" : "border-gray-300"
                  }`}
                />
              </div>
              {errors.price && <p className="text-xs text-red-500 mt-1">{errors.price}</p>}
            </div>

            {/* Compare Price (MRP) */}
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
                  placeholder="Leave blank to clear"
                  className={`w-full pl-7 pr-3 py-2 text-sm border rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-400 ${
                    errors.compare_price ? "border-red-400" : "border-gray-300"
                  }`}
                />
              </div>
              {errors.compare_price && <p className="text-xs text-red-500 mt-1">{errors.compare_price}</p>}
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
                className={`w-full px-3 py-2 text-sm border rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-400 ${
                  errors.stock ? "border-red-400" : "border-gray-300"
                }`}
              />
              {errors.stock && <p className="text-xs text-red-500 mt-1">{errors.stock}</p>}
            </div>

            {/* Status */}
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

        {/* ── IMAGES — existing (read-only) + new upload (disabled) ─────── */}
        <div className="bg-white rounded-xl border border-gray-200 p-5 space-y-4 mb-5">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold text-gray-900">Product Images</h2>
            <span className="text-xs text-gray-400">{totalImages}/4 images</span>
          </div>

          {/* Cloudinary notice */}
          <div className="flex items-start gap-2 text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
            <AlertCircle className="w-3.5 h-3.5 mt-0.5 flex-shrink-0" />
            <span>
              Image upload is currently unavailable (Cloudinary not configured).
              Existing images are shown below. New images can be added once Cloudinary is set up.
            </span>
          </div>

          {/* Existing images from the API — shown read-only */}
          {existingImages.length > 0 && (
            <div>
              <p className="text-xs text-gray-500 mb-2">Current images (cannot be changed yet):</p>
              <div className="flex flex-wrap gap-3">
                {existingImages.map((img) => (
                  <div
                    key={img.id}
                    className={`relative w-24 h-24 rounded-lg overflow-hidden border-2 ${
                      img.is_primary ? "border-indigo-400" : "border-gray-200"
                    }`}
                  >
                    <img
                      src={img.image_url}
                      alt=""
                      className="w-full h-full object-cover"
                    />
                    {img.is_primary && (
                      <span className="absolute bottom-0 left-0 right-0 bg-indigo-600 text-white text-[10px] text-center py-0.5">
                        Primary
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* New local file previews (not submitted) */}
          {imagePreviews.length > 0 && (
            <div>
              <p className="text-xs text-gray-500 mb-2">Selected (won't be uploaded yet):</p>
              <div className="flex flex-wrap gap-3">
                {imagePreviews.map((url, idx) => (
                  <div key={url} className="relative group w-24 h-24 rounded-lg overflow-hidden border border-gray-200">
                    <img src={url} alt="" className="w-full h-full object-cover" />
                    <button
                      type="button"
                      onClick={() => handleRemoveNewImage(idx)}
                      className="absolute inset-0 bg-black/50 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                    >
                      <X className="w-5 h-5 text-white" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Upload zone — disabled until Cloudinary is ready */}
          {totalImages < 4 && (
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
            {saving
              ? <><Loader2 className="w-4 h-4 animate-spin" /> Saving…</>
              : <><Upload className="w-4 h-4" /> Save Changes</>
            }
          </button>
        </div>
      </form>
    </div>
  );
};

export default EditProduct;
