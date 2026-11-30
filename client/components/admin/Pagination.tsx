'use client';

import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

// Client-side pagination for the admin tables: every row is already loaded (so search, filters
// and sorting see all of them); only the visible slice changes.

export const PAGE_SIZE = 50;

/**
 * The current page of `items`. Goes back to the first page whenever `resetKey` changes (pass the
 * search, filters and sort), and stays put when only the items change, e.g. after saving a score.
 */
export function usePagination<T>(items: T[], resetKey: string) {
  const [page, setPage] = useState(0);
  const [lastResetKey, setLastResetKey] = useState(resetKey);

  // A new search / filter / sort starts from page 1. Adjusting state during render (rather than in
  // an effect) means the stale page is never shown.
  if (lastResetKey !== resetKey) {
    setLastResetKey(resetKey);
    setPage(0);
  }

  const pageCount = Math.max(1, Math.ceil(items.length / PAGE_SIZE));
  // If rows disappear (e.g. "Unscored only" after scoring the last one on a page), stay in range.
  const current = Math.min(page, pageCount - 1);
  const start = current * PAGE_SIZE;

  return {
    pageItems: items.slice(start, start + PAGE_SIZE),
    page: current,
    pageCount,
    setPage,
    /** 1-based range shown, for "Showing 51–100 of 800". */
    from: items.length === 0 ? 0 : start + 1,
    to: Math.min(start + PAGE_SIZE, items.length),
    total: items.length,
  };
}

type PaginationProps = {
  page: number;
  pageCount: number;
  from: number;
  to: number;
  total: number;
  onPageChange: (page: number) => void;
  className?: string;
};

export function Pagination({ page, pageCount, from, to, total, onPageChange, className }: PaginationProps) {
  if (pageCount <= 1) return null;

  const button =
    "flex items-center gap-1 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-sm font-medium text-slate-600 transition-colors hover:border-slate-300 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-40";

  return (
    <nav
      aria-label="Pagination"
      className={cn("flex items-center justify-between gap-4 border-t border-slate-200 px-5 py-3 sm:px-6", className)}
    >
      <p className="text-sm text-slate-500">
        Showing <span className="font-medium text-slate-900">{from}–{to}</span> of{" "}
        <span className="font-medium text-slate-900">{total}</span>
      </p>
      <div className="flex items-center gap-2">
        <button type="button" className={button} onClick={() => onPageChange(page - 1)} disabled={page === 0}>
          <ChevronLeft className="h-4 w-4" />
          Previous
        </button>
        <span className="text-sm tabular-nums text-slate-500">
          Page {page + 1} of {pageCount}
        </span>
        <button
          type="button"
          className={button}
          onClick={() => onPageChange(page + 1)}
          disabled={page >= pageCount - 1}
        >
          Next
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>
    </nav>
  );
}
