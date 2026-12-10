"use client";

import { useProductFiltersUrlSync } from "@/hooks/useProductFiltersUrlSync";
import { getTotalPages } from "@/lib/productQuery";
import { useGetProductsQuery } from "@/services/productsApi";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import {
  filtersReset,
  pageChanged,
  selectFilters,
  selectFiltersHydrated,
} from "@/store/slices/productsFilterSlice";
import { selectViewMode } from "@/store/slices/uiSlice";
import { EmptyState } from "./EmptyState";
import { ProductGrid } from "./ProductGrid";
import { ProductsSkeleton } from "./ProductsSkeleton";
import { ProductTable } from "./ProductTable";
import { ViewToggle } from "./ViewToggle";

export function ProductsView() {
  useProductFiltersUrlSync();
  const dispatch = useAppDispatch();
  const filters = useAppSelector(selectFilters);
  const hydrated = useAppSelector(selectFiltersHydrated);
  const viewMode = useAppSelector(selectViewMode);

  // currentData is only set for the current filters, so the skeleton shows
  // while a new (uncached) page or search is loading
  const { currentData, isError, refetch } = useGetProductsQuery(filters, { skip: !hydrated });
  const totalPages = currentData ? getTotalPages(currentData.total) : 1;

  function renderContent() {
    if (isError) {
      return (
        <EmptyState
          title="Could not load products"
          description="Something went wrong while talking to the API."
          actionLabel="Try again"
          onAction={refetch}
        />
      );
    }
    if (!currentData) {
      return <ProductsSkeleton viewMode={viewMode} />;
    }
    if (currentData.products.length === 0) {
      return (
        <EmptyState
          title="No products found"
          description="Try a different search term or remove some filters."
          actionLabel="Clear filters"
          onAction={() => dispatch(filtersReset())}
        />
      );
    }
    return viewMode === "table" ? (
      <ProductTable products={currentData.products} />
    ) : (
      <ProductGrid products={currentData.products} />
    );
  }

  return (
    <section className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-4">
        <p className="text-sm text-zinc-500">
          {currentData ? `${currentData.total} products` : "Loading products…"}
        </p>
        <ViewToggle />
      </div>

      {renderContent()}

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
