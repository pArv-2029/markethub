// ─────────────────────────────────────────────────────────────────────────────
// src/pages/public/Home.jsx
//
// PURPOSE:
//   The landing page of MarketHub. Displays:
//   1. Hero Banner     — gradient banner with tagline and CTA
//   2. Categories Bar  — horizontally scrollable category chips
//   3. Featured Products — 4-column grid of ProductCards
//   4. Vendor CTA Banner — "Become a seller" section
// ─────────────────────────────────────────────────────────────────────────────

import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowRight, Store } from "lucide-react";
import ProductCard from "../../components/product/ProductCard";
import Button from "../../components/common/Button";
import { getProducts, getCategories } from "../../api/products";

// ── COMPONENT ─────────────────────────────────────────────────────────────────

const Home = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [featuredProducts, setFeaturedProducts] = useState([]);
  const [categories, setCategories] = useState([]);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [prodRes, catRes] = await Promise.all([
          getProducts({ per_page: 8 }),
          getCategories()
        ]);
        setFeaturedProducts(prodRes.data.products);
        
        // Add "All" to the start of the list
        setCategories([{ id: "all", name: "All" }, ...catRes.data]);
      } catch (error) {
        console.error("Failed to fetch home data:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  // Handler for clicking a category chip → navigates to /products filtered by category
  const handleCategoryClick = (categoryId) => {
    if (categoryId === "all") {
      navigate("/products");
    } else {
      navigate(`/products?category=${categoryId}`);
    }
  };

  return (
    <div className="space-y-0">

      {/* ══════════════════════════════════════════════════════════════════════
          SECTION 1: HERO BANNER
          Full-width gradient banner with tagline and CTA button.
      ══════════════════════════════════════════════════════════════════════ */}
      <section
        className="relative overflow-hidden"
        style={{
          // Diagonal gradient from indigo (brand) to purple
          background: "linear-gradient(135deg, #4F46E5 0%, #7C3AED 50%, #4338CA 100%)",
        }}
      >
        {/* Decorative blurred circles in the background for depth */}
        <div className="absolute top-0 right-0 w-96 h-96 bg-white/5 rounded-full -translate-y-1/2 translate-x-1/2" />
        <div className="absolute bottom-0 left-0 w-64 h-64 bg-white/5 rounded-full translate-y-1/2 -translate-x-1/2" />

        {/* Hero content — centered */}
        <div className="relative max-w-container mx-auto px-4 py-24 text-center">
          {/* Eyebrow label above the headline */}
          <span className="inline-block bg-white/20 text-white text-sm font-medium
                           px-4 py-1.5 rounded-full mb-6 backdrop-blur-sm">
            ✨ India's Fastest Growing Marketplace
          </span>

          {/* Main headline */}
          <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold text-white mb-6 leading-tight">
            Shop Everything,
            <br />
            <span className="text-secondary">From Everyone</span>
          </h1>

          {/* Subheadline */}
          <p className="text-lg md:text-xl text-white/80 mb-10 max-w-2xl mx-auto">
            Discover millions of products from verified vendors across India.
            Best prices, fast delivery, easy returns.
          </p>

          {/* CTA Buttons */}
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link
              to="/products"
              className="inline-flex items-center gap-2 bg-white text-primary
                         font-semibold px-8 py-3.5 rounded-md
                         hover:bg-gray-100 transition-colors shadow-lg text-base"
            >
              Browse Products
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              to="/register"
              className="inline-flex items-center gap-2 bg-white/10 text-white
                         font-semibold px-8 py-3.5 rounded-md border border-white/30
                         hover:bg-white/20 transition-colors text-base backdrop-blur-sm"
            >
              Start Selling
              <Store className="w-4 h-4" />
            </Link>
          </div>

          {/* Trust indicators */}
          <div className="flex flex-wrap items-center justify-center gap-8 mt-12 text-white/70 text-sm">
            <span>✅ 10,000+ Products</span>
            <span>✅ 500+ Verified Vendors</span>
            <span>✅ Free Returns</span>
            <span>✅ Secure Payments</span>
          </div>
        </div>
      </section>


      {/* ══════════════════════════════════════════════════════════════════════
          SECTION 2: CATEGORIES BAR
          Horizontal scrollable row of category chips.
      ══════════════════════════════════════════════════════════════════════ */}
      <section className="bg-white border-b border-border">
        <div className="max-w-container mx-auto px-4 py-4">
          {/* `overflow-x-auto` enables horizontal scrolling on small screens.
              `scrollbar-thin` is our custom utility from index.css. */}
          <div className="flex items-center gap-3 overflow-x-auto scrollbar-thin pb-1">
            {categories.map((category) => (
              <button
                key={category.id}
                onClick={() => handleCategoryClick(category.id)}
                className="flex-shrink-0 px-5 py-2 rounded-full text-sm font-medium
                           border border-border bg-white text-text-secondary
                           hover:border-primary hover:text-primary hover:bg-primary-light
                           transition-colors whitespace-nowrap"
                // `flex-shrink-0` prevents chips from shrinking — keeps them full size
                // `whitespace-nowrap` prevents chip text from wrapping
              >
                {category.name}
              </button>
            ))}
          </div>
        </div>
      </section>


      {/* ══════════════════════════════════════════════════════════════════════
          SECTION 3: FEATURED PRODUCTS GRID
          4-column product grid showing 8 featured items.
      ══════════════════════════════════════════════════════════════════════ */}
      <section className="max-w-container mx-auto px-4 py-12">
        {/* Section header */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-2xl font-bold text-text-primary">Featured Products</h2>
            <p className="text-sm text-text-secondary mt-1">
              Handpicked by our team for you
            </p>
          </div>
          <Link
            to="/products"
            className="flex items-center gap-1 text-sm font-medium text-primary hover:underline"
          >
            View All
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {/* Product grid
            - 2 columns on mobile (grid-cols-2)
            - 3 columns on medium (md:grid-cols-3)
            - 4 columns on large (lg:grid-cols-4) */}
        {loading ? (
          <div className="flex justify-center items-center py-20">
            <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
          </div>
        ) : featuredProducts.length === 0 ? (
          <div className="text-center py-10 text-text-secondary">
            No featured products available.
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {featuredProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </section>


      {/* ══════════════════════════════════════════════════════════════════════
          SECTION 4: BECOME A VENDOR BANNER
          Encourages customers to sign up as sellers.
      ══════════════════════════════════════════════════════════════════════ */}
      <section className="bg-secondary/10 border-y border-secondary/20">
        <div className="max-w-container mx-auto px-4 py-16">
          <div className="flex flex-col md:flex-row items-center justify-between gap-8">

            {/* Left: Text content */}
            <div className="text-center md:text-left">
              {/* Icon */}
              <div className="w-14 h-14 bg-secondary/20 rounded-xl flex items-center justify-center mb-4 mx-auto md:mx-0">
                <Store className="w-7 h-7 text-secondary" />
              </div>
              <h2 className="text-2xl md:text-3xl font-bold text-text-primary mb-3">
                Start Selling on MarketHub Today
              </h2>
              <p className="text-text-secondary max-w-lg">
                Join 500+ vendors already earning on our platform. Set up your store in
                minutes and reach millions of buyers across India. Zero setup fee.
              </p>

              {/* Feature bullets */}
              <div className="flex flex-wrap gap-4 mt-5 text-sm text-text-secondary justify-center md:justify-start">
                <span>✅ Free to list products</span>
                <span>✅ Dashboard analytics</span>
                <span>✅ Fast payouts</span>
                <span>✅ Dedicated support</span>
              </div>
            </div>

            {/* Right: CTA button */}
            <div className="flex-shrink-0">
              <Link to="/register">
                <Button variant="primary" size="lg" icon={<ArrowRight className="w-4 h-4" />}>
                  Apply Now — It's Free
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>

    </div>
  );
};

export default Home;
