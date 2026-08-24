"use client";

import { PAGE_SIZE_OPTIONS } from "@/lib/useList";

function scrollListPageToTop() {
  if (typeof window === "undefined") return;
  window.scrollTo({ top: 0, left: 0, behavior: "auto" });
}

export function Pagination({
  page,
  pageSize,
  count,
  onPageChange,
  onPageSizeChange,
  pageSizeOptions = PAGE_SIZE_OPTIONS,
}: {
  page: number;
  pageSize: number;
  count: number;
  onPageChange: (page: number) => void;
  onPageSizeChange?: (pageSize: number) => void;
  pageSizeOptions?: number[];
}) {
  if (count === 0) return null;

  const totalPages = Math.max(1, Math.ceil(count / pageSize));
  const currentPage = Math.min(Math.max(1, page), totalPages);
  const startItem = (currentPage - 1) * pageSize + 1;
  const endItem = Math.min(currentPage * pageSize, count);

  const pageWindow = (() => {
    if (totalPages <= 3) return Array.from({ length: totalPages }, (_, i) => i + 1);
    if (currentPage <= 2) return [1, 2, 3];
    if (currentPage >= totalPages - 1) return [totalPages - 2, totalPages - 1, totalPages];
    return [currentPage - 1, currentPage, currentPage + 1];
  })();

  const navBtn =
    "inline-flex min-h-10 shrink-0 items-center justify-center rounded-lg border border-ink-200 bg-white px-3 py-2 text-sm font-medium text-ink-700 hover:bg-ink-50 disabled:cursor-not-allowed disabled:opacity-50";

  function go(next: number) {
    if (next === currentPage || next < 1 || next > totalPages) return;
    onPageChange(next);
    scrollListPageToTop();
  }

  return (
    <div className="flex flex-col gap-3 border-t border-ink-200 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
      <p className="min-w-0 text-sm text-ink-600">
        <span className="font-medium text-ink-900">
          Page {currentPage} of {totalPages}
        </span>
        <span className="mx-2 text-ink-300" aria-hidden>·</span>
        Rows <span className="font-medium text-ink-900">{startItem}</span>–
        <span className="font-medium text-ink-900">{endItem}</span> of{" "}
        <span className="font-medium text-ink-900">{count}</span>
      </p>

      <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-2 sm:justify-end">
        {onPageSizeChange && (
          <div className="flex shrink-0 items-center gap-2">
            <label htmlFor="pagination-page-size" className="sr-only">Rows per page</label>
            <span className="whitespace-nowrap text-sm text-ink-500">Show:</span>
            <select
              id="pagination-page-size"
              value={pageSize}
              onChange={(e) => {
                onPageSizeChange(Number(e.target.value));
                onPageChange(1);
                scrollListPageToTop();
              }}
              className="h-11 rounded-lg border border-ink-200 bg-white px-3 py-2 text-sm text-ink-700 shadow-sm outline-none focus:border-brand-400 focus:ring-4 focus:ring-brand-500/10"
            >
              {pageSizeOptions.map((n) => (
                <option key={n} value={n}>{n}</option>
              ))}
            </select>
            <span className="whitespace-nowrap text-sm text-ink-500">per page</span>
          </div>
        )}

        <div className="flex min-w-0 flex-wrap items-center gap-1.5 sm:gap-2">
          <button type="button" onClick={() => go(1)} disabled={currentPage <= 1} className={navBtn}>First</button>
          <button type="button" onClick={() => go(currentPage - 1)} disabled={currentPage <= 1} className={navBtn}>Previous</button>
          <ul className="flex items-center gap-0.5">
            {pageWindow.map((n) => (
              <li key={n}>
                <button
                  type="button"
                  onClick={() => go(n)}
                  className={`flex h-10 min-w-10 items-center justify-center rounded-lg px-2 text-sm font-medium transition-colors ${
                    currentPage === n ? "bg-brand-500 text-white" : "text-ink-700 hover:bg-brand-500 hover:text-white"
                  }`}
                >
                  {n}
                </button>
              </li>
            ))}
          </ul>
          <button type="button" onClick={() => go(currentPage + 1)} disabled={currentPage >= totalPages} className={navBtn}>Next</button>
          <button type="button" onClick={() => go(totalPages)} disabled={currentPage >= totalPages} className={navBtn}>Last</button>
        </div>
      </div>
    </div>
  );
}
