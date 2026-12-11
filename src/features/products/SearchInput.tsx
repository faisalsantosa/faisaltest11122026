"use client";

import { useEffect, useRef, useState } from "react";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { searchChanged, selectFilters } from "@/store/slices/productsFilterSlice";

export const SEARCH_DEBOUNCE_MS = 300;

export function SearchInput() {
  const dispatch = useAppDispatch();
  const { search } = useAppSelector(selectFilters);
  const [value, setValue] = useState(search);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Search changed outside this input (back button, clear filters)
  const [prevSearch, setPrevSearch] = useState(search);
  if (search !== prevSearch) {
    setPrevSearch(search);
    if (search !== value.trim()) setValue(search);
  }

  // Only dispatch after the user stops typing for 300ms
  function handleChange(next: string) {
    setValue(next);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => dispatch(searchChanged(next)), SEARCH_DEBOUNCE_MS);
  }

  // Nothing left to send, e.g. the filters were cleared while waiting.
  // Without this the old search would come back after 300ms.
  useEffect(() => {
    if (value.trim() === search && timer.current) clearTimeout(timer.current);
  }, [value, search]);

  useEffect(() => {
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, []);

  return (
    <div className="flex flex-col gap-1">
      <label htmlFor="product-search" className="text-xs font-medium text-zinc-500">
        Search
      </label>
      <div className="relative">
        <svg
          viewBox="0 0 20 20"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-zinc-400"
        >
          <circle cx="9" cy="9" r="5.5" />
          <path d="m13.5 13.5 3 3" strokeLinecap="round" />
        </svg>
        <input
          id="product-search"
          type="search"
          value={value}
          onChange={(event) => handleChange(event.target.value)}
          placeholder="Search products…"
          className="w-full rounded-lg border border-zinc-300 bg-white py-2 pr-9 pl-9 text-sm focus:border-zinc-900 focus:ring-1 focus:ring-zinc-900 focus:outline-none [&::-webkit-search-cancel-button]:hidden"
        />
        {value && (
          <button
            type="button"
            aria-label="Clear search"
            onClick={() => handleChange("")}
            className="absolute top-1/2 right-2 -translate-y-1/2 rounded p-1 text-zinc-400 hover:text-zinc-700"
          >
            <svg viewBox="0 0 20 20" fill="currentColor" className="size-4">
              <path d="M6.28 5.22a.75.75 0 0 0-1.06 1.06L8.94 10l-3.72 3.72a.75.75 0 1 0 1.06 1.06L10 11.06l3.72 3.72a.75.75 0 1 0 1.06-1.06L11.06 10l3.72-3.72a.75.75 0 0 0-1.06-1.06L10 8.94 6.28 5.22Z" />
            </svg>
          </button>
        )}
      </div>
    </div>
  );
}
