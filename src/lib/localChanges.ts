import { type ProductList, type ProductSummary, type ProductUpdate } from "@/types/product";
import { getSortParams, getTotalPages, PAGE_SIZE, type ProductFilters } from "./productQuery";

// DummyJSON doesn't store changes, so they are kept in Redux (also the ones
// still running). While there are any, lists are built here from all products,
// so search, sort and pages include them (see getProducts in productsApi).

// Products created in the wizard get an id from here (DummyJSON always returns 195)
export const LOCAL_ID_START = 1_000_000;

export function isLocalProductId(id: number): boolean {
  return id >= LOCAL_ID_START;
}

// description is needed for search
export type CatalogProduct = ProductSummary & { description?: string };

export interface LocalChanges {
  created: CatalogProduct[];
  deleted: number[];
  updates: Record<number, ProductUpdate>;
}

export function hasLocalChanges(changes: LocalChanges): boolean {
  return (
    changes.created.length > 0 ||
    changes.deleted.length > 0 ||
    Object.keys(changes.updates).length > 0
  );
}

// Put back the old values, but only where our change is still there.
// A newer edit of the same product may have changed the field since.
export function restoreFields(
  product: ProductUpdate,
  changes: ProductUpdate,
  previous: ProductUpdate,
) {
  (Object.keys(changes) as (keyof ProductUpdate)[]).forEach((key) => {
    if (product[key] === changes[key]) Object.assign(product, { [key]: previous[key] });
  });
}

// Same as DummyJSON: exact category, search in title and description
export function matchesFilters(product: CatalogProduct, filters: ProductFilters): boolean {
  if (filters.category && product.category !== filters.category) return false;
  const search = filters.search.toLowerCase();
  return [product.title, product.description].some((text) => text?.toLowerCase().includes(search));
}

// DummyJSON sorts titles like this ("iPhone 6" before "iPhone 12", case ignored)
const compareTitles = new Intl.Collator("en", { numeric: true, sensitivity: "base" }).compare;

function sortProducts(products: CatalogProduct[], filters: ProductFilters) {
  const sort = getSortParams(filters.sort);
  if (!sort) return products; // created products first, then the DummyJSON order
  const key = sort.sortBy as "title" | "price" | "rating" | "stock";
  const direction = sort.order === "asc" ? 1 : -1;
  return [...products].sort(
    (a, b) => direction * (key === "title" ? compareTitles(a.title, b.title) : a[key] - b[key]),
  );
}

export function buildLocalList(
  allProducts: CatalogProduct[],
  filters: ProductFilters,
  changes: LocalChanges,
): ProductList {
  const deleted = new Set(changes.deleted);
  const products = [
    ...changes.created,
    ...allProducts
      .filter((product) => !deleted.has(product.id))
      .map((product) => ({ ...product, ...changes.updates[product.id] })),
  ].filter((product) => matchesFilters(product, filters));

  const skip = (filters.page - 1) * PAGE_SIZE;
  return {
    products: sortProducts(products, filters).slice(skip, skip + PAGE_SIZE),
    total: products.length,
    skip,
    limit: PAGE_SIZE,
    pageCount: getTotalPages(products.length),
  };
}
