"use client";

import { useEffect } from "react";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { selectViewMode, viewModeChanged, type ViewMode } from "@/store/slices/uiSlice";

function TableIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" className="size-4">
      <path d="M3 5h14M3 10h14M3 15h14" strokeLinecap="round" />
    </svg>
  );
}

function GridIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" className="size-4">
      <rect x="3" y="3" width="6" height="6" rx="1" />
      <rect x="11" y="3" width="6" height="6" rx="1" />
      <rect x="3" y="11" width="6" height="6" rx="1" />
      <rect x="11" y="11" width="6" height="6" rx="1" />
    </svg>
  );
}

export const VIEW_MODE_STORAGE_KEY = "product-view-mode";

const options: { value: ViewMode; label: string; icon: React.ReactNode }[] = [
  { value: "table", label: "Table", icon: <TableIcon /> },
  { value: "grid", label: "Cards", icon: <GridIcon /> },
];

export function ViewToggle() {
  const dispatch = useAppDispatch();
  const viewMode = useAppSelector(selectViewMode);

  // restore the last view after mount (localStorage is not available on the server)
  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(VIEW_MODE_STORAGE_KEY);
      if (saved === "table" || saved === "grid") dispatch(viewModeChanged(saved));
    } catch {
      // storage blocked, keep the default
    }
  }, [dispatch]);

  function choose(mode: ViewMode) {
    dispatch(viewModeChanged(mode));
    try {
      window.localStorage.setItem(VIEW_MODE_STORAGE_KEY, mode);
    } catch {
      // storage blocked, the choice just isn't remembered
    }
  }

  return (
    <div className="inline-flex rounded-lg border border-zinc-200 bg-white p-0.5" role="group">
      {options.map((option) => {
        const active = option.value === viewMode;
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={active}
            onClick={() => choose(option.value)}
            className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm ${
              active ? "bg-zinc-900 text-white" : "text-zinc-600 hover:bg-zinc-100"
            }`}
          >
            {option.icon}
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
