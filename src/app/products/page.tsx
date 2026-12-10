import type { Metadata } from "next";
import { Suspense } from "react";
import { ProductsView } from "@/features/products/ProductsView";

export const metadata: Metadata = {
  title: "Inventory | Product & Inventory Portal",
};

export default function ProductsPage() {
  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 px-4 py-8">
      <h1 className="text-2xl font-semibold tracking-tight">Inventory</h1>
      {/* useSearchParams needs a Suspense boundary so the page shell can still prerender. */}
      <Suspense fallback={<p className="text-sm text-zinc-500">Loading…</p>}>
        <ProductsView />
      </Suspense>
    </main>
  );
}
