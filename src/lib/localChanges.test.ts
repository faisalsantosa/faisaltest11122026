import { DEFAULT_FILTERS } from "@/lib/productQuery";
import { mockSummaries } from "@/test/mocks/data";
import {
  buildLocalList,
  type CatalogProduct,
  hasLocalChanges,
  isLocalProductId,
  type LocalChanges,
  LOCAL_ID_START,
  matchesFilters,
} from "./localChanges";

const noChanges: LocalChanges = { created: [], deleted: [], updates: {} };
const created: CatalogProduct = {
  ...mockSummaries[0],
  id: LOCAL_ID_START,
  title: "Pixel 9",
  price: 500,
  description: "A new phone with a great camera",
  thumbnail: "",
};
// 12 products: "Product 1" ... "Product 12", price = id
const catalog: CatalogProduct[] = Array.from({ length: 12 }, (_, index) => ({
  ...mockSummaries[0],
  id: index + 1,
  title: `Product ${index + 1}`,
  price: index + 1,
  description: "Something to sell",
}));
const ids = (list: { products: { id: number }[] }) => list.products.map((product) => product.id);

describe("matchesFilters", () => {
  it("checks the category and searches title and description like DummyJSON", () => {
    expect(matchesFilters(created, DEFAULT_FILTERS)).toBe(true);
    expect(matchesFilters(created, { ...DEFAULT_FILTERS, category: "laptops" })).toBe(false);
    expect(matchesFilters(created, { ...DEFAULT_FILTERS, search: "PIXEL" })).toBe(true);
    expect(matchesFilters(created, { ...DEFAULT_FILTERS, search: "camera" })).toBe(true);
    // DummyJSON search doesn't look at the brand
    expect(matchesFilters(created, { ...DEFAULT_FILTERS, search: "brand" })).toBe(false);
  });
});

describe("hasLocalChanges", () => {
  it("is true as soon as something was created, deleted or edited", () => {
    expect(hasLocalChanges(noChanges)).toBe(false);
    expect(hasLocalChanges({ ...noChanges, deleted: [1] })).toBe(true);
    expect(hasLocalChanges({ ...noChanges, updates: { 1: { price: 2 } } })).toBe(true);
    expect(hasLocalChanges({ ...noChanges, created: [created] })).toBe(true);
  });
});

describe("buildLocalList", () => {
  it("pages like DummyJSON", () => {
    const page2 = buildLocalList(catalog, { ...DEFAULT_FILTERS, page: 2 }, noChanges);
    expect(ids(page2)).toEqual([11, 12]);
    expect(page2).toMatchObject({ total: 12, skip: 10, limit: 10, pageCount: 2 });
  });

  it("fills the page again after a delete", () => {
    const list = buildLocalList(catalog, DEFAULT_FILTERS, { ...noChanges, deleted: [2] });
    expect(ids(list)).toEqual([1, 3, 4, 5, 6, 7, 8, 9, 10, 11]);
    expect(list.total).toBe(11);
  });

  it("puts created products first, but keeps 10 per page", () => {
    const changes = { ...noChanges, created: [created] };
    const page1 = buildLocalList(catalog, DEFAULT_FILTERS, changes);
    expect(ids(page1)).toEqual([LOCAL_ID_START, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
    expect(page1.total).toBe(13);
    expect(ids(buildLocalList(catalog, { ...DEFAULT_FILTERS, page: 2 }, changes))).toEqual([
      10, 11, 12,
    ]);
  });

  it("sorts created and edited products with the rest", () => {
    const changes = {
      ...noChanges,
      created: [{ ...created, price: 2.5 }],
      updates: { 1: { price: 99 } },
    };
    const list = buildLocalList(catalog, { ...DEFAULT_FILTERS, sort: "price_asc" }, changes);
    expect(ids(list).slice(0, 3)).toEqual([2, LOCAL_ID_START, 3]);
    const last = buildLocalList(catalog, { ...DEFAULT_FILTERS, sort: "price_desc" }, changes);
    expect(ids(last)[0]).toBe(1);
  });

  it("sorts titles like DummyJSON", () => {
    const list = buildLocalList(catalog, { ...DEFAULT_FILTERS, sort: "title_asc" }, noChanges);
    expect(list.products.slice(0, 3).map((product) => product.title)).toEqual([
      "Product 1",
      "Product 2",
      "Product 3",
    ]);
  });

  it("searches the edited title", () => {
    const changes = { ...noChanges, updates: { 5: { title: "Ultra Wide" } } };
    expect(ids(buildLocalList(catalog, { ...DEFAULT_FILTERS, search: "ultra" }, changes))).toEqual([
      5,
    ]);
    expect(
      ids(buildLocalList(catalog, { ...DEFAULT_FILTERS, search: "product 5" }, changes)),
    ).toEqual([]);
  });
});

describe("isLocalProductId", () => {
  it("knows ids of created products", () => {
    expect(isLocalProductId(LOCAL_ID_START)).toBe(true);
    expect(isLocalProductId(194)).toBe(false);
  });
});
