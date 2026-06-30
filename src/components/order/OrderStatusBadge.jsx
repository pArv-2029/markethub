// ─────────────────────────────────────────────────────────────────────────────
// src/components/order/OrderStatusBadge.jsx
//
// PURPOSE:
//   A colored pill badge that shows an order's current status.
//   Maps each status string to a specific Badge variant and label.
//
// PROPS:
//   status — string: one of "pending" | "processing" | "shipped" |
//                           "delivered" | "cancelled"
//
// USAGE:
//   <OrderStatusBadge status="pending" />    → 🟡 yellow "Pending"
//   <OrderStatusBadge status="delivered" />  → 🟢 green  "Delivered"
// ─────────────────────────────────────────────────────────────────────────────

import Badge from "../common/Badge";

// Map each status value to its display config (badge variant + label + emoji)
const STATUS_CONFIG = {
  pending:    { variant: "warning", label: "Pending",    emoji: "🟡" },
  processing: { variant: "info",    label: "Processing", emoji: "🔵" },
  shipped:    { variant: "default", label: "Shipped",    emoji: "🟠" },
  delivered:  { variant: "success", label: "Delivered",  emoji: "🟢" },
  cancelled:  { variant: "error",   label: "Cancelled",  emoji: "🔴" },
};

const OrderStatusBadge = ({ status }) => {
  // Fall back to a generic display if we get an unknown status
  const config = STATUS_CONFIG[status] ?? { variant: "default", label: status, emoji: "⚪" };

  return (
    <Badge variant={config.variant}>
      {config.emoji} {config.label}
    </Badge>
  );
};

export default OrderStatusBadge;
