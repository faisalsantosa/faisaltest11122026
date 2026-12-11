"use client";

import { Controller, useFormContext, useWatch } from "react-hook-form";
import { FormField, inputClass } from "@/components/ui/FormField";
import { useGetCategoriesQuery } from "@/services/productsApi";
import { type ProductWizardValues } from "../schemas";

export function BasicInfoStep() {
  const {
    register,
    control,
    formState: { errors },
  } = useFormContext<ProductWizardValues>();
  const { data: categories = [], isLoading, isError, refetch } = useGetCategoriesQuery();
  const description = useWatch({ control, name: "description" }) ?? "";

  return (
    <div className="grid gap-5 sm:grid-cols-2">
      <div className="sm:col-span-2">
        <FormField label="Product title" htmlFor="title" error={errors.title?.message}>
          <input id="title" className={inputClass(!!errors.title)} {...register("title")} />
        </FormField>
      </div>

      <FormField label="Brand" htmlFor="brand" error={errors.brand?.message}>
        <input id="brand" className={inputClass(!!errors.brand)} {...register("brand")} />
      </FormField>

      <FormField label="Category" htmlFor="category" error={errors.category?.message}>
        {/* Controlled, so a restored value is applied once the options have loaded */}
        <Controller
          control={control}
          name="category"
          render={({ field }) => (
            <select
              {...field}
              id="category"
              disabled={isLoading}
              className={inputClass(!!errors.category)}
            >
              <option value="">{isLoading ? "Loading categories…" : "Select a category"}</option>
              {categories.map((category) => (
                <option key={category.slug} value={category.slug}>
                  {category.name}
                </option>
              ))}
            </select>
          )}
        />
        {isError && (
          <p className="text-xs text-red-600">
            Could not load the categories.{" "}
            <button type="button" onClick={() => refetch()} className="font-medium underline">
              Try again
            </button>
          </p>
        )}
      </FormField>

      <div className="sm:col-span-2">
        <FormField
          label="Description"
          htmlFor="description"
          error={errors.description?.message}
          hint={`${description.trim().length} characters (minimum 20)`}
        >
          <textarea
            id="description"
            rows={4}
            className={inputClass(!!errors.description)}
            {...register("description")}
          />
        </FormField>
      </div>
    </div>
  );
}
