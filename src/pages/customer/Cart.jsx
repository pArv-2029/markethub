// ─────────────────────────────────────────────────────────────────────────────
// src/pages/customer/Cart.jsx
//
// PURPOSE:
//   The shopping cart page. Reads directly from cartStore and renders:
//   - Left: List of cart items with qty controls and remove buttons
//   - Right: Order summary (subtotal, shipping, total) + Checkout button
//
// KEY PRINCIPLE:
//   This component has ZERO local state for cart data. Everything comes from
//   cartStore. When the user clicks +/- or Remove, they call store actions,
//   and the component re-renders automatically with the new data.
//   This is the core benefit of a global store.
// ─────────────────────────────────────────────────────────────────────────────

import { Link, useNavigate } from "react-router-dom";
import { Minus, Plus, Trash2, ShoppingCart, ArrowRight } from "lucide-react";
import toast from "react-hot-toast";

import useCartStore from "../../stores/cartStore";
import Button from "../../components/common/Button";
import EmptyState from "../../components/common/EmptyState";
import { formatPrice } from "../../utils/formatPrice";

// Free shipping threshold
const FREE_SHIPPING_THRESHOLD = 500;


// ── CART ITEM ROW ─────────────────────────────────────────────────────────────
// A single product row in the cart list.
// Receives the item and the store actions as props from the parent.

const CartItemRow = ({ item, onUpdateQuantity, onRemove }) => {
  const lineTotal = item.price * item.quantity; // total for this line (price × qty)

  return (
    <div className="flex gap-4 p-4 bg-white rounded-lg border border-border">
      {/* Product image — clicking it navigates to the product detail page */}
      <Link to={`/products/${item.id}`} className="flex-shrink-0">
        <img
          src={item.image || "https://placehold.co/80x80?text=?"}
          alt={item.name}
          className="w-20 h-20 object-cover rounded-md border border-border"
        />
      </Link>

      {/* Product info + controls */}
      <div className="flex-1 min-w-0 space-y-2">
        {/* Product name */}
        <Link
          to={`/products/${item.id}`}
          className="text-sm font-semibold text-text-primary hover:text-primary transition-colors line-clamp-2"
        >
          {item.name}
        </Link>

        {/* Unit price */}
        <p className="text-sm text-text-secondary">
          {formatPrice(item.price)} each
        </p>

        {/* Bottom row: Qty controls + Line total + Remove */}
        <div className="flex items-center justify-between flex-wrap gap-3">

          {/* Quantity picker */}
          <div className="flex items-center border border-border rounded-md overflow-hidden">
            <button
              onClick={() => onUpdateQuantity(item.id, item.quantity - 1)}
              disabled={item.quantity <= 1}
              className="w-8 h-8 flex items-center justify-center hover:bg-primary-light
                         disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              aria-label="Decrease quantity"
            >
              <Minus className="w-3.5 h-3.5" />
            </button>
            <span className="w-9 text-center text-sm font-semibold text-text-primary border-x border-border py-1.5">
              {item.quantity}
            </span>
            <button
              onClick={() => onUpdateQuantity(item.id, item.quantity + 1)}
              className="w-8 h-8 flex items-center justify-center hover:bg-primary-light transition-colors"
              aria-label="Increase quantity"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Line total */}
          <span className="text-sm font-bold text-text-primary">
            {formatPrice(lineTotal)}
          </span>

          {/* Remove button */}
          <button
            onClick={() => onRemove(item.id, item.name)}
            className="flex items-center gap-1.5 text-xs text-error hover:underline transition-colors"
            aria-label={`Remove ${item.name} from cart`}
          >
            <Trash2 className="w-3.5 h-3.5" />
            Remove
          </button>
        </div>
      </div>
    </div>
  );
};


// ── MAIN CART PAGE ────────────────────────────────────────────────────────────

