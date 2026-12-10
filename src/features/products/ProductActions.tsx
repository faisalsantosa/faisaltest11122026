import { type ProductSummary } from "@/types/product";

export interface ProductActionHandlers {
  onDelete: (product: ProductSummary) => void;
}

export function ProductActions({
  product,
  onDelete,
}: { product: ProductSummary } & ProductActionHandlers) {
  return (
    <div className="flex justify-end gap-1">
      <button
        type="button"
        onClick={() => onDelete(product)}
        aria-label={`Delete ${product.title}`}
        className="rounded-md px-2 py-1 text-sm font-medium text-red-600 hover:bg-red-50"
      >
        Delete
      </button>
    </div>
  );
}
