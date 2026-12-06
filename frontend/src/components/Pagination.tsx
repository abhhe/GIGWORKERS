import { ArrowLeft, ArrowRight } from 'lucide-react';

interface PaginationProps {
  page: number;
  totalPages: number;
  onPageChange: (nextPage: number) => void;
  ariaLabel?: string;
}

export function Pagination({
  page,
  totalPages,
  onPageChange,
  ariaLabel = 'Pagination',
}: PaginationProps) {
  if (totalPages <= 1) return null;

  return (
    <nav
      aria-label={ariaLabel}
      className="flex items-center justify-center gap-3 pt-4"
    >
      <button
        type="button"
        disabled={page <= 1}
        onClick={() => onPageChange(Math.max(1, page - 1))}
        className="ks-btn-secondary px-4 py-2 text-xs disabled:opacity-50 disabled:cursor-not-allowed"
      >
        <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
        Previous
      </button>
      <span className="text-xs font-medium text-slate-600 px-2" aria-live="polite">
        Page {page} of {totalPages}
      </span>
      <button
        type="button"
        disabled={page >= totalPages}
        onClick={() => onPageChange(Math.min(totalPages, page + 1))}
        className="ks-btn-secondary px-4 py-2 text-xs disabled:opacity-50 disabled:cursor-not-allowed"
      >
        Next
        <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
      </button>
    </nav>
  );
}
