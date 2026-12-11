"use client";

import { type RefObject } from "react";
import { Modal } from "@/components/ui/Modal";
import { useDeleteProductMutation } from "@/services/productsApi";
import { type ProductSummary } from "@/types/product";

interface DeleteProductDialogProps {
  product: ProductSummary | null;
  onClose: () => void;
  fallbackFocusRef?: RefObject<HTMLElement | null>;
}

export function DeleteProductDialog({
  product,
  onClose,
  fallbackFocusRef,
}: DeleteProductDialogProps) {
  const [deleteProduct] = useDeleteProductMutation();

  function handleDelete() {
    if (!product) return;
    // UI updates optimistically, the result is shown as a toast
    deleteProduct({ id: product.id, title: product.title });
    onClose();
  }

  return (
    <Modal
      open={product !== null}
      title="Delete product?"
      onClose={onClose}
      fallbackFocusRef={fallbackFocusRef}
    >
      <p className="text-sm text-zinc-600">
        <span className="font-medium text-zinc-900">{product?.title}</span> will be removed from the
        inventory.
      </p>
      <div className="mt-6 flex justify-end gap-3">
        <button
          type="button"
          onClick={onClose}
          className="rounded-lg border border-zinc-300 px-4 py-2 text-sm font-medium hover:bg-zinc-50"
        >
          Cancel
        </button>
        <button
          type="button"
          onClick={handleDelete}
          className="rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700"
        >
          Delete
        </button>
      </div>
    </Modal>
  );
}
