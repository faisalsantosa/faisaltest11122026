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

/**
 * Decides whether a URL update should replace the current history entry.
 * Search keystrokes (which also reset the page) and pure URL normalisation
 * replace; category, sort and page changes push a new entry.
 */
export function shouldReplaceHistory(previous: ProductFilters, next: ProductFilters): boolean {
  if (previous.category !== next.category || previous.sort !== next.sort) return false;
  return previous.search !== next.search || previous.page === next.page;
}

/**
 * Keeps the directory filters in sync between the URL and Redux.
 *
 * - URL → Redux: on first load, refresh, shared links and back/forward
 *   navigation the URL is parsed and written into the store.
 * - Redux → URL: every filter change is written back to the query string
 *   with the native History API (Next.js picks this up in useSearchParams
 *   without a server round trip). Typing in the search box replaces the
 *   current entry; discrete changes (category, sort, page) push a new one
 *   so the back button walks through them.
 *
 * `lastSyncedQuery` remembers the query string both sides agree on, which
 * stops the two effects from echoing each other's updates.
 */
export function useProductFiltersUrlSync(): void {
  const dispatch = useAppDispatch();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const filters = useAppSelector(selectFilters);
  const hydrated = useAppSelector(selectFiltersHydrated);
  const urlQuery = searchParams.toString();
  const lastSyncedQuery = useRef<string | null>(null);

  // URL → Redux
  useEffect(() => {
    if (urlQuery === lastSyncedQuery.current) return;
    lastSyncedQuery.current = urlQuery;
    dispatch(filtersHydrated(parseFilters(new URLSearchParams(urlQuery))));
  }, [urlQuery, dispatch]);

  // Redux → URL
  useEffect(() => {
    if (!hydrated || lastSyncedQuery.current === null) return;
    const nextQuery = filtersToQueryString(filters);
    if (nextQuery === lastSyncedQuery.current) return;

    const previous = parseFilters(new URLSearchParams(lastSyncedQuery.current));
    lastSyncedQuery.current = nextQuery;
    const url = nextQuery ? `${pathname}?${nextQuery}` : pathname;

    if (shouldReplaceHistory(previous, filters)) {
      window.history.replaceState(null, "", url);
    } else {
      window.history.pushState(null, "", url);
    }
  }, [filters, hydrated, pathname]);
}
