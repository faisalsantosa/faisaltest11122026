"use client";

import { useProductFiltersUrlSync } from "@/hooks/useProductFiltersUrlSync";
import { getTotalPages } from "@/lib/productQuery";
import { useGetProductsQuery } from "@/services/productsApi";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import {
  pageChanged,
  selectFilters,
  selectFiltersHydrated,
} from "@/store/slices/productsFilterSlice";

/** Inventory directory. Reads filters from Redux, which mirrors the URL. */
export function ProductsView() {
  useProductFiltersUrlSync();
  const dispatch = useAppDispatch();
  const filters = useAppSelector(selectFilters);
  const hydrated = useAppSelector(selectFiltersHydrated);
  const { data, isFetching, isError } = useGetProductsQuery(filters, { skip: !hydrated });
  const totalPages = data ? getTotalPages(data.total) : 1;

  return (
    <section className="flex flex-col gap-4">
      <p className="text-sm text-zinc-500">
        {isFetching
          ? "Loading…"
          : isError
            ? "Failed to load products."
            : `${data?.total ?? 0} products`}
      </p>
      <ul className="divide-y divide-zinc-200 rounded-lg border border-zinc-200 dark:divide-zinc-800 dark:border-zinc-800">
        {data?.products.map((product) => (
          <li key={product.id} className="flex justify-between gap-4 px-4 py-2 text-sm">
            <span>{product.title}</span>
            <span className="tabular-nums">${product.price.toFixed(2)}</span>
          </li>
        ))}
      </ul>
      <div className="flex items-center gap-3 text-sm">
        <button
          type="button"
          className="rounded border px-3 py-1 disabled:opacity-40"
          disabled={filters.page <= 1}
          onClick={() => dispatch(pageChanged(filters.page - 1))}
        >
          Previous
        </button>
        <span>
          Page {filters.page} of {totalPages}
        </span>
        <button
          type="button"
          className="rounded border px-3 py-1 disabled:opacity-40"
          disabled={filters.page >= totalPages}
          onClick={() => dispatch(pageChanged(filters.page + 1))}
        >
          Next
        </button>
      </div>
    </section>
  );
}
