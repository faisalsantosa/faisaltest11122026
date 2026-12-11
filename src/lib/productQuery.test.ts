import { type ProductSummary } from "@/types/product";
import {
  areFiltersEqual,
  buildProductsRequest,
  DEFAULT_FILTERS,
  filterAndPaginate,
  filtersToQueryString,
  getSortParams,
  getTotalPages,
  isSortOption,
  parseFilters,
} from "./productQuery";

describe("parseFilters", () => {
  it("reads all filters from the URL", () => {
    const params = new URLSearchParams("search=phone&category=smartphones&sort=price_desc&page=2");
    expect(parseFilters(params)).toEqual({
      search: "phone",
      category: "smartphones",
      sort: "price_desc",
      page: 2,
    });
  });

  it("falls back to defaults for missing or invalid values", () => {
    expect(parseFilters(new URLSearchParams(""))).toEqual(DEFAULT_FILTERS);
    expect(parseFilters(new URLSearchParams("sort=random&page=-3"))).toEqual(DEFAULT_FILTERS);
    expect(parseFilters(new URLSearchParams("page=1.5")).page).toBe(1);
    expect(parseFilters(new URLSearchParams("page=abc")).page).toBe(1);
  });

  it("lowercases the category, slugs are lowercase", () => {
    expect(parseFilters(new URLSearchParams("category=Laptops")).category).toBe("laptops");
  });

  it("trims search and category", () => {
    const filters = parseFilters(new URLSearchParams("search=%20phone%20&category=%20laptops"));
    expect(filters.search).toBe("phone");
    expect(filters.category).toBe("laptops");
  });
});

describe("filtersToQueryString", () => {
  it("leaves out default values", () => {
    expect(filtersToQueryString(DEFAULT_FILTERS)).toBe("");
    expect(filtersToQueryString({ ...DEFAULT_FILTERS, search: "phone" })).toBe("search=phone");
  });

  it("round-trips with parseFilters", () => {
    const filters = { search: "red dress", category: "tops", sort: "title_asc" as const, page: 3 };
    const query = filtersToQueryString(filters);
    expect(query).toBe("search=red+dress&category=tops&sort=title_asc&page=3");
    expect(parseFilters(new URLSearchParams(query))).toEqual(filters);
  });
});

describe("small helpers", () => {
  it("compares filters by value", () => {
    expect(areFiltersEqual(DEFAULT_FILTERS, { ...DEFAULT_FILTERS })).toBe(true);
    expect(areFiltersEqual(DEFAULT_FILTERS, { ...DEFAULT_FILTERS, page: 2 })).toBe(false);
  });

  it("checks sort options", () => {
    expect(isSortOption("rating_desc")).toBe(true);
    expect(isSortOption("rating_asc")).toBe(false);
  });

  it("splits sort into sortBy and order", () => {
    expect(getSortParams("default")).toBeNull();
    expect(getSortParams("price_desc")).toEqual({ sortBy: "price", order: "desc" });
  });

  it("counts pages with at least one page", () => {
    expect(getTotalPages(0)).toBe(1);
    expect(getTotalPages(10)).toBe(1);
    expect(getTotalPages(11)).toBe(2);
    expect(getTotalPages(194)).toBe(20);
  });
});

describe("buildProductsRequest", () => {
  it("lists all products with paging", () => {
    const request = buildProductsRequest({ ...DEFAULT_FILTERS, page: 3 });
    expect(request.url).toBe("/products");
    expect(request.params).toMatchObject({ limit: "10", skip: "20" });
    expect(request.params).not.toHaveProperty("sortBy");
    expect(request.filterCategoryLocally).toBe(false);
  });

  it("uses the search endpoint for a search", () => {
    const request = buildProductsRequest({
      ...DEFAULT_FILTERS,
      search: "phone",
      sort: "price_asc",
    });
    expect(request.url).toBe("/products/search");
    expect(request.params).toMatchObject({ q: "phone", sortBy: "price", order: "asc", skip: "0" });
  });

  it("uses the category endpoint for a category", () => {
    const request = buildProductsRequest({ ...DEFAULT_FILTERS, category: "home-decoration" });
    expect(request.url).toBe("/products/category/home-decoration");
  });

  it("loads all search results when search and category are combined", () => {
    const request = buildProductsRequest({
      ...DEFAULT_FILTERS,
      search: "phone",
      category: "smartphones",
      page: 2,
    });
    expect(request.url).toBe("/products/search");
    expect(request.params).toMatchObject({ q: "phone", limit: "0" });
    expect(request.params).not.toHaveProperty("skip");
    expect(request.filterCategoryLocally).toBe(true);
  });
});

describe("filterAndPaginate", () => {
  const products = Array.from({ length: 25 }, (_, index) => ({
    id: index + 1,
    category: index % 2 === 0 ? "smartphones" : "laptops",
  })) as ProductSummary[];

  it("keeps only the category and returns the requested page", () => {
    const page2 = filterAndPaginate(products, "smartphones", 2);
    expect(page2.total).toBe(13);
    expect(page2.products).toHaveLength(3);
    expect(page2.products.every((product) => product.category === "smartphones")).toBe(true);
    expect(page2).toMatchObject({ skip: 10, limit: 10 });
  });

  it("returns an empty page past the end", () => {
    expect(filterAndPaginate(products, "laptops", 5).products).toEqual([]);
  });
});
