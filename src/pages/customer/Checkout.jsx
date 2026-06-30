// ─────────────────────────────────────────────────────────────────────────────
// src/pages/customer/Checkout.jsx
//
// PURPOSE:
//   The checkout page. Left side: delivery address + payment method form.
//   Right side: read-only order review (items + total) from the cart store.
//
// FLOW:
//   1. User fills in address form + selects payment method
//   2. Zod validates all fields
//   3. On submit: simulate placing order → clear cart → redirect to /orders
//
// IMPORTANT:
//   Cart items are read from cartStore (read-only here — no editing).
//   After order is placed, clearCart() is called to empty the cart.
// ─────────────────────────────────────────────────────────────────────────────

import { useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { CheckCircle } from "lucide-react";
import toast from "react-hot-toast";

import Input from "../../components/common/Input";
import Button from "../../components/common/Button";
import EmptyState from "../../components/common/EmptyState";
import { formatPrice } from "../../utils/formatPrice";
import useCartStore from "../../stores/cartStore";

// ── VALIDATION SCHEMA ─────────────────────────────────────────────────────────

const checkoutSchema = z.object({
  // Delivery address fields
  fullName: z.string().min(2, "Full name is required"),
  phone:    z.string()
              .length(10, "Phone number must be exactly 10 digits")
              .regex(/^\d+$/, "Phone number must contain only digits"),
  address:  z.string().min(10, "Please enter a complete address"),
  city:     z.string().min(2, "City is required"),
  state:    z.string().min(2, "State is required"),
  pincode:  z.string()
              .length(6, "Pincode must be exactly 6 digits")
              .regex(/^\d+$/, "Pincode must contain only digits"),

  // Payment method
  paymentMethod: z.enum(["cod", "online"], {
    errorMap: () => ({ message: "Please select a payment method" }),
  }),
});


import { placeOrder } from "../../api/orders";


// ── COMPONENT ─────────────────────────────────────────────────────────────────

const Checkout = () => {
  const navigate = useNavigate();

  // Read cart data — used for the right-side order review panel
  const items      = useCartStore((state) => state.items);
  const totalPrice = useCartStore((state) => state.totalPrice());
  const totalItems = useCartStore((state) => state.totalItems());
  const clearCart  = useCartStore((state) => state.clearCart);

  const shippingCost = totalPrice >= 500 ? 0 : 49;
  const grandTotal   = totalPrice + shippingCost;

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(checkoutSchema),
    defaultValues: { paymentMethod: "cod" }, // Cash on Delivery is the default
  });

  const selectedPayment = watch("paymentMethod");

  // ── SUBMIT HANDLER ──────────────────────────────────────────────────────
  const onSubmit = async (data) => {
    try {
      const payload = {
        items: items.map(item => ({ product_id: item.id, quantity: item.quantity })),
        shipping: {
          name: data.fullName,
          phone: data.phone,
          address: data.address,
          city: data.city,
          state: data.state,
          pincode: data.pincode
        },
        payment_method: data.paymentMethod
      };

      const response = await placeOrder(payload);

      // Clear the cart after successful order placement
      clearCart();

      // Show success feedback
      toast.success(`Order #${response.data.id} placed successfully! 🎉`);

      // Redirect to orders page
      navigate("/orders");

    } catch (error) {
      toast.error(error.response?.data?.error || "Failed to place order. Please try again.");
    }
  };

  // If cart is empty (user navigated directly to /checkout), show empty state
  if (items.length === 0) {
    return (
      <div className="max-w-container mx-auto px-4 py-6">
        <EmptyState
          icon={<CheckCircle className="w-9 h-9" />}
          title="Nothing to checkout"
          message="Your cart is empty. Add some products first!"
          actionLabel="Browse Products"
          onAction={() => navigate("/products")}
        />
      </div>
    );
  }

  return (
    <div className="max-w-container mx-auto px-4 py-6">
      <h1 className="text-2xl font-bold text-text-primary mb-6">Checkout</h1>

      {/* Two-column layout on desktop */}
      <div className="flex flex-col lg:flex-row gap-6 items-start">

        {/* ── LEFT: DELIVERY FORM ──────────────────────────────────────── */}
        <form
          onSubmit={handleSubmit(onSubmit)}
          className="flex-1 min-w-0 space-y-6"
          noValidate
        >
          {/* ── DELIVERY ADDRESS CARD ─────────────────────────────────── */}
          <div className="bg-white rounded-lg border border-border p-5">
            <h2 className="text-base font-semibold text-text-primary mb-5">
              📦 Delivery Address
            </h2>

            <div className="space-y-4">
              {/* Full name */}
              <Input
                id="fullName"
                label="Full Name"
                placeholder="e.g. Rajesh Kumar"
                error={errors.fullName?.message}
                {...register("fullName")}
              />

              {/* Phone */}
              <Input
                id="phone"
                label="Phone Number"
                type="tel"
                placeholder="10-digit mobile number"
                error={errors.phone?.message}
                {...register("phone")}
              />

              {/* Address */}
              <div className="flex flex-col gap-1">
                <label htmlFor="address" className="text-sm font-medium text-text-primary">
                  Address
                </label>
                <textarea
                  id="address"
                  rows={3}
                  placeholder="House/Flat no., Street, Locality..."
                  className={`w-full px-4 py-2 text-sm border rounded-md resize-none
                             focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary
                             placeholder:text-text-secondary
                             ${errors.address ? "border-error" : "border-border"}`}
                  {...register("address")}
                />
                {errors.address && (
                  <p className="text-xs text-error" role="alert">{errors.address.message}</p>
                )}
              </div>

              {/* City + State in a row */}
              <div className="grid grid-cols-2 gap-4">
                <Input
                  id="city"
                  label="City"
                  placeholder="e.g. Mumbai"
                  error={errors.city?.message}
                  {...register("city")}
                />
                <Input
                  id="state"
                  label="State"
                  placeholder="e.g. Maharashtra"
                  error={errors.state?.message}
                  {...register("state")}
                />
              </div>

              {/* Pincode */}
              <Input
                id="pincode"
                label="Pincode"
                placeholder="6-digit pincode"
                error={errors.pincode?.message}
                {...register("pincode")}
              />
            </div>
          </div>

          {/* ── PAYMENT METHOD CARD ───────────────────────────────────── */}
          <div className="bg-white rounded-lg border border-border p-5">
            <h2 className="text-base font-semibold text-text-primary mb-5">
              💳 Payment Method
            </h2>

            <div className="space-y-3">
              {/* Cash on Delivery option */}
              <label
                className={`flex items-center gap-3 p-3 rounded-md border cursor-pointer transition-colors
                  ${selectedPayment === "cod"
                    ? "border-primary bg-primary-light"
                    : "border-border hover:border-gray-300"
                  }`}
              >
                <input
                  type="radio"
                  value="cod"
                  className="accent-primary"
                  {...register("paymentMethod")}
                />
                <div>
                  <p className="text-sm font-medium text-text-primary">Cash on Delivery</p>
                  <p className="text-xs text-text-secondary">Pay when your order arrives</p>
                </div>
              </label>

              {/* Online Payment option — disabled with "coming soon" label */}
              <label className="flex items-center gap-3 p-3 rounded-md border border-border cursor-not-allowed opacity-50">
                <input type="radio" value="online" disabled className="accent-primary" />
                <div>
                  <p className="text-sm font-medium text-text-primary">
                    Online Payment
                    <span className="ml-2 text-xs bg-secondary/20 text-secondary px-2 py-0.5 rounded-full font-medium">
                      Coming Soon
                    </span>
                  </p>
                  <p className="text-xs text-text-secondary">UPI, Cards, Net Banking</p>
                </div>
              </label>
            </div>
            {errors.paymentMethod && (
              <p className="text-xs text-error mt-2">{errors.paymentMethod.message}</p>
            )}
          </div>

          {/* SUBMIT BUTTON (inside form so pressing Enter works) */}
          <Button
            type="submit"
            variant="primary"
            size="lg"
            fullWidth
            loading={isSubmitting}
            icon={<CheckCircle className="w-4 h-4" />}
          >
            {isSubmitting ? "Placing Order..." : "Place Order"}
          </Button>
        </form>

        {/* ── RIGHT: ORDER REVIEW PANEL ─────────────────────────────────── */}
        <div className="w-full lg:w-80 flex-shrink-0 sticky top-24">
          <div className="bg-white rounded-lg border border-border p-5">
            <h2 className="text-base font-semibold text-text-primary mb-4">
              Order Review ({totalItems} item{totalItems !== 1 ? "s" : ""})
            </h2>

            {/* Item list */}
            <div className="space-y-3 mb-4">
              {items.map((item) => (
                <div key={item.id} className="flex items-center gap-3">
                  <img
                    src={item.image || "https://placehold.co/48x48?text=?"}
                    alt={item.name}
                    className="w-12 h-12 object-cover rounded border border-border flex-shrink-0"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-medium text-text-primary line-clamp-2">{item.name}</p>
                    <p className="text-xs text-text-secondary">
                      {formatPrice(item.price)} × {item.quantity}
                    </p>
                  </div>
                  <span className="text-xs font-semibold text-text-primary flex-shrink-0">
                    {formatPrice(item.price * item.quantity)}
                  </span>
                </div>
              ))}
            </div>

            {/* Price breakdown */}
            <div className="border-t border-border pt-4 space-y-2 text-sm">
              <div className="flex justify-between text-text-secondary">
                <span>Subtotal</span>
                <span className="font-medium text-text-primary">{formatPrice(totalPrice)}</span>
              </div>
              <div className="flex justify-between text-text-secondary">
                <span>Shipping</span>
                <span className={`font-medium ${shippingCost === 0 ? "text-success" : "text-text-primary"}`}>
                  {shippingCost === 0 ? "FREE" : formatPrice(shippingCost)}
                </span>
              </div>
              <div className="border-t border-border pt-2 flex justify-between">
                <span className="font-semibold text-text-primary">Total</span>
                <span className="font-bold text-lg text-text-primary">{formatPrice(grandTotal)}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Checkout;
