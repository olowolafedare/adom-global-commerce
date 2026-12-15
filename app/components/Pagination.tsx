import Link from "next/link";

import { cn } from "@/lib/utils";

interface PaginationProps {
  page: number;
  totalPages: number;
  total: number;
  limit: number;
  buildHref: (page: number) => string;
  className?: string;
}

function pageWindow(page: number, totalPages: number): (number | "…")[] {
  if (totalPages <= 7) return Array.from({ length: totalPages }, (_, i) => i + 1);
  const pages = new Set([1, totalPages, page - 1, page, page + 1].filter((n) => n >= 1 && n <= totalPages));
  const sorted = [...pages].sort((a, b) => a - b);
  const out: (number | "…")[] = [];
  sorted.forEach((n, i) => {
    if (i > 0 && n - sorted[i - 1] > 1) out.push("…");
    out.push(n);
  });
  return out;
}

export function Pagination({ page, totalPages, total, limit, buildHref, className }: PaginationProps) {
  if (total === 0) return null;
  const from = (page - 1) * limit + 1;
  const to = Math.min(page * limit, total);
  const baseBtn =
    "rounded-full border border-[#D5DECF] bg-white px-3.5 py-2 text-sm font-medium text-[#183B27] transition hover:border-[#065F46]/40 hover:bg-[#EAF2E8]";
  const disabledBtn =
    "rounded-full border border-[#E3E9DC] bg-white px-3.5 py-2 text-sm font-medium text-[#91A096]";
  const currentBtn =
    "rounded-full border border-[#047857] bg-[#047857] px-3.5 py-2 text-sm font-bold text-white";

  return (
    <div className={cn("flex flex-wrap items-center justify-between gap-3", className)} aria-label="Product results pagination">
      <p className="text-sm text-[#6A7D70]">
        Showing <span className="font-semibold text-[#183B27]">{from}–{to}</span> of {total} products
      </p>
      {totalPages > 1 ? (
        <nav className="flex flex-wrap items-center gap-1.5" aria-label="Pages">
          {page > 1 ? (
            <Link href={buildHref(page - 1)} className={baseBtn} aria-label="Previous page">← Prev</Link>
          ) : (
            <span className={disabledBtn} aria-disabled="true">← Prev</span>
          )}
          {pageWindow(page, totalPages).map((entry, i) =>
            entry === "…" ? (
              <span key={`gap-${i}`} className="px-1 text-sm text-[#91A096]" aria-hidden="true">…</span>
            ) : (
              <Link
                key={entry}
                href={buildHref(entry)}
                className={entry === page ? currentBtn : baseBtn}
                aria-current={entry === page ? "page" : undefined}
                aria-label={`Page ${entry}`}
              >
                {entry}
              </Link>
            ),
          )}
          {page < totalPages ? (
            <Link href={buildHref(page + 1)} className={baseBtn} aria-label="Next page">Next →</Link>
          ) : (
            <span className={disabledBtn} aria-disabled="true">Next →</span>
          )}
        </nav>
      ) : (
        <span className="text-sm text-[#6A7D70]">Page {page} of {totalPages}</span>
      )}
    </div>
  );
}
