import { type ProductSummary } from "@/types/product";

export interface ProductActionHandlers {
  onEdit: (product: ProductSummary) => void;
  onDelete: (product: ProductSummary) => void;
}

export function ProductActions({
  product,
  onEdit,
  onDelete,
}: { product: ProductSummary } & ProductActionHandlers) {
  return (
    <div className="flex justify-end gap-1">
      <button
        type="button"
        onClick={() => onEdit(product)}
        aria-label={`Edit ${product.title}`}
        className="rounded-md px-2 py-1 text-sm font-medium text-zinc-700 hover:bg-zinc-100"
      >
        Edit
      </button>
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
