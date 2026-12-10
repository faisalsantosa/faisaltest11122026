import type { Metadata } from "next";
import { Suspense } from "react";
import { ProductsSkeleton } from "@/features/products/ProductsSkeleton";
import { ProductsView } from "@/features/products/ProductsView";

export const metadata: Metadata = {
  title: "Inventory | Product & Inventory Portal",
};

export default function ProductsPage() {
  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 px-4 py-8">
      <h1 className="text-2xl font-semibold tracking-tight">Inventory</h1>
      {/* needed because ProductsView uses useSearchParams */}
      <Suspense fallback={<ProductsSkeleton />}>
        <ProductsView />
      </Suspense>
    </main>
  );
}
