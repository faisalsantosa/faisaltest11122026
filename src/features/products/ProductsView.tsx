"use client";

import { useProductFiltersUrlSync } from "@/hooks/useProductFiltersUrlSync";
import { getTotalPages } from "@/lib/productQuery";
import { useGetProductsQuery } from "@/services/productsApi";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { selectViewMode } from "@/store/slices/uiSlice";
import { ProductGrid } from "./ProductGrid";
import { ProductTable } from "./ProductTable";
import { ViewToggle } from "./ViewToggle";
import {
  pageChanged,
  selectFilters,
  selectFiltersHydrated,
} from "@/store/slices/productsFilterSlice";

export function ProductsView() {
  useProductFiltersUrlSync();
  const dispatch = useAppDispatch();
  const filters = useAppSelector(selectFilters);
  const hydrated = useAppSelector(selectFiltersHydrated);
  const viewMode = useAppSelector(selectViewMode);
  const { data, isFetching, isError } = useGetProductsQuery(filters, { skip: !hydrated });
  const totalPages = data ? getTotalPages(data.total) : 1;

  return (
    <section className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-4">
        <p className="text-sm text-zinc-500">
          {isFetching
            ? "Loading…"
            : isError
              ? "Failed to load products."
              : `${data?.total ?? 0} products`}
        </p>
        <ViewToggle />
      </div>
      {data &&
        (viewMode === "table" ? (
          <ProductTable products={data.products} />
        ) : (
          <ProductGrid products={data.products} />
        ))}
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
