"use client";

import dynamic from "next/dynamic";
import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { useProductFiltersUrlSync } from "@/hooks/useProductFiltersUrlSync";
import { filtersToQueryString } from "@/lib/productQuery";
import { useGetCategoriesQuery, useGetProductsQuery } from "@/services/productsApi";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import {
  filtersReset,
  pageChanged,
  selectFilters,
  selectFiltersHydrated,
} from "@/store/slices/productsFilterSlice";
import { selectViewMode } from "@/store/slices/uiSlice";
import { type ProductSummary } from "@/types/product";
import { DeleteProductDialog } from "./DeleteProductDialog";
import { EmptyState } from "./EmptyState";
import { FilterControls } from "./FilterControls";
import { FilterDrawer } from "./FilterDrawer";
import { Pagination } from "./Pagination";
import { ProductGrid } from "./ProductGrid";
import { ProductsSkeleton } from "./ProductsSkeleton";
import { ProductTable } from "./ProductTable";
import { SearchInput } from "./SearchInput";
import { ViewToggle } from "./ViewToggle";

// The edit form brings React Hook Form + Yup, so load it only when needed
const QuickEditModal = dynamic(() => import("./QuickEditModal").then((mod) => mod.QuickEditModal));

export function ProductsView() {
  useProductFiltersUrlSync();
  const dispatch = useAppDispatch();
  const filters = useAppSelector(selectFilters);
  const hydrated = useAppSelector(selectFiltersHydrated);
  const viewMode = useAppSelector(selectViewMode);
  // keyboard focus goes here when its button disappears (deleted row, new page)
  const listRef = useRef<HTMLDivElement>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const closeDrawer = useCallback(() => setDrawerOpen(false), []);
  const [productToDelete, setProductToDelete] = useState<ProductSummary | null>(null);
  const closeDeleteDialog = useCallback(() => setProductToDelete(null), []);
  const [productToEdit, setProductToEdit] = useState<ProductSummary | null>(null);
  const closeEditModal = useCallback(() => setProductToEdit(null), []);
  // The dialogs belong to the list they were opened from. When another list is
  // shown (e.g. the browser back button) they close, so a delete can't hit a
  // product that isn't on screen.
  const listKey = filtersToQueryString(filters);
  const [dialogListKey, setDialogListKey] = useState(listKey);
  if (listKey !== dialogListKey) {
    setDialogListKey(listKey);
    setProductToDelete(null);
    setProductToEdit(null);
  }
  // the page stays mounted (hidden) when the user goes to another page
  useEffect(
    () => () => {
      setProductToDelete(null);
      setProductToEdit(null);
    },
    [],
  );
  const activeFilterCount = (filters.category ? 1 : 0) + (filters.sort !== "default" ? 1 : 0);

  // currentData is only set for the current filters, so the skeleton shows
  // while a new (uncached) page or search is loading
  const { currentData, isError, refetch } = useGetProductsQuery(filters, { skip: !hydrated });
  const totalPages = currentData?.pageCount ?? 1;

  // e.g. /products?page=99 -> last page. Replace the URL (not push) so the back
  // button doesn't return to the invalid page; the URL sync updates Redux.
  useEffect(() => {
    if (currentData && filters.page > totalPages) {
      const query = filtersToQueryString({ ...filters, page: totalPages });
      window.history.replaceState(null, "", query ? `?${query}` : window.location.pathname);
    }
  }, [currentData, filters, totalPages]);

  // e.g. /products?category=does-not-exist -> all categories
  const { data: categories } = useGetCategoriesQuery();
  useEffect(() => {
    if (!categories || !filters.category) return;
    if (categories.some((item) => item.slug === filters.category)) return;
    const query = filtersToQueryString({ ...filters, category: "", page: 1 });
    window.history.replaceState(null, "", query ? `?${query}` : window.location.pathname);
  }, [categories, filters]);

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
    // every product on this page was deleted, the other pages still have some
    if (currentData.products.length === 0 && currentData.total > 0) {
      const hasNext = filters.page < totalPages;
      return (
        <EmptyState
          title="No products left on this page"
          description="All products on this page were deleted."
          actionLabel={hasNext ? "Next page" : "Previous page"}
          onAction={() => dispatch(pageChanged(filters.page + (hasNext ? 1 : -1)))}
        />
      );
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
      <ProductTable
        products={currentData.products}
        onEdit={setProductToEdit}
        onDelete={setProductToDelete}
      />
    ) : (
      <ProductGrid
        products={currentData.products}
        onEdit={setProductToEdit}
        onDelete={setProductToDelete}
      />
    );
  }

  return (
    <section className="flex flex-col gap-4">
      <div className="flex items-end gap-3 rounded-xl border border-zinc-200 bg-white p-4">
        <div className="flex-1">
          <SearchInput />
        </div>
        <FilterControls idPrefix="toolbar" className="hidden w-[26rem] grid-cols-2 gap-3 md:grid" />
        <button
          type="button"
          onClick={() => setDrawerOpen(true)}
          className="flex items-center gap-2 rounded-lg border border-zinc-300 px-3 py-2 text-sm font-medium md:hidden"
        >
          <svg
            viewBox="0 0 20 20"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            className="size-4"
          >
            <path d="M3 5h14M6 10h8M8.5 15h3" strokeLinecap="round" />
          </svg>
          Filters
          {activeFilterCount > 0 && (
            <span className="rounded-full bg-zinc-900 px-1.5 text-xs text-white">
              {activeFilterCount}
            </span>
          )}
        </button>
      </div>

      <FilterDrawer open={drawerOpen} onClose={closeDrawer} />
      <DeleteProductDialog
        product={productToDelete}
        onClose={closeDeleteDialog}
        fallbackFocusRef={listRef}
      />
      {/* Own boundary: while the modal code loads, only the modal waits (the list stays visible) */}
      <Suspense fallback={null}>
        {productToEdit && <QuickEditModal product={productToEdit} onClose={closeEditModal} />}
      </Suspense>

      <div className="flex items-center justify-between gap-4">
        <p className="text-sm text-zinc-500">
          {currentData ? `${currentData.total} products` : "Loading products…"}
        </p>
        <ViewToggle />
      </div>

      <div ref={listRef} role="region" aria-label="Products" tabIndex={-1} className="outline-none">
        {renderContent()}
      </div>

      {currentData && currentData.total > 0 && (
        <Pagination
          page={filters.page}
          totalPages={totalPages}
          onPageChange={(page) => {
            dispatch(pageChanged(page));
            listRef.current?.focus({ preventScroll: true });
          }}
        />
      )}
    </section>
  );
}
