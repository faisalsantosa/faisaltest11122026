"use client";

import { yupResolver } from "@hookform/resolvers/yup";
import { useCallback, useEffect, useRef } from "react";
import { useForm, useWatch } from "react-hook-form";
import { FormField, inputClass } from "@/components/ui/FormField";
import { Modal } from "@/components/ui/Modal";
import { useGetProductByIdQuery, useUpdateProductMutation } from "@/services/productsApi";
import { isLocalProductId } from "@/lib/localChanges";
import { type ProductSummary, type ProductUpdate } from "@/types/product";
import { quickEditSchema, type QuickEditValues } from "./quickEditSchema";

interface QuickEditModalProps {
  product: ProductSummary | null;
  onClose: () => void;
}

interface ContentProps {
  product: ProductSummary;
  onClose: () => void; // asks first when there are unsaved changes
  onSaved: () => void;
  onUnsavedChange: (unsaved: boolean) => void;
}

export function QuickEditModal({ product, onClose }: QuickEditModalProps) {
  // set by the form, read when the modal is closed (Esc, backdrop, Cancel)
  const unsaved = useRef(false);
  const setUnsaved = useCallback((value: boolean) => {
    unsaved.current = value;
  }, []);
  const close = useCallback(() => {
    if (unsaved.current && !window.confirm("Discard your changes?")) return;
    onClose();
  }, [onClose]);

  return (
    <Modal open={product !== null} title="Quick edit" onClose={close}>
      {product && (
        <QuickEditContent
          product={product}
          onClose={close}
          onSaved={onClose}
          onUnsavedChange={setUnsaved}
        />
      )}
    </Modal>
  );
}

function QuickEditContent({ product, ...props }: ContentProps) {
  // products created in the wizard are not on the server
  const isLocal = isLocalProductId(product.id);
  const { data, isLoading, isFetching, isError, refetch } = useGetProductByIdQuery(product.id, {
    skip: isLocal,
  });

  if (isLoading || (isError && isFetching)) {
    return (
      <div className="animate-pulse space-y-4" aria-label="Loading product">
        <div className="h-9 rounded-lg bg-zinc-100" />
        <div className="grid grid-cols-3 gap-3">
          <div className="h-9 rounded-lg bg-zinc-100" />
          <div className="h-9 rounded-lg bg-zinc-100" />
          <div className="h-9 rounded-lg bg-zinc-100" />
        </div>
      </div>
    );
  }

  if (isError || (!data && !isLocal)) {
    return (
      <div>
        <p className="text-sm text-red-600">Could not load this product.</p>
        <div className="mt-6 flex justify-end gap-3">
          <button
            type="button"
            onClick={props.onClose}
            className="rounded-lg border border-zinc-300 px-4 py-2 text-sm font-medium hover:bg-zinc-50"
          >
            Close
          </button>
          <button
            type="button"
            onClick={() => refetch()}
            className="rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-700"
          >
            Try again
          </button>
        </div>
      </div>
    );
  }

  // Start from the list row: DummyJSON doesn't store changes, so the
  // fetched product can have older values than the row.
  return <QuickEditForm product={product} {...props} />;
}

// Only the fields that really changed. Sending the others too could overwrite
// (or roll back) another edit of the same product that is still running.
function getChanges(product: ProductSummary, values: Partial<QuickEditValues>): ProductUpdate {
  return Object.fromEntries(
    Object.entries(values).filter(
      ([key, value]) => value !== product[key as keyof QuickEditValues],
    ),
  );
}

function QuickEditForm({ product, onClose, onSaved, onUnsavedChange }: ContentProps) {
  const [updateProduct] = useUpdateProductMutation();
  const {
    register,
    handleSubmit,
    setFocus,
    control,
    formState: { errors },
  } = useForm<QuickEditValues>({
    resolver: yupResolver(quickEditSchema),
    defaultValues: {
      title: product.title,
      price: product.price,
      stock: product.stock,
      discountPercentage: product.discountPercentage,
    },
  });

  useEffect(() => {
    setFocus("title");
  }, [setFocus]);

  // e.g. only spaces added to the title is not a change
  const values = useWatch({ control });
  const hasChanges =
    Object.keys(getChanges(product, { ...values, title: values.title?.trim() })).length > 0;

  useEffect(() => {
    onUnsavedChange(hasChanges);
    return () => onUnsavedChange(false);
  }, [hasChanges, onUnsavedChange]);

  function onSubmit(submitted: QuickEditValues) {
    const changes = getChanges(product, submitted);
    // optimistic: close right away, the toast shows the result
    updateProduct({ id: product.id, title: product.title, changes });
    onSaved();
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
      <FormField label="Title" htmlFor="edit-title" error={errors.title?.message}>
        <input id="edit-title" className={inputClass(!!errors.title)} {...register("title")} />
      </FormField>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <FormField label="Price ($)" htmlFor="edit-price" error={errors.price?.message}>
          <input
            id="edit-price"
            type="number"
            step="0.01"
            className={inputClass(!!errors.price)}
            {...register("price", { valueAsNumber: true })}
          />
        </FormField>
        <FormField label="Stock" htmlFor="edit-stock" error={errors.stock?.message}>
          <input
            id="edit-stock"
            type="number"
            className={inputClass(!!errors.stock)}
            {...register("stock", { valueAsNumber: true })}
          />
        </FormField>
        <FormField
          label="Discount (%)"
          htmlFor="edit-discount"
          error={errors.discountPercentage?.message}
        >
          <input
            id="edit-discount"
            type="number"
            step="0.01"
            className={inputClass(!!errors.discountPercentage)}
            {...register("discountPercentage", { valueAsNumber: true })}
          />
        </FormField>
      </div>

      <div className="flex justify-end gap-3 pt-2">
        <button
          type="button"
          onClick={onClose}
          className="rounded-lg border border-zinc-300 px-4 py-2 text-sm font-medium hover:bg-zinc-50"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={!hasChanges}
          className="rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-700 disabled:opacity-40"
        >
          Save changes
        </button>
      </div>
    </form>
  );
}
