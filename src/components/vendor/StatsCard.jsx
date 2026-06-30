// ─────────────────────────────────────────────────────────────────────────────
// src/components/vendor/StatsCard.jsx
//
// PURPOSE:
//   A single metric card used in both Vendor and Admin dashboards.
//   Displays an icon, a label, a primary value, and an optional trend line.
//
// PROPS:
//   icon       — React node: icon component (e.g. <Package className="w-5 h-5" />)
//   label      — string: metric name (e.g. "Total Products")
//   value      — string | number: the main displayed number (e.g. "12" or "₹45,000")
//   change     — string: optional trend text (e.g. "+3 this week")
//   changeType — "positive" | "negative" | "neutral": color of the trend text
//   color      — "indigo" | "green" | "amber" | "blue": accent color for the icon bg
// ─────────────────────────────────────────────────────────────────────────────

import clsx from "clsx";

// Maps the `color` prop to Tailwind background and text classes for the icon wrapper
const COLOR_STYLES = {
  indigo: "bg-primary-light text-primary",
  green:  "bg-green-100 text-green-600",
  amber:  "bg-amber-100 text-amber-600",
  blue:   "bg-blue-100 text-blue-600",
  red:    "bg-red-100 text-red-600",
};

// Maps the `changeType` prop to a text color
const CHANGE_COLORS = {
  positive: "text-success",
  negative: "text-error",
  neutral:  "text-text-secondary",
};

const StatsCard = ({
  icon,
  label,
  value,
  change,
  changeType = "neutral",
  color = "indigo",
}) => {
  return (
    <div className="bg-white rounded-lg border border-border p-5 shadow-sm
                    hover:shadow-md transition-shadow duration-200">
      <div className="flex items-start justify-between">

        {/* Left: Label + Big Value + Change */}
        <div className="space-y-1">
          <p className="text-sm text-text-secondary font-medium">{label}</p>
          <p className="text-2xl font-bold text-text-primary">{value}</p>
          {/* Optional trend / change text */}
          {change && (
            <p className={clsx("text-xs font-medium", CHANGE_COLORS[changeType])}>
              {change}
            </p>
          )}
        </div>

        {/* Right: Icon in a colored circle */}
        <div className={clsx("w-11 h-11 rounded-lg flex items-center justify-center flex-shrink-0", COLOR_STYLES[color])}>
          {icon}
        </div>
      </div>
    </div>
  );
};

export default StatsCard;
