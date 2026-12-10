"use client";

import { useEffect } from "react";
import { useProductFiltersUrlSync } from "@/hooks/useProductFiltersUrlSync";
import { filtersToQueryString, getTotalPages } from "@/lib/productQuery";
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
import { FilterControls } from "./FilterControls";
import { Pagination } from "./Pagination";
import { ProductGrid } from "./ProductGrid";
import { ProductsSkeleton } from "./ProductsSkeleton";
import { ProductTable } from "./ProductTable";
import { SearchInput } from "./SearchInput";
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

  // e.g. /products?page=99 -> last page. Replace the URL (not push) so the back
  // button doesn't return to the invalid page; the URL sync updates Redux.
  useEffect(() => {
    if (currentData && filters.page > totalPages) {
      const query = filtersToQueryString({ ...filters, page: totalPages });
      window.history.replaceState(null, "", query ? `?${query}` : window.location.pathname);
    }
  }, [currentData, filters, totalPages]);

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
      <div className="grid gap-3 rounded-xl border border-zinc-200 bg-white p-4 md:grid-cols-[1fr_auto]">
        <SearchInput />
        <FilterControls idPrefix="toolbar" className="grid grid-cols-2 gap-3 md:w-[26rem]" />
      </div>

      <div className="flex items-center justify-between gap-4">
        <p className="text-sm text-zinc-500">
          {currentData ? `${currentData.total} products` : "Loading products…"}
        </p>
        <ViewToggle />
      </div>

      {renderContent()}

      {currentData && currentData.total > 0 && (
        <Pagination
          page={filters.page}
          totalPages={totalPages}
          totalItems={currentData.total}
          onPageChange={(page) => dispatch(pageChanged(page))}
        />
      )}
    </section>
  );
}
