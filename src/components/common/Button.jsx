// ─────────────────────────────────────────────────────────────────────────────
// src/components/common/Button.jsx
//
// PURPOSE:
//   A reusable button component used throughout the entire app.
//   Instead of writing Tailwind classes on every <button> manually, we define
//   all the variants here once and just pass a `variant` prop.
//
// PROPS:
//   variant   — "primary" | "secondary" | "danger" | "ghost"  (default: "primary")
//   size      — "sm" | "md" | "lg"                            (default: "md")
//   loading   — boolean: shows a spinner and disables the button
//   disabled  — boolean: grays out the button
//   fullWidth — boolean: makes the button 100% wide
//   icon      — React node: an icon to show on the left of the label
//   type      — "button" | "submit" | "reset"                 (default: "button")
//   onClick   — function: click handler
//   children  — the button label text
//
// USAGE EXAMPLES:
//   <Button>Save</Button>
//   <Button variant="danger" size="sm">Delete</Button>
//   <Button loading={isSubmitting} type="submit">Login</Button>
//   <Button variant="secondary" fullWidth icon={<PlusIcon />}>Add Product</Button>
// ─────────────────────────────────────────────────────────────────────────────

import clsx from "clsx"; // `clsx` merges class names conditionally — like classnames library

// ── STYLE MAPS ───────────────────────────────────────────────────────────────
// We define all the variant and size styles as plain objects here.
// This makes it easy to read and add new variants later.

// Each variant maps to a string of Tailwind utility classes
const VARIANT_STYLES = {
  // Solid indigo background — the default CTA button
  primary:
    "bg-primary text-white hover:bg-primary-dark focus:ring-primary/50",

  // White background with an indigo border — secondary action
  secondary:
    "bg-white text-primary border border-primary hover:bg-primary-light focus:ring-primary/30",

  // Red background — destructive actions (delete, cancel)
  danger:
    "bg-error text-white hover:bg-red-600 focus:ring-error/50",

  // No background — subtle text-only button
  ghost:
    "bg-transparent text-text-secondary hover:bg-gray-100 focus:ring-gray-300",
};

// Each size maps to padding and font-size classes
const SIZE_STYLES = {
  sm: "px-3 py-1.5 text-sm",  // Small — used in tables, tight spaces
  md: "px-4 py-2 text-sm",    // Medium — default for most buttons
  lg: "px-6 py-3 text-base",  // Large — hero CTAs, prominent actions
};


// ── COMPONENT ─────────────────────────────────────────────────────────────────

const Button = ({
  children,           // The button label (text or any React node)
  variant = "primary",// Which color/style to use
  size = "md",        // How big the button is
  loading = false,    // When true: show spinner, disable interaction
  disabled = false,   // When true: gray out, disable interaction
  fullWidth = false,  // When true: stretch to fill container width
  icon = null,        // Optional icon shown to the left of the label
  type = "button",    // HTML button type attribute
  onClick,            // Click handler passed from parent
  className = "",     // Allow parent to pass extra classes for one-off tweaks
}) => {
  // The button is non-interactive when it's loading OR explicitly disabled
  const isDisabled = loading || disabled;

  return (
    <button
      type={type}
      onClick={onClick}
      disabled={isDisabled}
      // clsx builds the final className string by joining all the pieces
      className={clsx(
        // ── BASE STYLES ─────────────────────────────────────────────────
        // These apply to every button regardless of variant/size
        "inline-flex items-center justify-center gap-2", // flex layout for icon + text
        "font-medium rounded-md",                        // typography + shape
        "transition-colors duration-150",                // smooth color transitions
        "focus:outline-none focus:ring-2",               // accessibility: visible focus ring

        // ── VARIANT ─────────────────────────────────────────────────────
        VARIANT_STYLES[variant],

        // ── SIZE ────────────────────────────────────────────────────────
        SIZE_STYLES[size],

        // ── CONDITIONAL MODIFIERS ───────────────────────────────────────
        fullWidth && "w-full",                  // stretch to container width
        isDisabled && "opacity-50 cursor-not-allowed", // visually disabled

        // ── CALLER OVERRIDES ────────────────────────────────────────────
        className // allow parent to add extra classes if needed
      )}
    >
      {/* ── LOADING SPINNER ─────────────────────────────────────────────── */}
      {/* When loading is true, show an animated spinner before the label. */}
      {/* The spinner is a circle with a transparent quarter, rotated by CSS. */}
      {loading && (
        <span
          className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin"
          aria-hidden="true" // screen readers don't need to announce the spinner
        />
      )}

      {/* ── LEFT ICON ───────────────────────────────────────────────────── */}
      {/* Only render the icon wrapper if an icon was actually passed in. */}
      {/* We don't show the icon while loading to keep the UI clean. */}
      {!loading && icon && (
        <span className="w-4 h-4" aria-hidden="true">
          {icon}
        </span>
      )}

      {/* ── LABEL ───────────────────────────────────────────────────────── */}
      {/* The main button text (children prop) */}
      {children}
    </button>
  );
};

export default Button;
