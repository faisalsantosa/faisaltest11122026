import { type ProductSummaryField, PRODUCT_SUMMARY_FIELDS } from "@/types/product";

/** Number of products shown per page in the directory. */
export const PAGE_SIZE = 10;

export const SORT_OPTIONS = [
  { value: "default", label: "Default order" },
  { value: "title_asc", label: "Name: A to Z" },
  { value: "title_desc", label: "Name: Z to A" },
  { value: "price_asc", label: "Price: low to high" },
  { value: "price_desc", label: "Price: high to low" },
  { value: "rating_desc", label: "Rating: high to low" },
  { value: "stock_asc", label: "Stock: low to high" },
  { value: "stock_desc", label: "Stock: high to low" },
] as const;

export type SortOption = (typeof SORT_OPTIONS)[number]["value"];

/** View state that is mirrored between the URL, Redux and the API cache. */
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

/** URL query keys, e.g. `/products?search=phone&category=smartphones&sort=price_desc&page=2`. */
export const FILTER_PARAM_KEYS = {
  search: "search",
  category: "category",
  sort: "sort",
  page: "page",
} as const satisfies Record<keyof ProductFilters, string>;

const SORT_VALUES: ReadonlySet<string> = new Set(SORT_OPTIONS.map((option) => option.value));

export function isSortOption(value: string): value is SortOption {
  return SORT_VALUES.has(value);
}

/** Search params as received from Next.js pages or `URLSearchParams`. */
export type SearchParamsInput =
  URLSearchParams | Readonly<Record<string, string | string[] | undefined>>;

function readParam(params: SearchParamsInput, key: string): string {
  if (params instanceof URLSearchParams) {
    return params.get(key) ?? "";
  }
  const value = params[key];
  return (Array.isArray(value) ? value[0] : value) ?? "";
}

/** Parses a page number, falling back to 1 for anything that is not a positive integer. */
export function parsePage(raw: string): number {
  if (!/^\d+$/.test(raw)) return DEFAULT_FILTERS.page;
  const page = Number(raw);
  return Number.isSafeInteger(page) && page >= 1 ? page : DEFAULT_FILTERS.page;
}

/** Reads and sanitises filters from URL search params. Invalid values fall back to defaults. */
export function parseFilters(params: SearchParamsInput): ProductFilters {
  const sort = readParam(params, FILTER_PARAM_KEYS.sort);
  return {
    search: readParam(params, FILTER_PARAM_KEYS.search).trim(),
    category: readParam(params, FILTER_PARAM_KEYS.category).trim(),
    sort: isSortOption(sort) ? sort : DEFAULT_FILTERS.sort,
    page: parsePage(readParam(params, FILTER_PARAM_KEYS.page)),
  };
}

/** Serialises filters to a query string, omitting default values so URLs stay short. */
export function filtersToQueryString(filters: ProductFilters): string {
  const params = new URLSearchParams();
  const search = filters.search.trim();
  if (search) params.set(FILTER_PARAM_KEYS.search, search);
  if (filters.category) params.set(FILTER_PARAM_KEYS.category, filters.category);
  if (filters.sort !== DEFAULT_FILTERS.sort) params.set(FILTER_PARAM_KEYS.sort, filters.sort);
  if (filters.page !== DEFAULT_FILTERS.page)
    params.set(FILTER_PARAM_KEYS.page, String(filters.page));
  return params.toString();
}

export function areFiltersEqual(a: ProductFilters, b: ProductFilters): boolean {
  return (
    a.search === b.search && a.category === b.category && a.sort === b.sort && a.page === b.page
  );
}

export interface SortParams {
  sortBy: ProductSummaryField;
  order: "asc" | "desc";
}

/** Maps a UI sort option such as `price_desc` to DummyJSON's `sortBy` / `order` params. */
export function sortToApiParams(sort: SortOption): SortParams | null {
  if (sort === "default") return null;
  const [field, order] = sort.split("_") as [ProductSummaryField, SortParams["order"]];
  return { sortBy: field, order };
}

export type ProductsRequestKind = "list" | "search" | "category" | "searchInCategory";

/** Describes the HTTP request needed to satisfy a set of filters. */
export interface ProductsRequest {
  kind: ProductsRequestKind;
  url: string;
  params: Record<string, string>;
}

/**
 * Chooses the DummyJSON endpoint for the given filters.
 *
 * DummyJSON cannot combine full-text search with a category filter, so the
 * `searchInCategory` request fetches every search match (`limit=0`) and the
 * caller filters and paginates that result client-side.
 */
export function buildProductsRequest(filters: ProductFilters): ProductsRequest {
  const search = filters.search.trim();
  const params: Record<string, string> = {
    select: PRODUCT_SUMMARY_FIELDS.join(","),
  };
  const sort = sortToApiParams(filters.sort);
  if (sort) {
    params.sortBy = sort.sortBy;
    params.order = sort.order;
  }

  const pagination = {
    limit: String(PAGE_SIZE),
    skip: String((filters.page - 1) * PAGE_SIZE),
  };

  if (search && filters.category) {
    return {
      kind: "searchInCategory",
      url: "/products/search",
      params: { ...params, q: search, limit: "0" },
    };
  }
  if (search) {
    return {
      kind: "search",
      url: "/products/search",
      params: { ...params, q: search, ...pagination },
    };
  }
  if (filters.category) {
    return {
      kind: "category",
      url: `/products/category/${encodeURIComponent(filters.category)}`,
      params: { ...params, ...pagination },
    };
  }
  return { kind: "list", url: "/products", params: { ...params, ...pagination } };
}

/** Client-side category filter and pagination for `searchInCategory` requests. */
export function paginateLocally<TItem extends { category: string }>(
  items: readonly TItem[],
  category: string,
  page: number,
): { products: TItem[]; total: number; skip: number; limit: number } {
  const matching = items.filter((item) => item.category === category);
  const skip = (page - 1) * PAGE_SIZE;
  return {
    products: matching.slice(skip, skip + PAGE_SIZE),
    total: matching.length,
    skip,
    limit: PAGE_SIZE,
  };
}

export function getTotalPages(total: number, pageSize: number = PAGE_SIZE): number {
  return Math.max(1, Math.ceil(total / pageSize));
}
