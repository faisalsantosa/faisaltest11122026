import { getPageItems } from "@/lib/pagination";

interface PaginationProps {
  page: number;
  totalPages: number;
  onPageChange: (page: number) => void;
}

export function Pagination({ page, totalPages, onPageChange }: PaginationProps) {
  function goTo(nextPage: number) {
    onPageChange(nextPage);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  const buttonClass =
    "min-w-9 rounded-lg border border-zinc-200 bg-white px-3 py-1.5 text-sm hover:bg-zinc-50 disabled:pointer-events-none disabled:opacity-40";

  return (
    <nav
      aria-label="Pagination"
      className="flex flex-col items-center justify-between gap-3 sm:flex-row"
    >
      <p className="text-sm text-zinc-500">
        Page {page} of {totalPages}
      </p>
      <div className="flex items-center gap-1">
        <button
          type="button"
          className={buttonClass}
          disabled={page <= 1}
          onClick={() => goTo(page - 1)}
        >
          Previous
        </button>
        {getPageItems(page, totalPages).map((item, index) =>
          item === "ellipsis" ? (
            <span key={`ellipsis-${index}`} className="px-2 text-zinc-400">
              …
            </span>
          ) : (
            <button
              key={item}
              type="button"
              aria-current={item === page ? "page" : undefined}
              onClick={() => goTo(item)}
              className={`${buttonClass} hidden sm:block ${
                item === page ? "border-zinc-900 bg-zinc-900 text-white hover:bg-zinc-900" : ""
              }`}
            >
              {item}
            </button>
          ),
        )}
        <button
          type="button"
          className={buttonClass}
          disabled={page >= totalPages}
          onClick={() => goTo(page + 1)}
        >
          Next
        </button>
      </div>
    </nav>
  );
}
