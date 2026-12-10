import { PAGE_SIZE } from "@/lib/productQuery";
import { type ViewMode } from "@/store/slices/uiSlice";

const rows = Array.from({ length: PAGE_SIZE }, (_, index) => index);

export function ProductsSkeleton({ viewMode = "table" }: { viewMode?: ViewMode }) {
  if (viewMode === "grid") {
    return (
      <ul
        aria-label="Loading products"
        className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
      >
        {rows.map((row) => (
          <li key={row} className="animate-pulse rounded-xl border border-zinc-200 bg-white">
            <div className="aspect-[4/3] bg-zinc-100" />
            <div className="space-y-2 p-4">
              <div className="h-3 w-1/3 rounded bg-zinc-200" />
              <div className="h-4 w-3/4 rounded bg-zinc-200" />
              <div className="h-4 w-1/4 rounded bg-zinc-200" />
            </div>
          </li>
        ))}
      </ul>
    );
  }

  return (
    <div
      aria-label="Loading products"
      className="divide-y divide-zinc-100 rounded-xl border border-zinc-200 bg-white"
    >
      <div className="h-10 bg-zinc-50" />
      {rows.map((row) => (
        <div key={row} className="flex animate-pulse items-center gap-3 px-4 py-3">
          <div className="size-10 rounded-md bg-zinc-200" />
          <div className="flex-1 space-y-2">
            <div className="h-3 w-1/3 rounded bg-zinc-200" />
            <div className="h-3 w-1/5 rounded bg-zinc-100" />
          </div>
          <div className="hidden h-3 w-20 rounded bg-zinc-200 sm:block" />
          <div className="h-3 w-16 rounded bg-zinc-200" />
        </div>
      ))}
    </div>
  );
}
