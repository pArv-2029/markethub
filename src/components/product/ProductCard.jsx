// ─────────────────────────────────────────────────────────────────────────────
// src/components/product/ProductCard.jsx
//
// PURPOSE:
//   A card that displays a single product in a grid or list view.
//   Used on the Home page (featured products) and the Products page.
//
// PROPS:
//   product — object with the following shape:
//     {
//       id:            number   — used for navigation and cart
//       name:          string   — product title (max 2 lines shown)
//       price:         number   — sale price in rupees
//       originalPrice: number   — MRP (used to show strikethrough + % off)
//       images:        string[] — array of image URLs; first one is shown
//       rating:        number   — 0–5 rating
//       reviewCount:   number   — total number of reviews
//       vendor:        { name: string } — who sells this product
//     }
//
// HOVER EFFECTS (from spec):
//   - Card lifts up (translateY -4px)
//   - Shadow increases
//   - Product image slightly zooms (scale 1.05)
//   All via Tailwind's `group` + `group-hover:` utilities.
// ─────────────────────────────────────────────────────────────────────────────

import { useNavigate } from "react-router-dom";
import { ShoppingCart } from "lucide-react";
import toast from "react-hot-toast";
import StarRating from "../common/StarRating";
import Button from "../common/Button";
import { formatPrice, getDiscountPercent } from "../../utils/formatPrice";
import useCartStore from "../../stores/cartStore";

const ProductCard = ({ product }) => {
  const navigate   = useNavigate();
  const addItem    = useCartStore((state) => state.addItem);

  // ── DERIVED VALUES ────────────────────────────────────────────────────────
  // Calculate the discount percentage once here so the JSX stays clean
  const discountPercent = getDiscountPercent(product.originalPrice, product.price);

  // Use product.primary_image directly from the API response
  // Fall back to a placeholder if none
  const imageUrl = product.primary_image || "https://placehold.co/400x400?text=No+Image";

  // ── HANDLERS ─────────────────────────────────────────────────────────────

  /**
   * handleCardClick — Navigates to the product detail page when the card is clicked.
   * We use the card as a whole clickable area, but the "Add to Cart" button
   * stops propagation so it doesn't trigger navigation.
   */
  const handleCardClick = () => {
    navigate(`/products/${product.id}`);
  };

  /**
   * handleAddToCart — Adds the product to the cart without navigating away.
   * e.stopPropagation() prevents the card's onClick from also firing.
   */
  const handleAddToCart = (e) => {
    e.stopPropagation(); // don't navigate to product detail when clicking Add to Cart
    addItem(product);
    toast.success(`"${product.name}" added to cart!`);
  };

  return (
    // ── CARD WRAPPER ─────────────────────────────────────────────────────
    // `group` class enables child elements to use `group-hover:` utilities.
    // The entire card is clickable via onClick on the outer div.
    // `cursor-pointer` signals it's clickable.
    <div
      onClick={handleCardClick}
      className="group bg-white rounded-lg border border-border cursor-pointer
                 shadow-sm overflow-hidden
                 transition-all duration-200 ease-out
                 hover:-translate-y-1 hover:shadow-md"
      // `hover:-translate-y-1` → lifts card 4px on hover (spec: translateY -4px)
      // `hover:shadow-md`      → increases shadow on hover
    >
      {/* ── PRODUCT IMAGE ────────────────────────────────────────────────── */}
      {/* `overflow-hidden` on the wrapper clips the zoomed image to the container */}
      <div className="relative w-full aspect-square overflow-hidden bg-gray-50">
        <img
          src={imageUrl}
          alt={product.name}
          // `object-cover` fills the square while preserving aspect ratio
          // `group-hover:scale-105` zooms the image when the card is hovered
          // `transition-transform` makes the zoom smooth
          className="w-full h-full object-cover
                     transition-transform duration-300 ease-out
                     group-hover:scale-105"
        />

        {/* Discount badge — only shown if there's a discount */}
        {discountPercent > 0 && (
          <span className="absolute top-2 left-2
                           bg-error text-white text-xs font-bold
                           px-2 py-0.5 rounded-full">
            {discountPercent}% off
          </span>
        )}
      </div>

      {/* ── CARD BODY ────────────────────────────────────────────────────── */}
      <div className="p-3 flex flex-col gap-2">

        {/* Product name — clamped to 2 lines with ellipsis (defined in index.css) */}
        <h3 className="text-sm font-semibold text-text-primary line-clamp-2 leading-snug">
          {product.name}
        </h3>

        {/* Vendor name — small gray text below the product name */}
        {product.vendor?.name && (
          <p className="text-xs text-text-secondary">
            by {product.vendor.name}
          </p>
        )}

        {/* Star rating row */}
        <StarRating
          rating={product.rating ?? 0}
          count={product.reviewCount}
          size="sm"
        />

        {/* ── PRICE ROW ─────────────────────────────────────────────────── */}
        <div className="flex items-baseline gap-2 flex-wrap">
          {/* Sale price — displayed prominently */}
          <span className="text-base font-bold text-text-primary">
            {formatPrice(product.price)}
          </span>

          {/* Original (MRP) price — shown with strikethrough if there's a discount */}
          {discountPercent > 0 && (
            <span className="text-xs text-text-secondary line-through">
              {formatPrice(product.originalPrice)}
            </span>
          )}
        </div>

        {/* ── ADD TO CART BUTTON ────────────────────────────────────────── */}
        {/* fullWidth → stretches to the card width.
            stopPropagation in handler prevents card click from firing. */}
        <Button
          variant="primary"
          size="sm"
          fullWidth
          icon={<ShoppingCart className="w-3.5 h-3.5" />}
          onClick={handleAddToCart}
        >
          Add to Cart
        </Button>
      </div>
    </div>
  );
};

export default ProductCard;
