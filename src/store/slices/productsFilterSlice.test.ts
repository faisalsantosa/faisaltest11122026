import { DEFAULT_FILTERS } from "@/lib/productQuery";
import reducer, {
  categoryChanged,
  filtersHydrated,
  filtersReset,
  initialProductsFilterState,
  pageChanged,
  searchChanged,
  sortChanged,
} from "./productsFilterSlice";

const onPage3 = {
  ...initialProductsFilterState,
  filters: { ...DEFAULT_FILTERS, search: "phone", page: 3 },
};

describe("productsFilterSlice", () => {
  it("hydrates filters from the URL", () => {
    const urlFilters = {
      search: "phone",
      category: "smartphones",
      sort: "price_desc" as const,
      page: 2,
    };
    const state = reducer(initialProductsFilterState, filtersHydrated(urlFilters));
    expect(state).toEqual({ filters: urlFilters, hydrated: true });
  });

  it("keeps the same filters object when hydrating with equal values", () => {
    const state = reducer(onPage3, filtersHydrated({ ...onPage3.filters }));
    expect(state.filters).toBe(onPage3.filters);
    expect(state.hydrated).toBe(true);
  });

  it("trims the search and goes back to page 1", () => {
    const state = reducer(onPage3, searchChanged("  laptop "));
    expect(state.filters).toMatchObject({ search: "laptop", page: 1 });
  });

  it("does nothing when the search is the same after trimming", () => {
    expect(reducer(onPage3, searchChanged(" phone "))).toBe(onPage3);
  });

  it("goes back to page 1 on category or sort change", () => {
    expect(reducer(onPage3, categoryChanged("laptops")).filters).toMatchObject({
      category: "laptops",
      page: 1,
    });
    expect(reducer(onPage3, sortChanged("rating_desc")).filters).toMatchObject({
      sort: "rating_desc",
      page: 1,
    });
  });

  it("keeps the page when category or sort did not change", () => {
    expect(reducer(onPage3, categoryChanged("")).filters.page).toBe(3);
    expect(reducer(onPage3, sortChanged("default")).filters.page).toBe(3);
  });

  it("changes page but never below 1", () => {
    expect(reducer(onPage3, pageChanged(5)).filters.page).toBe(5);
    expect(reducer(onPage3, pageChanged(0)).filters.page).toBe(1);
  });

  it("resets all filters but stays hydrated", () => {
    const hydrated = { ...onPage3, hydrated: true };
    expect(reducer(hydrated, filtersReset())).toEqual({ filters: DEFAULT_FILTERS, hydrated: true });
  });
});