const Cart = () => {
  const navigate = useNavigate();

  // Read everything we need from the cart store
  // Using individual selectors (not the whole store) for optimal re-renders
  const items          = useCartStore((state) => state.items);
  const removeItem     = useCartStore((state) => state.removeItem);
  const updateQuantity = useCartStore((state) => state.updateQuantity);
  const totalItems     = useCartStore((state) => state.totalItems());
  const totalPrice     = useCartStore((state) => state.totalPrice());

  // ── HANDLERS ────────────────────────────────────────────────────────────
  const handleRemove = (productId, productName) => {
    removeItem(productId);
    toast.success(`"${productName}" removed from cart`);
  };

  const handleUpdateQty = (productId, newQty) => {
    // cartStore handles qty <= 0 by removing the item automatically
    updateQuantity(productId, newQty);
  };

  // ── COMPUTED VALUES ──────────────────────────────────────────────────────
  const shippingCost = totalPrice >= FREE_SHIPPING_THRESHOLD ? 0 : 49; // ₹49 shipping
  const grandTotal   = totalPrice + shippingCost;

  // ── EMPTY CART ───────────────────────────────────────────────────────────
  if (items.length === 0) {
    return (
      <div className="max-w-container mx-auto px-4 py-6">
        <h1 className="text-2xl font-bold text-text-primary mb-6">My Cart</h1>
        <EmptyState
          icon={<ShoppingCart className="w-9 h-9" />}
          title="Your cart is empty"
          message="Looks like you haven't added anything yet. Browse our products and find something you love!"
          actionLabel="Browse Products"
          onAction={() => navigate("/products")}
        />
      </div>
    );
  }

  return (
    <div className="max-w-container mx-auto px-4 py-6">
      {/* Page header */}
      <h1 className="text-2xl font-bold text-text-primary mb-6">
        My Cart
        <span className="ml-2 text-base font-normal text-text-secondary">
          ({totalItems} item{totalItems !== 1 ? "s" : ""})
        </span>
      </h1>

      {/* Two-column layout: items on left, summary on right */}
      <div className="flex flex-col lg:flex-row gap-6 items-start">

        {/* ── LEFT: CART ITEMS ──────────────────────────────────────── */}
        <div className="flex-1 min-w-0 space-y-3">
          {items.map((item) => (
            <CartItemRow
              key={item.id}
              item={item}
              onUpdateQuantity={handleUpdateQty}
              onRemove={handleRemove}
            />
          ))}

          {/* Continue shopping link */}
          <Link
            to="/products"
            className="inline-flex items-center gap-2 text-sm text-primary hover:underline mt-2"
          >
            ← Continue Shopping
          </Link>
        </div>

        {/* ── RIGHT: ORDER SUMMARY ───────────────────────────────────── */}
        {/* `sticky top-24` keeps the summary panel visible as you scroll */}
        <div className="w-full lg:w-80 flex-shrink-0 sticky top-24">
          <div className="bg-white rounded-lg border border-border p-5 space-y-4">
            <h2 className="text-base font-semibold text-text-primary">Order Summary</h2>

            {/* Line items breakdown */}
            <div className="space-y-3 text-sm">
              {/* Subtotal */}
              <div className="flex justify-between text-text-secondary">
                <span>Subtotal ({totalItems} item{totalItems !== 1 ? "s" : ""})</span>
                <span className="font-medium text-text-primary">{formatPrice(totalPrice)}</span>
              </div>

              {/* Shipping */}
              <div className="flex justify-between text-text-secondary">
                <span>Shipping</span>
                {shippingCost === 0 ? (
                  <span className="font-medium text-success">FREE</span>
                ) : (
                  <span className="font-medium text-text-primary">{formatPrice(shippingCost)}</span>
                )}
              </div>

              {/* Free shipping progress message */}
              {shippingCost > 0 && (
                <p className="text-xs text-text-secondary bg-primary-light rounded px-3 py-2">
                  Add {formatPrice(FREE_SHIPPING_THRESHOLD - totalPrice)} more for free shipping!
                </p>
              )}

              {/* Divider */}
              <div className="border-t border-border pt-3" />

              {/* Grand total */}
              <div className="flex justify-between">
                <span className="font-semibold text-text-primary">Total</span>
                <span className="font-bold text-lg text-text-primary">{formatPrice(grandTotal)}</span>
              </div>
            </div>

            {/* Checkout CTA */}
            <Button
              variant="primary"
              size="lg"
              fullWidth
              icon={<ArrowRight className="w-4 h-4" />}
              onClick={() => navigate("/checkout")}
            >
              Proceed to Checkout
            </Button>

            {/* Trust badges */}
            <div className="text-center space-y-1">
              <p className="text-xs text-text-secondary">🔒 Secure 256-bit SSL encryption</p>
              <p className="text-xs text-text-secondary">🔄 Easy 30-day returns</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Cart;
