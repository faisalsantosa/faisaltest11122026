"use client";

import { useFormContext } from "react-hook-form";
import { FormField, inputClass } from "@/components/ui/FormField";
import { type ProductWizardValues } from "../schemas";
import { VariationsField } from "./VariationsField";

export function PricingStep() {
  const {
    register,
    formState: { errors },
  } = useFormContext<ProductWizardValues>();

  return (
    <div className="space-y-6">
      <div className="grid gap-5 sm:grid-cols-3">
        <FormField label="Base price ($)" htmlFor="price" error={errors.price?.message}>
          <input
            id="price"
            type="number"
            step="0.01"
            className={inputClass(!!errors.price)}
            {...register("price", { valueAsNumber: true })}
          />
        </FormField>
        <FormField label="Stock quantity" htmlFor="stock" error={errors.stock?.message}>
          <input
            id="stock"
            type="number"
            className={inputClass(!!errors.stock)}
            {...register("stock", { valueAsNumber: true })}
          />
        </FormField>
        <FormField
          label="Discount (%)"
          htmlFor="discountPercentage"
          error={errors.discountPercentage?.message}
          hint="Optional, 0 to 99"
        >
          <input
            id="discountPercentage"
            type="number"
            step="0.01"
            className={inputClass(!!errors.discountPercentage)}
            {...register("discountPercentage", { valueAsNumber: true })}
          />
        </FormField>
      </div>

      <VariationsField />
    </div>
  );
}
