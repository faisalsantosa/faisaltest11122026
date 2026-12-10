import type { Metadata } from "next";
import { ProductWizard } from "@/features/wizard/ProductWizard";

export const metadata: Metadata = {
  title: "Add product | Product & Inventory Portal",
};

export default function NewProductPage() {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 px-4 py-8">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Add product</h1>
        <p className="mt-1 text-sm text-zinc-500">Fill in the steps below to create a product.</p>
      </div>
      <ProductWizard />
    </main>
  );
}
