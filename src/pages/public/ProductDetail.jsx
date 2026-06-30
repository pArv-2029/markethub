// ─────────────────────────────────────────────────────────────────────────────
// src/pages/public/ProductDetail.jsx
//
// PURPOSE:
//   Full product detail page. Shown when user clicks a ProductCard.
//   URL: /products/:id
//
// LAYOUT (desktop):
//   Left:  Large main image + thumbnail row
//   Right: Name, rating, price (with strikethrough), vendor, qty picker, CTA buttons
//   Below: Tab switcher (Description | Reviews)
// ─────────────────────────────────────────────────────────────────────────────

import { useState, useEffect } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { ChevronRight, ShoppingCart, Zap, Minus, Plus, Star } from "lucide-react";
import toast from "react-hot-toast";

import StarRating from "../../components/common/StarRating";
import Badge from "../../components/common/Badge";
import Button from "../../components/common/Button";
import { formatPrice, getDiscountPercent } from "../../utils/formatPrice";
import useCartStore from "../../stores/cartStore";
import { getProduct, getProductReviews } from "../../api/products";




// ── COMPONENT ─────────────────────────────────────────────────────────────────

const ProductDetail = () => {
  const { id }     = useParams();       // get :id from the URL
  const navigate   = useNavigate();
  const addItem    = useCartStore((state) => state.addItem);

  // Local state
  const [product, setProduct]             = useState(null);
  const [reviews, setReviews]             = useState([]);
  const [loading, setLoading]             = useState(true);
  const [selectedImage, setSelectedImage] = useState(0); // index of the main image shown
  const [quantity, setQuantity]           = useState(1);  // user-selected quantity
  const [activeTab, setActiveTab]         = useState("description"); // "description" | "reviews"

  useEffect(() => {
    const fetchProductData = async () => {
      setLoading(true);
      try {
        const [productRes, reviewsRes] = await Promise.all([
          getProduct(id),
          getProductReviews(id)
        ]);
        setProduct(productRes.data);
        setReviews(reviewsRes.data.reviews);
      } catch (error) {
        console.error("Error fetching product details:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchProductData();
  }, [id]);

  if (loading) {
    return (
      <div className="max-w-container mx-auto px-4 py-20 text-center">
        <h2 className="text-2xl font-bold text-text-primary mb-3">Loading...</h2>
      </div>
    );
  }

  // ── PRODUCT NOT FOUND ────────────────────────────────────────────────────
  if (!product) {
    return (
      <div className="max-w-container mx-auto px-4 py-20 text-center">
        <h2 className="text-2xl font-bold text-text-primary mb-3">Product Not Found</h2>
        <p className="text-text-secondary mb-6">
          The product you're looking for doesn't exist or has been removed.
        </p>
        <Button onClick={() => navigate("/products")}>Browse Products</Button>
      </div>
    );
  }

  const discountPercent = getDiscountPercent(product.compare_price || product.price, product.price);

  // ── HANDLERS ──────────────────────────────────────────────────────────────
  const handleAddToCart = () => {
    // Add the product `quantity` times
    for (let i = 0; i < quantity; i++) {
      addItem(product);
    }
    toast.success(`${quantity}x "${product.name}" added to cart!`);
  };

  const handleBuyNow = () => {
    handleAddToCart();
    navigate("/cart"); // go directly to cart after adding
  };

  // Quantity picker — keep between 1 and available stock
  const decrementQty = () => setQuantity((q) => Math.max(1, q - 1));
  const incrementQty = () => setQuantity((q) => Math.min(product.stock, q + 1));

  return (
    <div className="max-w-container mx-auto px-4 py-6">

      {/* ── BREADCRUMB ─────────────────────────────────────────────────── */}
      <nav className="flex items-center gap-1.5 text-sm text-text-secondary mb-6">
        <Link to="/" className="hover:text-primary transition-colors">Home</Link>
        <ChevronRight className="w-3.5 h-3.5" />
        <Link to="/products" className="hover:text-primary transition-colors">Products</Link>
        <ChevronRight className="w-3.5 h-3.5" />
        <Link
          to={`/products?category=${product.category_id}`}
          className="hover:text-primary transition-colors capitalize"
        >
          {product.category_name}
        </Link>
        <ChevronRight className="w-3.5 h-3.5" />
        {/* Current page — truncated if long */}
        <span className="text-text-primary font-medium truncate max-w-xs">{product.name}</span>
      </nav>

      {/* ── MAIN SECTION: Image + Info ──────────────────────────────────── */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-10">

        {/* ── LEFT: IMAGES ────────────────────────────────────────────── */}
        <div className="space-y-3">
          {/* Main large image */}
          <div className="aspect-square rounded-xl overflow-hidden bg-gray-50 border border-border">
            {product.images && product.images.length > 0 ? (
              <img
                src={product.images[selectedImage]?.image_url}
                alt={`${product.name} — image ${selectedImage + 1}`}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center bg-gray-200 text-gray-500">
                No Image
              </div>
            )}
          </div>

          {/* Thumbnail row — clicking sets the main image */}
          {product.images && product.images.length > 1 && (
            <div className="flex gap-2">
              {product.images.map((img, index) => (
                <button
                  key={index}
                  onClick={() => setSelectedImage(index)}
                  className={`w-16 h-16 rounded-md overflow-hidden border-2 transition-colors flex-shrink-0
                    ${selectedImage === index
                      ? "border-primary"       // active thumbnail: indigo border
                      : "border-border hover:border-gray-300"
                    }`}
                >
                  <img src={img.image_url} alt={`Thumbnail ${index + 1}`} className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* ── RIGHT: PRODUCT INFO ─────────────────────────────────────── */}
        <div className="space-y-5">

          {/* Product name */}
          <h1 className="text-2xl font-bold text-text-primary leading-tight">
            {product.name}
          </h1>

          {/* Rating row */}
          <StarRating rating={product.avg_rating} count={product.review_count} size="md" />

          {/* ── PRICE BLOCK ──────────────────────────────────────────── */}
          <div className="bg-primary-light rounded-lg p-4 space-y-1">
            {/* Sale price */}
            <div className="flex items-baseline gap-3">
              <span className="text-3xl font-bold text-text-primary">
                {formatPrice(product.price)}
              </span>
              {/* Strikethrough original price */}
              {product.compare_price && product.compare_price > product.price && (
                <span className="text-base text-text-secondary line-through">
                  {formatPrice(product.compare_price)}
                </span>
              )}
              {/* Discount badge */}
              {discountPercent > 0 && (
                <Badge variant="error">{discountPercent}% off</Badge>
              )}
            </div>
            {product.compare_price && product.compare_price > product.price && (
              <p className="text-xs text-success font-medium">
                You save {formatPrice(product.compare_price - product.price)}
              </p>
            )}
          </div>

          {/* Sold by */}
          <div className="flex items-center gap-2">
            <span className="text-sm text-text-secondary">Sold by:</span>
            <span className="text-sm font-semibold text-primary">{product.vendor_name}</span>
          </div>

          {/* Stock status */}
          <div className="flex items-center gap-2">
            {product.stock > 0 ? (
              <>
                <span className="w-2 h-2 bg-success rounded-full" />
                <span className="text-sm text-success font-medium">
                  In Stock ({product.stock} left)
                </span>
              </>
            ) : (
              <>
                <span className="w-2 h-2 bg-error rounded-full" />
                <span className="text-sm text-error font-medium">Out of Stock</span>
              </>
            )}
          </div>

          {/* ── QUANTITY PICKER ──────────────────────────────────────── */}
          <div className="flex items-center gap-4">
            <span className="text-sm font-medium text-text-primary">Quantity:</span>
            <div className="flex items-center border border-border rounded-md overflow-hidden">
              {/* Minus button */}
              <button
                onClick={decrementQty}
                disabled={quantity <= 1}
                className="w-9 h-9 flex items-center justify-center
                           hover:bg-primary-light transition-colors
                           disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <Minus className="w-4 h-4" />
              </button>
              {/* Current quantity — not editable directly (use +/-) */}
              <span className="w-10 text-center text-sm font-semibold text-text-primary border-x border-border py-2">
                {quantity}
              </span>
              {/* Plus button */}
              <button
                onClick={incrementQty}
                disabled={quantity >= product.stock}
                className="w-9 h-9 flex items-center justify-center
                           hover:bg-primary-light transition-colors
                           disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* ── ACTION BUTTONS ───────────────────────────────────────── */}
          <div className="flex flex-col sm:flex-row gap-3">
            {/* Add to Cart — stays on this page */}
            <Button
              variant="secondary"
              size="lg"
              fullWidth
              icon={<ShoppingCart className="w-4 h-4" />}
              onClick={handleAddToCart}
              disabled={product.stock === 0}
            >
              Add to Cart
            </Button>
            {/* Buy Now — adds to cart and goes to checkout */}
            <Button
              variant="primary"
              size="lg"
              fullWidth
              icon={<Zap className="w-4 h-4" />}
              onClick={handleBuyNow}
              disabled={product.stock === 0}
            >
              Buy Now
            </Button>
          </div>
        </div>
      </div>

      {/* ── TAB SECTION: Description | Reviews ─────────────────────────── */}
      <div className="bg-white rounded-xl border border-border overflow-hidden">

        {/* Tab headers */}
        <div className="flex border-b border-border">
          {["description", "reviews"].map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-6 py-3.5 text-sm font-medium capitalize transition-colors
                ${activeTab === tab
                  ? "text-primary border-b-2 border-primary bg-primary-light"
                  : "text-text-secondary hover:text-text-primary"
                }`}
            >
              {tab} {tab === "reviews" ? `(${product.review_count})` : ""}
            </button>
          ))}
        </div>

        {/* Tab content */}
        <div className="p-6">
          {/* ── DESCRIPTION TAB ──────────────────────────────────────── */}
          {activeTab === "description" && (
            <div className="prose prose-sm max-w-none text-text-secondary leading-relaxed whitespace-pre-line">
              {product.description}
            </div>
          )}

          {/* ── REVIEWS TAB ──────────────────────────────────────────── */}
          {activeTab === "reviews" && (
            <div className="space-y-6">
              {/* Overall rating summary */}
              <div className="flex items-center gap-6 p-5 bg-background rounded-lg border border-border">
                <div className="text-center">
                  <p className="text-5xl font-bold text-text-primary">{product.avg_rating}</p>
                  <StarRating rating={product.avg_rating} showCount={false} size="md" />
                  <p className="text-xs text-text-secondary mt-1">{product.review_count} reviews</p>
                </div>
                <div className="flex-1 space-y-1.5">
                  {/* Rating bar breakdown (simplified — all bars are proportional to rating) */}
                  {[5, 4, 3, 2, 1].map((star) => (
                    <div key={star} className="flex items-center gap-2 text-xs text-text-secondary">
                      <span className="w-3">{star}</span>
                      <Star className="w-3 h-3 text-secondary fill-secondary" />
                      <div className="flex-1 bg-gray-200 rounded-full h-1.5 overflow-hidden">
                        <div
                          className="h-full bg-secondary rounded-full"
                          style={{ width: `${star === 5 ? 70 : star === 4 ? 20 : star === 3 ? 7 : 2}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Individual review cards */}
              <div className="space-y-4">
                {reviews.length === 0 ? (
                  <p className="text-sm text-text-secondary">No reviews yet. Be the first to review this product!</p>
                ) : (
                  reviews.map((review) => (
                    <div key={review.id} className="border border-border rounded-lg p-4">
                      <div className="flex items-start justify-between mb-2">
                        <div>
                          <p className="text-sm font-semibold text-text-primary">{review.username}</p>
                          <StarRating rating={review.rating} showCount={false} size="sm" />
                        </div>
                        <span className="text-xs text-text-secondary">
                          {new Date(review.created_at).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
                        </span>
                      </div>
                      <p className="text-sm text-text-secondary leading-relaxed">{review.comment}</p>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ProductDetail;
