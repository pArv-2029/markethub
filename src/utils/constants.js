// ─────────────────────────────────────────────────────────────────────────────
// src/utils/constants.js
//
// PURPOSE:
//   A single place for all "magic values" used across the app.
//   Keeping them here means changing a value once updates it everywhere.
// ─────────────────────────────────────────────────────────────────────────────



// Order status values — used by OrderStatusBadge to map status → color/label
export const ORDER_STATUS = {
  PENDING:    "pending",
  PROCESSING: "processing",
  SHIPPED:    "shipped",
  DELIVERED:  "delivered",
  CANCELLED:  "cancelled",
};

// Vendor account status values — used by route guards and profile pages
export const VENDOR_STATUS = {
  PENDING:  "pending",
  APPROVED: "approved",
  REJECTED: "rejected",
};

// User roles — used by route guards and conditional rendering
export const ROLES = {
  CUSTOMER: "customer",
  VENDOR:   "vendor",
  ADMIN:    "admin",
};

// Pagination defaults
export const PRODUCTS_PER_PAGE = 12;

// Image upload limits — used in ProductForm validation
export const MAX_IMAGES     = 4;
export const MAX_IMAGE_SIZE = 5 * 1024 * 1024; // 5MB in bytes
export const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/jpg", "image/png", "image/webp"];
