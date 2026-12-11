"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useRef } from "react";
import { filtersToQueryString, parseFilters, type ProductFilters } from "@/lib/productQuery";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import {
  filtersHydrated,
  selectFilters,
  selectFiltersHydrated,
} from "@/store/slices/productsFilterSlice";

// Typing in search replaces the history entry, other changes push a new one
// so the back button goes to the previous page / category / sort
export function shouldReplaceHistory(prev: ProductFilters, next: ProductFilters): boolean {
  if (prev.category !== next.category || prev.sort !== next.sort) return false;
  return prev.search !== next.search || prev.page === next.page;
}

export function useProductFiltersUrlSync() {
  const dispatch = useAppDispatch();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const filters = useAppSelector(selectFilters);
  const hydrated = useAppSelector(selectFiltersHydrated);
  const urlQuery = searchParams.toString();

  // Last query string both URL and Redux agree on. Used to avoid sync loops.
  const lastSyncedQuery = useRef<string | null>(null);

  // URL -> Redux (first load, refresh, back/forward)
  useEffect(() => {
    if (urlQuery === lastSyncedQuery.current) return;
    const filters = parseFilters(new URLSearchParams(urlQuery));
    const cleanQuery = filtersToQueryString(filters);
    lastSyncedQuery.current = cleanQuery;
    dispatch(filtersHydrated(filters));

    // e.g. "?search=&category=Laptops" -> "?category=laptops"
    if (cleanQuery !== urlQuery) {
      window.history.replaceState(null, "", cleanQuery ? `${pathname}?${cleanQuery}` : pathname);
    }
  }, [urlQuery, pathname, dispatch]);

  // Redux -> URL
  useEffect(() => {
    if (!hydrated || lastSyncedQuery.current === null) return;

    const nextQuery = filtersToQueryString(filters);
    if (nextQuery === lastSyncedQuery.current) return;

    const prevFilters = parseFilters(new URLSearchParams(lastSyncedQuery.current));
    lastSyncedQuery.current = nextQuery;
    const url = nextQuery ? `${pathname}?${nextQuery}` : pathname;

    if (shouldReplaceHistory(prevFilters, filters)) {
      window.history.replaceState(null, "", url);
    } else {
      window.history.pushState(null, "", url);
    }
  }, [filters, hydrated, pathname]);
}
