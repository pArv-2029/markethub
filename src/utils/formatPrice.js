// ─────────────────────────────────────────────────────────────────────────────
// src/utils/formatPrice.js
//
// PURPOSE:
//   Format a raw number (e.g. 24999) into a readable Indian Rupee string.
//   Using Intl.NumberFormat gives us proper locale-aware formatting for free.
//
// USAGE:
//   formatPrice(24999)  →  "₹24,999"
//   formatPrice(1000000) → "₹10,00,000"  (Indian number grouping)
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Formats a number as an Indian Rupee price string.
 * @param {number} amount - The raw price in rupees (e.g. 24999)
 * @returns {string} Formatted price string (e.g. "₹24,999")
 */
export const formatPrice = (amount) => {
  return new Intl.NumberFormat("en-IN", {
    style:    "currency",
    currency: "INR",
    // No decimal places — prices in the spec are whole rupees
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
};

/**
 * Calculates the discount percentage between original and sale price.
 * @param {number} original - The original (MRP) price
 * @param {number} sale     - The sale (current) price
 * @returns {number} Discount percentage rounded to nearest integer (e.g. 17)
 */
export const getDiscountPercent = (original, sale) => {
  if (!original || original <= sale) return 0;
  return Math.round(((original - sale) / original) * 100);
};
