"use client";

type Props = {
  page: number;
  totalPages: number;
  totalCount: number;
  onPageChange: (newPage: number) => void;
};

export default function Pagination({ page, totalPages, totalCount, onPageChange }: Props) {
  return (
    <div className="pagination">
      <p className="pagination-info">
        <strong>{totalCount.toLocaleString()}</strong> issues
      </p>

      {totalPages > 1 && (
        <div className="pagination-controls">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => onPageChange(page - 1)}
            className="pagination-button"
            aria-label="Previous page"
          >
            <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="m15 6-6 6 6 6" />
            </svg>
            <span className="pagination-button-text">Prev</span>
          </button>
          <span className="pagination-page">
            <strong>{page}</strong>
            <span className="pagination-of">/ {totalPages}</span>
          </span>
          <button
            type="button"
            disabled={page >= totalPages}
            onClick={() => onPageChange(page + 1)}
            className="pagination-button"
            aria-label="Next page"
          >
            <span className="pagination-button-text">Next</span>
            <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="m9 6 6 6-6 6" />
            </svg>
          </button>
        </div>
      )}
    </div>
  );
}
