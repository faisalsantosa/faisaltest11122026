import { DEFAULT_FILTERS } from "@/lib/productQuery";
import { mockSummaries } from "@/test/mocks/data";
import { type ProductList } from "@/types/product";
import {
  applyLocalChanges,
  isLocalProductId,
  type LocalChanges,
  LOCAL_ID_START,
  type LocalProduct,
  matchesFilters,
} from "./localChanges";

const list: ProductList = { products: mockSummaries, total: 30, skip: 0, limit: 10, pageCount: 3 };
const noChanges: LocalChanges = { created: [], deleted: [], updates: {} };
const created: LocalProduct = {
  ...mockSummaries[0],
  id: LOCAL_ID_START,
  title: "Pixel 9",
  description: "A new phone with a great camera",
  thumbnail: "",
};

describe("matchesFilters", () => {
  it("checks the category and searches title, brand and description", () => {
    expect(matchesFilters(created, DEFAULT_FILTERS)).toBe(true);
    expect(matchesFilters(created, { ...DEFAULT_FILTERS, category: "laptops" })).toBe(false);
    expect(matchesFilters(created, { ...DEFAULT_FILTERS, search: "pixel" })).toBe(true);
    expect(matchesFilters(created, { ...DEFAULT_FILTERS, search: "camera" })).toBe(true);
    expect(matchesFilters(created, { ...DEFAULT_FILTERS, search: "tablet" })).toBe(false);
  });
});

describe("applyLocalChanges", () => {
  it("leaves the list as it is without changes", () => {
    expect(applyLocalChanges(list, DEFAULT_FILTERS, noChanges)).toEqual(list);
  });

  it("hides deleted products and lowers the total", () => {
    const changes = { ...noChanges, deleted: [mockSummaries[0]] };
    const result = applyLocalChanges(list, DEFAULT_FILTERS, changes);

    expect(result.products.map((product) => product.id)).toEqual([2, 3]);
    expect(result.total).toBe(29);
    expect(result.pageCount).toBe(3);
  });

  it("applies edits", () => {
    const changes = { ...noChanges, updates: { 2: { price: 5, stock: 1 } } };
    const result = applyLocalChanges(list, DEFAULT_FILTERS, changes);
    expect(result.products[1]).toMatchObject({ id: 2, price: 5, stock: 1 });
  });

  it("adds created products to page 1 of matching lists", () => {
    const changes = { ...noChanges, created: [created] };

    const page1 = applyLocalChanges(list, DEFAULT_FILTERS, changes);
    expect(page1.products[0].id).toBe(LOCAL_ID_START);
    expect(page1.total).toBe(31);

    const page2 = applyLocalChanges(list, { ...DEFAULT_FILTERS, page: 2 }, changes);
    expect(page2.products.some((product) => product.id === LOCAL_ID_START)).toBe(false);

    const otherCategory = applyLocalChanges(
      list,
      { ...DEFAULT_FILTERS, category: "laptops" },
      changes,
    );
    expect(otherCategory.total).toBe(30);
  });

  it("knows which ids are local", () => {
    expect(isLocalProductId(LOCAL_ID_START)).toBe(true);
    expect(isLocalProductId(194)).toBe(false);
  });
});
