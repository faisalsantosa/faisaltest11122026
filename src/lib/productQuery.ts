import { PRODUCT_LIST_FIELDS, type ProductSummary } from "@/types/product";

export const PAGE_SIZE = 10;

export type SortOption =
  | "default"
  | "title_asc"
  | "title_desc"
  | "price_asc"
  | "price_desc"
  | "rating_desc"
  | "stock_asc"
  | "stock_desc";

export const SORT_OPTIONS: { value: SortOption; label: string }[] = [
  { value: "default", label: "Default order" },
  { value: "title_asc", label: "Name: A to Z" },
  { value: "title_desc", label: "Name: Z to A" },
  { value: "price_asc", label: "Price: low to high" },
  { value: "price_desc", label: "Price: high to low" },
  { value: "rating_desc", label: "Rating: high to low" },
  { value: "stock_asc", label: "Stock: low to high" },
  { value: "stock_desc", label: "Stock: high to low" },
];

export interface ProductFilters {
  search: string;
  category: string;
  sort: SortOption;
  page: number;
}

export const DEFAULT_FILTERS: ProductFilters = {
  search: "",
  category: "",
  sort: "default",
  page: 1,
};

export function isSortOption(value: string): value is SortOption {
  return SORT_OPTIONS.some((option) => option.value === value);
}

export function parseFilters(params: URLSearchParams): ProductFilters {
  const sort = params.get("sort") ?? "";
  const page = Number(params.get("page"));

  return {
    search: (params.get("search") ?? "").trim(),
    // slugs are lowercase, "Laptops" would not match the dropdown
    category: (params.get("category") ?? "").trim().toLowerCase(),
    sort: isSortOption(sort) ? sort : "default",
    page: Number.isInteger(page) && page > 0 ? page : 1,
  };
}

// Default values are left out so the URL stays short
export function filtersToQueryString(filters: ProductFilters): string {
  const params = new URLSearchParams();
  if (filters.search) params.set("search", filters.search);
  if (filters.category) params.set("category", filters.category);
  if (filters.sort !== "default") params.set("sort", filters.sort);
  if (filters.page > 1) params.set("page", String(filters.page));
  return params.toString();
}

export function areFiltersEqual(a: ProductFilters, b: ProductFilters): boolean {
  return (
    a.search === b.search && a.category === b.category && a.sort === b.sort && a.page === b.page
  );
}

// Same search, category and sort, the page may differ
export function isSameList(a: ProductFilters, b: ProductFilters): boolean {
  return a.search === b.search && a.category === b.category && a.sort === b.sort;
}

// "price_desc" -> { sortBy: "price", order: "desc" }
export function getSortParams(sort: SortOption): { sortBy: string; order: string } | null {
  if (sort === "default") return null;
  const [sortBy, order] = sort.split("_");
  return { sortBy, order };
}

export interface ProductsRequest {
  url: string;
  params: Record<string, string>;
  filterCategoryLocally: boolean;
}

export function buildProductsRequest(filters: ProductFilters): ProductsRequest {
  const params: Record<string, string> = { select: PRODUCT_LIST_FIELDS };

  const sortParams = getSortParams(filters.sort);
  if (sortParams) {
    params.sortBy = sortParams.sortBy;
    params.order = sortParams.order;
  }

  // DummyJSON search can't filter by category, so we load all search results
  // and filter + paginate them on the client
  if (filters.search && filters.category) {
    return {
      url: "/products/search",
      params: { ...params, q: filters.search, limit: "0" },
      filterCategoryLocally: true,
    };
  }

  params.limit = String(PAGE_SIZE);
  params.skip = String((filters.page - 1) * PAGE_SIZE);

  if (filters.search) {
    return {
      url: "/products/search",
      params: { ...params, q: filters.search },
      filterCategoryLocally: false,
    };
  }

  if (filters.category) {
    return {
      url: `/products/category/${encodeURIComponent(filters.category)}`,
      params,
      filterCategoryLocally: false,
    };
  }

  return { url: "/products", params, filterCategoryLocally: false };
}

export function filterAndPaginate(products: ProductSummary[], category: string, page: number) {
  const matching = products.filter((product) => product.category === category);
  const skip = (page - 1) * PAGE_SIZE;

  return {
    products: matching.slice(skip, skip + PAGE_SIZE),
    total: matching.length,
    skip,
    limit: PAGE_SIZE,
  };
}

export function getTotalPages(total: number): number {
  return Math.max(1, Math.ceil(total / PAGE_SIZE));
}
