// ─────────────────────────────────────────────────────────────────────────────
// src/components/common/EmptyState.jsx
//
// PURPOSE:
//   A friendly placeholder shown when a list has no items to display.
//   Used in: Cart (empty cart), Products (no results), Orders (no orders).
//
// PROPS:
//   icon      — React node: a large icon above the message
//   title     — string: main message ("Your cart is empty")
//   message   — string: helpful subtext ("Add some products to get started")
//   actionLabel — string: CTA button label ("Browse Products")
//   onAction    — function: what happens when CTA is clicked
// ─────────────────────────────────────────────────────────────────────────────

import Button from "./Button";

const EmptyState = ({ icon, title, message, actionLabel, onAction }) => {
  return (
    <div className="flex flex-col items-center justify-center py-20 px-4 text-center">
      {/* Icon — passed in as a React node (e.g. a lucide-react icon) */}
      {icon && (
        <div className="w-20 h-20 bg-primary-light rounded-full flex items-center justify-center mb-5 text-primary">
          {icon}
        </div>
      )}

      {/* Title */}
      <h3 className="text-xl font-semibold text-text-primary mb-2">{title}</h3>

      {/* Subtext */}
      {message && (
        <p className="text-sm text-text-secondary max-w-sm mb-6">{message}</p>
      )}

      {/* CTA Button — only rendered if both label and handler are provided */}
      {actionLabel && onAction && (
        <Button variant="primary" onClick={onAction}>
          {actionLabel}
        </Button>
      )}
    </div>
  );
};

export default EmptyState;
