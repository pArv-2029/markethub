// ─────────────────────────────────────────────────────────────────────────────
// src/stores/cartStore.js
//
// PURPOSE:
//   Global shopping cart state managed by Zustand.
//   Persists to localStorage so cart survives page refreshes.
//
// CART ITEM SHAPE:
//   Each item in the `items` array looks like:
//   {
//     id:        number  — product ID (used as the unique key)
//     name:      string  — product name
//     price:     number  — price per unit in rupees (e.g. 24999)
//     image:     string  — URL of the first product image
//     quantity:  number  — how many the user wants (min: 1)
//     vendorId:  number  — which vendor sells this product
//   }
//
// COMPUTED VALUES:
//   `totalItems` and `totalPrice` are derived from `items` using `get()`.
//   They are not stored in state — they are calculated on the fly.
//   This avoids keeping derived data in sync manually.
// ─────────────────────────────────────────────────────────────────────────────

import { create } from "zustand";
import { persist } from "zustand/middleware";

const useCartStore = create(
  persist(
    // `get` gives us read access to the current state inside actions.
    // This is useful for computing derived values (totalItems, totalPrice).
    (set, get) => ({
      // ── STATE ──────────────────────────────────────────────────────────────

      // `items` is the single source of truth for the cart.
      // It starts as an empty array and grows as the user adds products.
      items: [],


      // ── ACTIONS ────────────────────────────────────────────────────────────

      /**
       * addItem — Add a product to the cart, or increase its quantity.
       *
       * Logic:
       *   - If the product is already in the cart → increase quantity by 1
       *   - If it's new → add it with quantity: 1
       *
       * @param {Object} product - The product object from the API response
       *   Expected shape: { id, name, price, images, vendor_id }
       *
       * Example usage (in a component):
       *   const { addItem } = useCartStore();
       *   addItem(productData);
       */
      addItem: (product) =>
        set((state) => {
          // Check if this product is already in the cart
          const existingItem = state.items.find((item) => item.id === product.id);

          if (existingItem) {
            // Product already in cart → just bump the quantity
            return {
              items: state.items.map((item) =>
                item.id === product.id
                  ? { ...item, quantity: item.quantity + 1 } // increment quantity
                  : item                                      // leave others unchanged
              ),
            };
          } else {
            // New product → append to cart with quantity: 1
            return {
              items: [
                ...state.items,        // keep existing items
                {
                  id:       product.id,
                  name:     product.name,
                  price:    product.price,
                  // Products may have multiple images; we use the first one
                  image:    product.images?.[0] ?? "",
                  quantity: 1,
                  vendorId: product.vendor_id,
                },
              ],
            };
          }
        }),

      /**
       * removeItem — Completely remove a product from the cart.
       *
       * @param {number} productId - The ID of the product to remove
       *
       * Example usage:
       *   const { removeItem } = useCartStore();
       *   removeItem(42);
       */
      removeItem: (productId) =>
        set((state) => ({
          // Keep every item whose ID does NOT match the one to remove
          items: state.items.filter((item) => item.id !== productId),
        })),

      /**
       * updateQuantity — Set the exact quantity for a product.
       * Used when the user types a number or clicks +/- buttons.
       *
       * If quantity <= 0, the item is automatically removed.
       *
       * @param {number} productId - The ID of the product to update
       * @param {number} quantity  - The new quantity (must be >= 1)
       *
       * Example usage:
       *   updateQuantity(42, 3); // set product 42's quantity to 3
       */
      updateQuantity: (productId, quantity) =>
        set((state) => {
          // If somehow quantity drops to 0 or below, remove the item entirely
          if (quantity <= 0) {
            return {
              items: state.items.filter((item) => item.id !== productId),
            };
          }
          // Otherwise update the quantity for the matching product
          return {
            items: state.items.map((item) =>
              item.id === productId
                ? { ...item, quantity } // overwrite quantity
                : item
            ),
          };
        }),

      /**
       * clearCart — Remove all items from the cart.
       * Called after a successful order placement.
       */
      clearCart: () => set({ items: [] }),


      // ── COMPUTED (DERIVED) VALUES ─────────────────────────────────────────
      // These use `get()` to read the current state and compute a result.
      // They are defined as getter functions so they always return the
      // latest value when called.

      /**
       * totalItems — Total count of all items in the cart.
       * Example: 2x iPhone + 1x Samsung = 3
       *
       * Usage in a component:
       *   const totalItems = useCartStore((state) => state.totalItems());
       */
      totalItems: () => {
        const { items } = get();
        // Sum up the quantity of every item in the cart
        return items.reduce((sum, item) => sum + item.quantity, 0);
      },

      /**
       * totalPrice — Total cost of all items in the cart (in rupees).
       * Example: (2 x 24999) + (1 x 19999) = 69997
       *
       * Usage in a component:
       *   const totalPrice = useCartStore((state) => state.totalPrice());
       */
      totalPrice: () => {
        const { items } = get();
        // Multiply each item's price by its quantity, then sum them all
        return items.reduce((sum, item) => sum + item.price * item.quantity, 0);
      },
    }),

    // ── PERSIST CONFIG ────────────────────────────────────────────────────
    {
      name: "markethub-cart", // localStorage key for the cart data
    }
  )
);

export default useCartStore;
