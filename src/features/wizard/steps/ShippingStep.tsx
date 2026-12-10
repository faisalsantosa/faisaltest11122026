"use client";

import { useEffect } from "react";
import { useFormContext, useWatch } from "react-hook-form";
import { FormField, inputClass } from "@/components/ui/FormField";
import { type ProductWizardValues } from "../schemas";

const DIMENSIONS = [
  { name: "dimensions.width", label: "Width (cm)" },
  { name: "dimensions.height", label: "Height (cm)" },
  { name: "dimensions.depth", label: "Depth (cm)" },
] as const;

export function ShippingStep() {
  const {
    register,
    control,
    clearErrors,
    formState: { errors },
  } = useFormContext<ProductWizardValues>();
  const isFragile = useWatch({ control, name: "isFragile" });

  // the extra fields are hidden again, so their old errors should go too
  useEffect(() => {
    if (!isFragile) clearErrors(["hazardousDisclaimer", "shippingNotes"]);
  }, [isFragile, clearErrors]);

  return (
    <div className="space-y-6">
      <div className="grid gap-5 sm:grid-cols-4">
        <FormField label="Weight (kg)" htmlFor="weight" error={errors.weight?.message}>
          <input
            id="weight"
            type="number"
            step="0.01"
            className={inputClass(!!errors.weight)}
            {...register("weight", { valueAsNumber: true })}
          />
        </FormField>
        {DIMENSIONS.map(({ name, label }) => {
          const key = name.split(".")[1] as "width" | "height" | "depth";
          const error = errors.dimensions?.[key]?.message;
          return (
            <FormField key={name} label={label} htmlFor={name} error={error}>
              <input
                id={name}
                type="number"
                step="0.1"
                className={inputClass(!!error)}
                {...register(name, { valueAsNumber: true })}
              />
            </FormField>
          );
        })}
      </div>

      <label className="flex items-start gap-3 rounded-lg border border-zinc-200 p-4">
        <input
          type="checkbox"
          className="mt-0.5 size-4 accent-zinc-900"
          {...register("isFragile")}
        />
        <span>
          <span className="block text-sm font-medium">Fragile item</span>
          <span className="block text-xs text-zinc-500">
            Needs extra care during shipping. Adds a disclaimer and shipping notes.
          </span>
        </span>
      </label>

      {isFragile && (
        <div className="space-y-5 rounded-lg border border-amber-200 bg-amber-50 p-4">
          <div>
            <label className="flex items-start gap-3">
              <input
                type="checkbox"
                className="mt-0.5 size-4 accent-zinc-900"
                aria-invalid={!!errors.hazardousDisclaimer}
                {...register("hazardousDisclaimer")}
              />
              <span className="text-sm">
                <span className="font-medium">Hazardous Material Disclaimer:</span> I confirm this
                item is packed and labeled according to the carrier&apos;s rules for fragile or
                hazardous goods.
              </span>
            </label>
            {errors.hazardousDisclaimer && (
              <p role="alert" className="mt-1 text-xs text-red-600">
                {errors.hazardousDisclaimer.message}
              </p>
            )}
          </div>

          <FormField
            label="Special shipping notes"
            htmlFor="shippingNotes"
            error={errors.shippingNotes?.message}
          >
            <textarea
              id="shippingNotes"
              rows={3}
              placeholder="e.g. Keep upright, do not stack"
              className={inputClass(!!errors.shippingNotes)}
              {...register("shippingNotes")}
            />
          </FormField>
        </div>
      )}
    </div>
  );
}
