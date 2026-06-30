// ─────────────────────────────────────────────────────────────────────────────
// src/components/common/Pagination.jsx
//
// PURPOSE:
//   Page number navigation used at the bottom of the Products page.
//   Shows: [← Prev]  [1] [2] [3] ... [N]  [Next →]
//
// PROPS:
//   currentPage  — number: the active page (1-indexed)
//   totalPages   — number: total number of pages
//   onPageChange — function(pageNumber): called when a page is clicked
// ─────────────────────────────────────────────────────────────────────────────

import clsx from "clsx";
import { ChevronLeft, ChevronRight } from "lucide-react";

const Pagination = ({ currentPage, totalPages, onPageChange }) => {
  // Don't render pagination if there's only 1 page (or no pages)
  if (totalPages <= 1) return null;

  // ── BUILD PAGE NUMBER ARRAY ────────────────────────────────────────────────
  // We show at most 5 page numbers at a time to avoid clutter.
  // The logic calculates a "window" of pages centered on the current page.
  const getPageNumbers = () => {
    const delta = 2; // how many pages to show on each side of current
    const pages = [];

    // Range of pages we want to show
    const rangeStart = Math.max(1, currentPage - delta);
    const rangeEnd   = Math.min(totalPages, currentPage + delta);

    // Add the first page + "..." gap if needed
    if (rangeStart > 1) {
      pages.push(1);
      if (rangeStart > 2) pages.push("..."); // gap between 1 and rangeStart
    }

    // Add all pages in the window
    for (let i = rangeStart; i <= rangeEnd; i++) {
      pages.push(i);
    }

    // Add "..." gap + last page if needed
    if (rangeEnd < totalPages) {
      if (rangeEnd < totalPages - 1) pages.push("..."); // gap
      pages.push(totalPages);
    }

    return pages;
  };

  const pageNumbers = getPageNumbers();

  return (
    <div className="flex items-center justify-center gap-1 mt-8">

      {/* ← PREV BUTTON */}
      <button
        onClick={() => onPageChange(currentPage - 1)}
        disabled={currentPage === 1}
        className="flex items-center gap-1 px-3 py-2 text-sm font-medium rounded-md
                   text-text-secondary border border-border
                   hover:bg-primary-light hover:text-primary hover:border-primary
                   disabled:opacity-40 disabled:cursor-not-allowed
                   transition-colors"
      >
        <ChevronLeft className="w-4 h-4" />
        Prev
      </button>

      {/* PAGE NUMBER BUTTONS */}
      {pageNumbers.map((page, index) =>
        page === "..." ? (
          // Ellipsis — not clickable
          <span key={`ellipsis-${index}`} className="px-3 py-2 text-sm text-text-secondary">
            ...
          </span>
        ) : (
          <button
            key={page}
            onClick={() => onPageChange(page)}
            className={clsx(
              "w-9 h-9 text-sm font-medium rounded-md transition-colors",
              page === currentPage
                ? "bg-primary text-white"                           // active page
                : "text-text-secondary border border-border hover:bg-primary-light hover:text-primary" // inactive
            )}
          >
            {page}
          </button>
        )
      )}

      {/* NEXT → BUTTON */}
      <button
        onClick={() => onPageChange(currentPage + 1)}
        disabled={currentPage === totalPages}
        className="flex items-center gap-1 px-3 py-2 text-sm font-medium rounded-md
                   text-text-secondary border border-border
                   hover:bg-primary-light hover:text-primary hover:border-primary
                   disabled:opacity-40 disabled:cursor-not-allowed
                   transition-colors"
      >
        Next
        <ChevronRight className="w-4 h-4" />
      </button>
    </div>
  );
};

export default Pagination;
