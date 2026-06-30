// ─────────────────────────────────────────────────────────────────────────────
// src/pages/public/Products.jsx
//
// PURPOSE:
//   The main product listing page with:
//   - Left sidebar: category, price range, and star rating filters
//   - Top bar: search input + sort dropdown
//   - Main area: responsive product grid
//   - Bottom: pagination
//
// STATE MANAGEMENT:
//   All filter state (category, price, rating, sort, page, search) is stored
//   in the URL query string using useSearchParams. This means:
//   - Filters persist on page refresh
//   - Users can share filtered URLs
//   - Browser back button restores filter state
//
// DATA:
//   The filter/sort/paginate logic uses a useQuery() call that passes 
//   the URL params to the backend.
// ─────────────────────────────────────────────────────────────────────────────

import { useState, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import { Search, SlidersHorizontal, X } from "lucide-react";

import ProductCard from "../../components/product/ProductCard";
import Pagination from "../../components/common/Pagination";
import { ProductGridSkeleton } from "../../components/common/Loader";
import EmptyState from "../../components/common/EmptyState";
import { getProducts, getCategories } from "../../api/products";

const PRODUCTS_PER_PAGE = 12;

// Sort options
const SORT_OPTIONS = [
  { value: "relevance",    label: "Relevance" },
  { value: "price_asc",   label: "Price: Low to High" },
  { value: "price_desc",  label: "Price: High to Low" },
  { value: "rating",      label: "Top Rated" },
  { value: "newest",      label: "Newest First" },
];

// Rating filter options (minimum rating to show)
const RATING_OPTIONS = [4.5, 4.0, 3.5, 3.0];


// ── FILTER SIDEBAR COMPONENT ──────────────────────────────────────────────────
const SidebarContent = ({ categories, selectedCategory, minPrice, maxPrice, minRating, updateParam, setSearchParams }) => (
  <div className="space-y-6">

    {/* ── CATEGORY FILTER ─────────────────────────────────────────────── */}
    <div>
      <h3 className="text-sm font-semibold text-text-primary mb-3">Category</h3>
      <div className="space-y-2">
        {categories.map((cat) => (
          <label key={cat.id} className="flex items-center gap-2 cursor-pointer group">
            <input
              type="radio"
              name="category"
              value={cat.id}
              checked={selectedCategory === cat.id}
              onChange={() => updateParam("category", cat.id)}
              className="accent-primary"
            />
            <span className="text-sm text-text-secondary group-hover:text-text-primary transition-colors">
              {cat.name}
            </span>
          </label>
        ))}
      </div>
    </div>

    {/* Divider */}
    <div className="border-t border-border" />

    {/* ── PRICE RANGE FILTER ──────────────────────────────────────────── */}
    <div>
      <h3 className="text-sm font-semibold text-text-primary mb-3">Price Range</h3>
      <div className="flex items-center gap-2">
        <input
          type="number"
          placeholder="Min ₹"
          value={minPrice}
          onChange={(e) => updateParam("min_price", e.target.value)}
          className="w-full px-3 py-2 text-sm border border-border rounded-md
                     focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary"
        />
        <span className="text-text-secondary text-sm flex-shrink-0">—</span>
        <input
          type="number"
          placeholder="Max ₹"
          value={maxPrice}
          onChange={(e) => updateParam("max_price", e.target.value)}
          className="w-full px-3 py-2 text-sm border border-border rounded-md
                     focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary"
        />
      </div>
    </div>

    {/* Divider */}
    <div className="border-t border-border" />

    {/* ── RATING FILTER ───────────────────────────────────────────────── */}
    <div>
      <h3 className="text-sm font-semibold text-text-primary mb-3">Minimum Rating</h3>
      <div className="space-y-2">
        {/* "Any" option to clear the rating filter */}
        <label className="flex items-center gap-2 cursor-pointer group">
          <input
            type="radio"
            name="rating"
            checked={minRating === 0}
            onChange={() => updateParam("rating", "0")}
            className="accent-primary"
          />
          <span className="text-sm text-text-secondary group-hover:text-text-primary">Any</span>
        </label>
        {/* Specific rating thresholds */}
        {RATING_OPTIONS.map((r) => (
          <label key={r} className="flex items-center gap-2 cursor-pointer group">
            <input
              type="radio"
              name="rating"
              checked={minRating === r}
              onChange={() => updateParam("rating", String(r))}
              className="accent-primary"
            />
            <span className="text-sm text-text-secondary group-hover:text-text-primary flex items-center gap-1">
              {/* Simple star string representation */}
              {"★".repeat(Math.floor(r))} {r}+ stars
            </span>
          </label>
        ))}
      </div>
    </div>

    {/* CLEAR ALL FILTERS BUTTON */}
    <button
      onClick={() => setSearchParams({})} // clears all URL params → all defaults
      className="w-full text-sm text-error hover:underline text-left"
    >
      Clear all filters
    </button>
  </div>
);


// ── COMPONENT ─────────────────────────────────────────────────────────────────

const Products = () => {
  // `useSearchParams` reads/writes URL query params.
  // e.g. /products?category=electronics&sort=price_asc&page=2
  const [searchParams, setSearchParams] = useSearchParams();

  // Read current filter values from URL (with defaults if not set)
  const selectedCategory = searchParams.get("category") ?? "all";
  const minPrice         = searchParams.get("min_price") ?? "";
  const maxPrice         = searchParams.get("max_price") ?? "";
  const minRating        = parseFloat(searchParams.get("rating") ?? "0");
  const sortBy           = searchParams.get("sort") ?? "relevance";
  const currentPage      = parseInt(searchParams.get("page") ?? "1");
  const searchQuery      = searchParams.get("search") ?? "";

  // Mobile: sidebar is hidden by default, shown via toggle button
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  // Local input state for the search bar (controlled input)
  const [localSearch, setLocalSearch] = useState(searchQuery);

  // ── FILTER HELPERS ─────────────────────────────────────────────────────────
  // A single function to update one URL param while keeping the others.
  // Also resets page to 1 whenever a filter changes (standard UX).
  const updateParam = (key, value) => {
    const next = new URLSearchParams(searchParams);
    if (value === "" || value === "all" || value === "0") {
      next.delete(key); // remove the param if it's the default/empty value
    } else {
      next.set(key, value);
    }
    next.set("page", "1"); // always reset to page 1 when filters change
    setSearchParams(next);
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    updateParam("search", localSearch.trim());
  };

  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [totalProducts, setTotalProducts] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [categories, setCategories] = useState([]);

  useEffect(() => {
    getCategories().then(res => setCategories([{ id: "all", name: "All" }, ...res.data]))
      .catch(err => console.error("Failed to fetch categories:", err));
  }, []);

  useEffect(() => {
    const fetchProducts = async () => {
      setLoading(true);
      try {
        const params = {
          category: selectedCategory === "all" ? undefined : selectedCategory,
          min_price: minPrice || undefined,
          max_price: maxPrice || undefined,
          min_rating: minRating || undefined,
          search: searchQuery || undefined,
          sort: sortBy,
          page: currentPage,
          per_page: PRODUCTS_PER_PAGE
        };
        const response = await getProducts(params);
        setProducts(response.data.products);
        setTotalProducts(response.data.total);
        setTotalPages(response.data.total_pages);
      } catch (error) {
        console.error("Error fetching products:", error);
      } finally {
        setLoading(false);
      }
    };
    
    fetchProducts();
  }, [selectedCategory, minPrice, maxPrice, minRating, sortBy, currentPage, searchQuery]);


  // (SidebarContent has been moved outside to prevent re-mounting on every render)

  return (
    <div className="max-w-container mx-auto px-4 py-6">

      {/* ── PAGE HEADER ─────────────────────────────────────────────────── */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-text-primary">
          {searchQuery ? `Results for "${searchQuery}"` : "All Products"}
        </h1>
        <p className="text-sm text-text-secondary mt-1">
          {totalProducts} product{totalProducts !== 1 ? "s" : ""} found
        </p>
      </div>

      <div className="flex gap-6">

        {/* ── DESKTOP SIDEBAR ─────────────────────────────────────────── */}
        {/* Hidden on mobile; always visible on md+ */}
        <aside className="hidden md:block w-56 flex-shrink-0">
          <div className="bg-white rounded-lg border border-border p-5 sticky top-20">
            <h2 className="text-base font-semibold text-text-primary mb-4">Filters</h2>
            <SidebarContent 
              categories={categories}
              selectedCategory={selectedCategory}
              minPrice={minPrice}
              maxPrice={maxPrice}
              minRating={minRating}
              updateParam={updateParam}
              setSearchParams={setSearchParams}
            />
          </div>
        </aside>

        {/* ── MAIN CONTENT ────────────────────────────────────────────── */}
        <div className="flex-1 min-w-0">

          {/* ── TOOLBAR: Search + Sort + Mobile Filter Toggle ─────────── */}
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3 mb-5">

            {/* Search form */}
            <form onSubmit={handleSearchSubmit} className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-secondary pointer-events-none" />
              <input
                type="text"
                value={localSearch}
                onChange={(e) => setLocalSearch(e.target.value)}
                placeholder="Search products..."
                className="w-full pl-9 pr-4 py-2 text-sm border border-border rounded-md
                           focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary"
              />
            </form>

            {/* Sort dropdown */}
            <select
              value={sortBy}
              onChange={(e) => updateParam("sort", e.target.value)}
              className="px-3 py-2 text-sm border border-border rounded-md
                         focus:outline-none focus:ring-2 focus:ring-primary/30
                         bg-white text-text-primary cursor-pointer"
            >
              {SORT_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>{opt.label}</option>
              ))}
            </select>

            {/* Mobile: Filter toggle button */}
            <button
              onClick={() => setIsSidebarOpen(true)}
              className="md:hidden flex items-center gap-2 px-3 py-2 text-sm border border-border
                         rounded-md text-text-secondary hover:border-primary hover:text-primary"
            >
              <SlidersHorizontal className="w-4 h-4" />
              Filters
            </button>
          </div>

          {/* ── PRODUCT GRID ─────────────────────────────────────────── */}
          {loading ? (
            <ProductGridSkeleton count={PRODUCTS_PER_PAGE} />
          ) : products.length === 0 ? (
            // Empty state when no products match the filters
            <EmptyState
              icon={<Search className="w-8 h-8" />}
              title="No products found"
              message="Try adjusting your filters or search query to find what you're looking for."
              actionLabel="Clear Filters"
              onAction={() => setSearchParams({})}
            />
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {products.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}

          {/* ── PAGINATION ─────────────────────────────────────────── */}
          <Pagination
            currentPage={currentPage}
            totalPages={totalPages}
            onPageChange={(page) => updateParam("page", String(page))}
          />
        </div>
      </div>

      {/* ── MOBILE FILTER DRAWER ────────────────────────────────────────── */}
      {isSidebarOpen && (
        <>
          {/* Dark backdrop */}
          <div
            className="fixed inset-0 bg-black/40 z-40"
            onClick={() => setIsSidebarOpen(false)}
          />
          {/* Slide-up panel from the bottom on mobile */}
          <div className="fixed bottom-0 left-0 right-0 bg-white rounded-t-2xl z-50 p-6 max-h-[80vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-base font-semibold text-text-primary">Filters</h2>
              <button onClick={() => setIsSidebarOpen(false)}>
                <X className="w-5 h-5 text-text-secondary" />
              </button>
            </div>
            <SidebarContent 
              categories={categories}
              selectedCategory={selectedCategory}
              minPrice={minPrice}
              maxPrice={maxPrice}
              minRating={minRating}
              updateParam={updateParam}
              setSearchParams={setSearchParams}
            />
            <button
              onClick={() => setIsSidebarOpen(false)}
              className="w-full mt-5 bg-primary text-white py-3 rounded-md font-medium text-sm"
            >
              Apply Filters
            </button>
          </div>
        </>
      )}
    </div>
  );
};

export default Products;
