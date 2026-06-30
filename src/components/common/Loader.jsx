// ─────────────────────────────────────────────────────────────────────────────
// src/components/common/Loader.jsx
//
// PURPOSE:
//   Reusable loading states. Two exported components:
//
//   1. Spinner      — simple rotating circle (used in buttons, inline loading)
//   2. ProductSkeleton — gray shimmer card placeholder (used while products load)
//   3. ProductGridSkeleton — renders N ProductSkeleton cards in a grid
//
// The shimmer animation is defined as a Tailwind `animate-pulse` utility.
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Spinner — a simple loading circle.
 * Size is controlled by the `size` prop (sm | md | lg).
 */
export const Spinner = ({ size = "md" }) => {
  const sizeClass = { sm: "w-4 h-4", md: "w-6 h-6", lg: "w-10 h-10" }[size];
  return (
    <div
      className={`${sizeClass} border-2 border-primary border-t-transparent rounded-full animate-spin`}
      role="status"
      aria-label="Loading"
    />
  );
};

/**
 * ProductSkeleton — a single shimmer placeholder that matches ProductCard's layout.
 * `animate-pulse` from Tailwind makes the gray blocks fade in and out.
 */
export const ProductSkeleton = () => (
  <div className="bg-white rounded-lg border border-border overflow-hidden animate-pulse">
    {/* Image placeholder */}
    <div className="aspect-square bg-gray-200" />
    {/* Text lines */}
    <div className="p-3 space-y-3">
      <div className="h-3.5 bg-gray-200 rounded w-full" />
      <div className="h-3.5 bg-gray-200 rounded w-2/3" />
      <div className="h-3 bg-gray-200 rounded w-1/2" />
      <div className="h-4 bg-gray-200 rounded w-1/3" />
      <div className="h-8 bg-gray-200 rounded w-full" />
    </div>
  </div>
);

/**
 * ProductGridSkeleton — renders `count` ProductSkeleton cards in a responsive grid.
 * @param {number} count — how many skeleton cards to show (default: 12)
 */
export const ProductGridSkeleton = ({ count = 12 }) => (
  <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
    {/* Array(count).fill(0) creates an array of `count` elements to map over */}
    {Array(count).fill(0).map((_, i) => (
      <ProductSkeleton key={i} />
    ))}
  </div>
);

// Default export is the Spinner for the most common use case
export default Spinner;
