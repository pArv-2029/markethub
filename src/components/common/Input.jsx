// ─────────────────────────────────────────────────────────────────────────────
// src/components/common/Input.jsx
//
// PURPOSE:
//   A reusable form input component that wraps a native <input> element.
//   Handles label, error messages, and optional left/right icons in one place.
//   Designed to work seamlessly with React Hook Form via the `register` prop.
//
// PROPS:
//   label       — string: the text label displayed above the input
//   error       — string: error message shown below the input (red)
//   leftIcon    — React node: icon shown inside the left edge of the input
//   rightIcon   — React node: icon shown inside the right edge (e.g. show/hide password)
//   onRightIconClick — function: handler for clicking the right icon
//   id          — string: used for label's `htmlFor` and input's `id`
//   type        — standard HTML input type (text, email, password, number, etc.)
//   placeholder — string: placeholder text
//   disabled    — boolean: grays out the input
//   ...rest     — all other standard <input> props are spread through
//                 This is how React Hook Form's `register` works:
//                 `{...register("fieldName")}` spreads onChange, onBlur, ref etc.
//
// USAGE EXAMPLES:
//   Basic:
//     <Input id="email" label="Email" placeholder="you@example.com" type="email" />
//
//   With React Hook Form:
//     <Input id="email" label="Email" error={errors.email?.message}
//            {...register("email")} />
//
//   With left icon:
//     <Input label="Search" leftIcon={<SearchIcon className="w-4 h-4" />} />
//
//   Password with show/hide toggle:
//     <Input type={showPw ? "text" : "password"} rightIcon={<EyeIcon />}
//            onRightIconClick={() => setShowPw(!showPw)} />
// ─────────────────────────────────────────────────────────────────────────────

import { forwardRef } from "react";
import clsx from "clsx";

const Input = forwardRef(({
  label,              // Label text displayed above the input field
  error,              // Error string — shown in red below the input
  leftIcon,           // Optional icon rendered inside the left of the input
  rightIcon,          // Optional icon rendered inside the right (e.g. eye toggle)
  onRightIconClick,   // Click handler for the right icon button
  id,                 // Ties <label htmlFor> to <input id> for accessibility
  disabled = false,   // When true, input is read-only and visually grayed out
  className = "",     // Extra classes for the outer wrapper div
  ...rest             // Everything else (type, placeholder, onChange, etc.)
                      // Spread directly onto the <input> element
}, ref) => {
  return (
    // ── WRAPPER ─────────────────────────────────────────────────────────────
    // A simple vertical flex container that stacks label → input → error
    <div className={clsx("flex flex-col gap-1", className)}>

      {/* ── LABEL ─────────────────────────────────────────────────────────── */}
      {/* Only render the label if one was provided */}
      {label && (
        <label
          htmlFor={id}   // Clicking the label focuses the associated input
          className="text-sm font-medium text-text-primary"
        >
          {label}
        </label>
      )}

      {/* ── INPUT WRAPPER ─────────────────────────────────────────────────── */}
      {/* `relative` here lets us use `absolute` to position the icons inside */}
      <div className="relative">

        {/* ── LEFT ICON ────────────────────────────────────────────────────── */}
        {/* Positioned absolutely inside the input on the left side */}
        {leftIcon && (
          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-text-secondary pointer-events-none">
            {/* pointer-events-none: clicks pass through to the input underneath */}
            {leftIcon}
          </span>
        )}

        {/* ── THE ACTUAL INPUT ─────────────────────────────────────────────── */}
        <input
          ref={ref}
          id={id}
          disabled={disabled}
          // Build the class string conditionally based on icons and state
          className={clsx(
            // BASE STYLES — always applied
            "w-full rounded-md border text-sm text-text-primary",
            "bg-white placeholder:text-text-secondary",
            "transition-colors duration-150",
            "focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary",

            // Padding — adjusted when icons are present so text doesn't overlap
            leftIcon  ? "pl-10 pr-4" : "px-4", // extra left padding for left icon
            rightIcon ? "pr-10"      : "",       // extra right padding for right icon
            "py-2",                              // vertical padding stays the same

            // Border — red when there's a validation error, gray otherwise
            error
              ? "border-error focus:ring-error/30 focus:border-error" // error state
              : "border-border",                                        // normal state

            // Disabled — visually communicate that the field is inactive
            disabled && "bg-gray-50 cursor-not-allowed opacity-60"
          )}
          {...rest} // ← React Hook Form's register() output goes here
        />

        {/* ── RIGHT ICON ───────────────────────────────────────────────────── */}
        {/* Rendered as a button so it's keyboard-accessible (e.g. show/hide pw) */}
        {rightIcon && (
          <button
            type="button"              // Prevent accidental form submission
            onClick={onRightIconClick} // Handler from parent (e.g. toggle password)
            className="absolute right-3 top-1/2 -translate-y-1/2 text-text-secondary hover:text-text-primary"
            tabIndex={-1}  // Skip this in tab order — users tab to the input itself
          >
            {rightIcon}
          </button>
        )}
      </div>

      {/* ── ERROR MESSAGE ─────────────────────────────────────────────────── */}
      {/* Only render if `error` string is provided (non-empty) */}
      {error && (
        <p className="text-xs text-error" role="alert">
          {/* role="alert" announces the error to screen readers immediately */}
          {error}
        </p>
      )}
    </div>
  );
});

export default Input;
