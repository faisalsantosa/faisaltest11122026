"use client";

import { type ReactNode } from "react";
import { useFormContext } from "react-hook-form";
import { formatPrice } from "@/lib/format";
import { useGetCategoriesQuery } from "@/services/productsApi";
import { type ProductWizardValues } from "../schemas";

interface ReviewStepProps {
  onEdit: (step: number) => void;
}

export function ReviewStep({ onEdit }: ReviewStepProps) {
  const { getValues } = useFormContext<ProductWizardValues>();
  const { data: categories = [] } = useGetCategoriesQuery();
  const values = getValues();
  const categoryName =
    categories.find((category) => category.slug === values.category)?.name ?? values.category;
  const { width, height, depth } = values.dimensions ?? {};

  return (
    <div className="space-y-4">
      <ReviewSection title="Basic info" step={1} onEdit={onEdit}>
        <ReviewItem label="Title" value={values.title} />
        <ReviewItem label="Brand" value={values.brand} />
        <ReviewItem label="Category" value={categoryName} />
        <ReviewItem label="Description" value={values.description} wide />
      </ReviewSection>

      <ReviewSection title="Pricing & variations" step={2} onEdit={onEdit}>
        <ReviewItem label="Base price" value={formatPrice(values.price)} />
        <ReviewItem label="Stock" value={String(values.stock)} />
        <ReviewItem
          label="Discount"
          value={
            Number.isFinite(values.discountPercentage) ? `${values.discountPercentage}%` : "None"
          }
        />
        <div className="sm:col-span-3">
          <dt className="text-xs text-zinc-500">Variations</dt>
          {values.variations.length === 0 ? (
            <dd className="text-sm">None</dd>
          ) : (
            <dd className="mt-1 overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="text-xs text-zinc-500">
                  <tr>
                    <th className="py-1 pr-4 font-normal">Color</th>
                    <th className="py-1 pr-4 font-normal">Size</th>
                    <th className="py-1 pr-4 font-normal">SKU</th>
                    <th className="py-1 font-normal">Extra price</th>
                  </tr>
                </thead>
                <tbody>
                  {values.variations.map((variation) => (
                    <tr key={variation.sku} className="border-t border-zinc-100">
                      <td className="py-1 pr-4">{variation.color}</td>
                      <td className="py-1 pr-4">{variation.size}</td>
                      <td className="py-1 pr-4 font-mono text-xs">{variation.sku}</td>
                      <td className="py-1">{formatPrice(variation.extraPrice)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </dd>
          )}
        </div>
      </ReviewSection>

      <ReviewSection title="Shipping" step={3} onEdit={onEdit}>
        <ReviewItem label="Weight" value={`${values.weight} kg`} />
        <ReviewItem label="Dimensions (W × H × D)" value={`${width} × ${height} × ${depth} cm`} />
        <ReviewItem label="Fragile" value={values.isFragile ? "Yes" : "No"} />
        {values.isFragile && (
          <>
            <ReviewItem
              label="Hazardous disclaimer"
              value={values.hazardousDisclaimer ? "Accepted" : "Not accepted"}
            />
            <ReviewItem label="Shipping notes" value={values.shippingNotes} wide />
          </>
        )}
      </ReviewSection>
    </div>
  );
}

function ReviewSection({
  title,
  step,
  onEdit,
  children,
}: {
  title: string;
  step: number;
  onEdit: (step: number) => void;
  children: ReactNode;
}) {
  return (
    <section className="rounded-lg border border-zinc-200 p-4">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="text-sm font-semibold">{title}</h3>
        <button
          type="button"
          onClick={() => onEdit(step)}
          aria-label={`Edit ${title}`}
          className="rounded-md px-2 py-1 text-sm font-medium text-zinc-700 hover:bg-zinc-100"
        >
          Edit
        </button>
      </div>
      <dl className="grid gap-3 sm:grid-cols-3">{children}</dl>
    </section>
  );
}

function ReviewItem({ label, value, wide }: { label: string; value: string; wide?: boolean }) {
  return (
    <div className={wide ? "sm:col-span-3" : undefined}>
      <dt className="text-xs text-zinc-500">{label}</dt>
      <dd className="text-sm break-words whitespace-pre-line">{value}</dd>
    </div>
  );
}
