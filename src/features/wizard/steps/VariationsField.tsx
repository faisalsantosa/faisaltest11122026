"use client";

import { memo } from "react";
import {
  type Control,
  useFieldArray,
  useFormContext,
  useFormState,
  type UseFormRegister,
} from "react-hook-form";
import { inputClass } from "@/components/ui/FormField";
import { type ProductWizardValues } from "../schemas";

const EMPTY_VARIATION = { color: "", size: "", sku: "", extraPrice: 0 };

export function VariationsField() {
  const { control, register } = useFormContext<ProductWizardValues>();
  const { fields, append, remove } = useFieldArray({ control, name: "variations" });

  return (
    <fieldset className="space-y-3">
      <div className="flex items-center justify-between gap-3">
        <legend className="text-sm font-medium text-zinc-700">SKU variations</legend>
        <button
          type="button"
          onClick={() => append(EMPTY_VARIATION)}
          className="rounded-lg border border-zinc-300 px-3 py-1.5 text-sm font-medium hover:bg-zinc-50"
        >
          + Add variation
        </button>
      </div>

      {fields.length === 0 && (
        <p className="rounded-lg border border-dashed border-zinc-300 px-4 py-6 text-center text-sm text-zinc-500">
          No variations yet. Add one for each color / size combination.
        </p>
      )}

      {/* field.id as key keeps each row's state when rows are removed */}
      {fields.map((field, index) => (
        <VariationRow
          key={field.id}
          index={index}
          control={control}
          register={register}
          onRemove={remove}
        />
      ))}
    </fieldset>
  );
}

interface VariationRowProps {
  index: number;
  control: Control<ProductWizardValues>;
  register: UseFormRegister<ProductWizardValues>;
  onRemove: (index: number) => void;
}

// memo + useFormState scoped to this row, so typing in one row
// doesn't re-render the other rows
const VariationRow = memo(function VariationRow({
  index,
  control,
  register,
  onRemove,
}: VariationRowProps) {
  const { errors } = useFormState({ control, name: `variations.${index}` });
  const rowErrors = errors.variations?.[index];

  return (
    <div className="rounded-lg border border-zinc-200 p-3">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-[1fr_1fr_1.4fr_1fr_auto]">
        <RowInput label="Color" error={rowErrors?.color?.message}>
          <input
            aria-label={`Variation ${index + 1} color`}
            className={inputClass(!!rowErrors?.color)}
            {...register(`variations.${index}.color`)}
          />
        </RowInput>
        <RowInput label="Size" error={rowErrors?.size?.message}>
          <input
            aria-label={`Variation ${index + 1} size`}
            className={inputClass(!!rowErrors?.size)}
            {...register(`variations.${index}.size`)}
          />
        </RowInput>
        <RowInput label="SKU code" error={rowErrors?.sku?.message}>
          <input
            aria-label={`Variation ${index + 1} SKU code`}
            placeholder="SKU-RED-1001"
            className={`${inputClass(!!rowErrors?.sku)} uppercase placeholder:normal-case`}
            {...register(`variations.${index}.sku`, {
              setValueAs: (value: string) => value.toUpperCase(),
            })}
          />
        </RowInput>
        <RowInput label="Extra price ($)" error={rowErrors?.extraPrice?.message}>
          <input
            aria-label={`Variation ${index + 1} extra price`}
            type="number"
            step="0.01"
            className={inputClass(!!rowErrors?.extraPrice)}
            {...register(`variations.${index}.extraPrice`, { valueAsNumber: true })}
          />
        </RowInput>
        <div className="col-span-2 flex items-start justify-end sm:col-span-1 sm:pt-5">
          <button
            type="button"
            onClick={() => onRemove(index)}
            aria-label={`Remove variation ${index + 1}`}
            className="rounded-md px-2 py-2 text-sm font-medium text-red-600 hover:bg-red-50"
          >
            Remove
          </button>
        </div>
      </div>
    </div>
  );
});

function RowInput({
  label,
  error,
  children,
}: {
  label: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1">
      <span className="text-xs text-zinc-500">{label}</span>
      {children}
      {error && (
        <p role="alert" className="text-xs text-red-600">
          {error}
        </p>
      )}
    </div>
  );
}
