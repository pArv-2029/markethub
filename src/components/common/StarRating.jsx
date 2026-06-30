// ─────────────────────────────────────────────────────────────────────────────
// src/components/common/StarRating.jsx
//
// PURPOSE:
//   Renders a row of 5 stars filled/empty based on a numeric rating.
//   Used in ProductCard, ProductDetail, and the Reviews section.
//
// PROPS:
//   rating    — number 0–5 (e.g. 4.2). Supports half stars visually.
//   count     — optional number: shows "(24)" next to the stars if provided
//   size      — "sm" | "md" | "lg" — controls star icon size
//   showCount — boolean (default true) — whether to show the review count
//
// USAGE:
//   <StarRating rating={4.2} count={24} />
//   <StarRating rating={3.5} size="sm" showCount={false} />
// ─────────────────────────────────────────────────────────────────────────────

// Star sizes in Tailwind classes
const SIZE_CLASSES = {
  sm: "w-3 h-3",
  md: "w-4 h-4",
  lg: "w-5 h-5",
};

const StarRating = ({
  rating = 0,
  count,
  size = "md",
  showCount = true,
}) => {
  // Round rating to nearest 0.5 for the "half star" display logic
  const roundedRating = Math.round(rating * 2) / 2;

  return (
    <div className="flex items-center gap-1">
      {/* Render 5 stars */}
      <div className="flex items-center gap-0.5">
        {[1, 2, 3, 4, 5].map((star) => (
          <StarIcon
            key={star}
            star={star}
            rating={roundedRating}
            sizeClass={SIZE_CLASSES[size]}
          />
        ))}
      </div>

      {/* Numeric rating value */}
      <span className="text-xs font-medium text-text-secondary">
        {rating.toFixed(1)}
      </span>

      {/* Review count — only shown if count is provided and showCount is true */}
      {showCount && count !== undefined && (
        <span className="text-xs text-text-secondary">
          ({count})
        </span>
      )}
    </div>
  );
};


// ── SINGLE STAR ICON ──────────────────────────────────────────────────────────
// Renders a single star: filled (gold), half-filled, or empty (gray).
// Uses SVG so we have full control over the fill — no icon library needed.

const StarIcon = ({ star, rating, sizeClass }) => {
  // Determine the fill state for this star position
  // star=1 means the first star, star=5 means the last star
  const isFull  = rating >= star;                        // fully filled
  const isHalf  = !isFull && rating >= star - 0.5;       // half filled

  return (
    <svg
      className={sizeClass}
      viewBox="0 0 20 20"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      {/* For half stars, we use a clipPath to show only the left half filled */}
      {isHalf && (
        <defs>
          {/* Each star needs a unique clip ID — we use the star position */}
          <clipPath id={`half-clip-${star}`}>
            {/* This rectangle covers only the left 50% of the star SVG */}
            <rect x="0" y="0" width="10" height="20" />
          </clipPath>
        </defs>
      )}

      {/* Gray background star — always rendered as the base */}
      <path
        d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z"
        fill="#E5E7EB" // gray-200 — empty star color
      />

      {/* Gold filled star — rendered on top, clipped to show full or half */}
      {(isFull || isHalf) && (
        <path
          d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z"
          fill="#F59E0B" // amber-500 — filled star color (matches our secondary color)
          // For half stars, apply the clip to only show the left half filled
          clipPath={isHalf ? `url(#half-clip-${star})` : undefined}
        />
      )}
    </svg>
  );
};

export default StarRating;
