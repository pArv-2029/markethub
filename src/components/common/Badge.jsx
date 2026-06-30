// ─────────────────────────────────────────────────────────────────────────────
// src/components/common/Badge.jsx
//
// PURPOSE:
//   A small colored label used to communicate status at a glance.
//   Examples: "Approved", "Pending", "Cancelled", "Processing"
//
// PROPS:
//   variant — "success" | "error" | "warning" | "info" | "default"
//   size    — "sm" | "md" | "lg"
//   children — the text to display inside the badge
//
// USAGE EXAMPLES:
//   <Badge variant="success">Approved</Badge>
//   <Badge variant="warning" size="sm">Pending</Badge>
//   <Badge variant="error">Rejected</Badge>
//   <Badge variant="info">Processing</Badge>
// ─────────────────────────────────────────────────────────────────────────────

import clsx from "clsx";

// ── STYLE MAPS ───────────────────────────────────────────────────────────────
// Each variant has a background color and a matching text color.
// We intentionally use lighter backgrounds (e.g. green-100) with darker text
// (e.g. green-700) for readability — this is the standard "pill badge" pattern.

const VARIANT_STYLES = {
  // ✅ Used for: Approved, Delivered, In Stock
  success: "bg-green-100 text-green-700",

  // ❌ Used for: Rejected, Cancelled, Out of Stock, Error
  error: "bg-red-100 text-red-700",

  // 🟡 Used for: Pending, Review Required
  warning: "bg-yellow-100 text-yellow-700",

  // 🔵 Used for: Processing, Informational
  info: "bg-blue-100 text-blue-700",

  // ⬜ Used for: Neutral / no status
  default: "bg-gray-100 text-gray-600",
};

// Different sizes control padding and font size
const SIZE_STYLES = {
  sm: "px-2 py-0.5 text-xs",   // extra small — used in dense tables
  md: "px-2.5 py-1 text-xs",   // default — used in most places
  lg: "px-3 py-1.5 text-sm",   // larger — used as standalone status labels
};


// ── COMPONENT ─────────────────────────────────────────────────────────────────

const Badge = ({
  children,           // the status text to display
  variant = "default",// which color set to use
  size = "md",        // how big the badge is
  className = "",     // optional extra classes from parent
}) => {
  return (
    <span
      className={clsx(
        // BASE: inline pill shape with slightly bold text
        "inline-flex items-center font-medium rounded-full",

        // Apply the correct color set for this variant
        VARIANT_STYLES[variant],

        // Apply the correct size
        SIZE_STYLES[size],

        // Allow parent to add extra classes for one-off adjustments
        className
      )}
    >
      {children}
    </span>
  );
};

export default Badge;
