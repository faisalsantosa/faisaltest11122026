import { shouldReplaceHistory } from "@/hooks/useProductFiltersUrlSync";
import { formatPrice, getDiscountedPrice, getStockStatus } from "./format";
import { getPageItems } from "./pagination";
import { DEFAULT_FILTERS } from "./productQuery";
import { shouldSimulateFailure } from "./simulateFailure";

describe("format", () => {
  it("formats prices as USD", () => {
    expect(formatPrice(1099.99)).toBe("$1,099.99");
    expect(formatPrice(0)).toBe("$0.00");
  });

  it("gets the stock status", () => {
    expect(getStockStatus(0)).toBe("out");
    expect(getStockStatus(-1)).toBe("out");
    expect(getStockStatus(9)).toBe("low");
    expect(getStockStatus(10)).toBe("in");
  });

  it("applies the discount rounded to cents", () => {
    expect(getDiscountedPrice(1099.99, 6.55)).toBe(1027.94);
    expect(getDiscountedPrice(100, 0)).toBe(100);
  });
});

describe("getPageItems", () => {
  it("shows every page when there are 7 or less", () => {
    expect(getPageItems(1, 1)).toEqual([1]);
    expect(getPageItems(3, 7)).toEqual([1, 2, 3, 4, 5, 6, 7]);
  });

  it("adds ellipsis around the current page", () => {
    expect(getPageItems(5, 20)).toEqual([1, "ellipsis", 4, 5, 6, "ellipsis", 20]);
    expect(getPageItems(1, 20)).toEqual([1, 2, "ellipsis", 20]);
    expect(getPageItems(20, 20)).toEqual([1, "ellipsis", 19, 20]);
    expect(getPageItems(3, 20)).toEqual([1, 2, 3, 4, "ellipsis", 20]);
  });
});

describe("shouldSimulateFailure", () => {
  it("only fails update and delete requests", () => {
    expect(shouldSimulateFailure("DELETE", 0.2, 0.1)).toBe(true);
    expect(shouldSimulateFailure("put", 0.2, 0.1)).toBe(true);
    expect(shouldSimulateFailure("PATCH", 0.2, 0.1)).toBe(true);
    expect(shouldSimulateFailure("GET", 1, 0)).toBe(false);
    expect(shouldSimulateFailure("POST", 1, 0)).toBe(false);
  });

  it("fails about rate * 100 percent of the time", () => {
    expect(shouldSimulateFailure("DELETE", 0.2, 0.19)).toBe(true);
    expect(shouldSimulateFailure("DELETE", 0.2, 0.2)).toBe(false);
    expect(shouldSimulateFailure("DELETE", 0, 0)).toBe(false);
  });

  it("is turned off in tests by the env variable", () => {
    expect(shouldSimulateFailure("DELETE")).toBe(false);
  });
});

describe("shouldReplaceHistory", () => {
  it("replaces while typing a search", () => {
    expect(shouldReplaceHistory(DEFAULT_FILTERS, { ...DEFAULT_FILTERS, search: "ph" })).toBe(true);
  });

  it("pushes for page, category and sort changes", () => {
    expect(shouldReplaceHistory(DEFAULT_FILTERS, { ...DEFAULT_FILTERS, page: 2 })).toBe(false);
    expect(shouldReplaceHistory(DEFAULT_FILTERS, { ...DEFAULT_FILTERS, category: "tops" })).toBe(
      false,
    );
    expect(shouldReplaceHistory(DEFAULT_FILTERS, { ...DEFAULT_FILTERS, sort: "price_asc" })).toBe(
      false,
    );
  });

  it("replaces when nothing changed", () => {
    expect(shouldReplaceHistory(DEFAULT_FILTERS, DEFAULT_FILTERS)).toBe(true);
  });
});
