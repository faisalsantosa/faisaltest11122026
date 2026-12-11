"use client";

import { Select } from "@/components/ui/Select";
import { isSortOption, SORT_OPTIONS } from "@/lib/productQuery";
import { useGetCategoriesQuery } from "@/services/productsApi";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { categoryChanged, selectFilters, sortChanged } from "@/store/slices/productsFilterSlice";

// Category + sort selects. idPrefix keeps ids unique when rendered twice (toolbar + drawer).
export function FilterControls({
  idPrefix,
  className = "",
}: {
  idPrefix: string;
  className?: string;
}) {
  const dispatch = useAppDispatch();
  const { category, sort } = useAppSelector(selectFilters);
  const { data: categories = [], isLoading } = useGetCategoriesQuery();
  // keep showing the category from the URL while the categories load
  // (an unknown one is removed from the URL by ProductsView)
  const categoryMissing = category !== "" && !categories.some((item) => item.slug === category);

  return (
    <div className={className}>
      <Select
        id={`${idPrefix}-category`}
        label="Category"
        value={category}
        disabled={isLoading}
        onChange={(event) => dispatch(categoryChanged(event.target.value))}
      >
        <option value="">All categories</option>
        {categoryMissing && <option value={category}>{isLoading ? "Loading…" : category}</option>}
        {categories.map((item) => (
          <option key={item.slug} value={item.slug}>
            {item.name}
          </option>
        ))}
      </Select>

      <Select
        id={`${idPrefix}-sort`}
        label="Sort by"
        value={sort}
        onChange={(event) => {
          if (isSortOption(event.target.value)) dispatch(sortChanged(event.target.value));
        }}
      >
        {SORT_OPTIONS.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </Select>
    </div>
  );
}
