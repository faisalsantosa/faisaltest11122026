import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import {
  areFiltersEqual,
  DEFAULT_FILTERS,
  type ProductFilters,
  type SortOption,
} from "@/lib/productQuery";

export interface ProductsFilterState {
  filters: ProductFilters;
  /** False until the filters have been read from the URL for the first time. */
  hydrated: boolean;
}

export const initialProductsFilterState: ProductsFilterState = {
  filters: DEFAULT_FILTERS,
  hydrated: false,
};

/**
 * Client UI state for the inventory directory. Changing any filter other
 * than the page sends the user back to page 1 so results never point past
 * the end of a smaller result set.
 */
export const productsFilterSlice = createSlice({
  name: "productsFilter",
  initialState: initialProductsFilterState,
  reducers: {
    /** Replaces all filters with values read from the URL. */
    filtersHydrated(state, action: PayloadAction<ProductFilters>) {
      state.hydrated = true;
      if (!areFiltersEqual(state.filters, action.payload)) {
        state.filters = action.payload;
      }
    },
    searchChanged(state, action: PayloadAction<string>) {
      const search = action.payload.trim();
      if (search === state.filters.search) return;
      state.filters.search = search;
      state.filters.page = 1;
    },
    categoryChanged(state, action: PayloadAction<string>) {
      if (action.payload === state.filters.category) return;
      state.filters.category = action.payload;
      state.filters.page = 1;
    },
    sortChanged(state, action: PayloadAction<SortOption>) {
      if (action.payload === state.filters.sort) return;
      state.filters.sort = action.payload;
      state.filters.page = 1;
    },
    pageChanged(state, action: PayloadAction<number>) {
      state.filters.page = Math.max(1, Math.trunc(action.payload));
    },
    filtersReset(state) {
      state.filters = DEFAULT_FILTERS;
    },
  },
  selectors: {
    selectFilters: (state) => state.filters,
    selectFiltersHydrated: (state) => state.hydrated,
  },
});

export const {
  filtersHydrated,
  searchChanged,
  categoryChanged,
  sortChanged,
  pageChanged,
  filtersReset,
} = productsFilterSlice.actions;

export const { selectFilters, selectFiltersHydrated } = productsFilterSlice.selectors;

export default productsFilterSlice.reducer;
