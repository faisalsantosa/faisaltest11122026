import { type ProductList, type ProductSummary, type ProductUpdate } from "@/types/product";
import { type ProductFilters } from "./productQuery";

// DummyJSON doesn't store changes. The successful ones are kept in Redux and
// applied to every list we load, so they don't disappear when the filters change.

// Products created in the wizard get an id from here (DummyJSON always returns 195)
export const LOCAL_ID_START = 1_000_000;

export function isLocalProductId(id: number): boolean {
  return id >= LOCAL_ID_START;
}

// description is kept so the product can be found by search
export type LocalProduct = ProductSummary & { description: string };
export type DeletedProduct = Pick<ProductSummary, "id" | "title" | "brand" | "category">;

export interface LocalChanges {
  created: LocalProduct[];
  deleted: DeletedProduct[];
  updates: Record<number, ProductUpdate>;
}

type SearchableProduct = Pick<ProductSummary, "title" | "brand" | "category"> & {
  description?: string;
};

// Close to what DummyJSON does: exact category, search in title / brand / description
export function matchesFilters(product: SearchableProduct, filters: ProductFilters): boolean {
  if (filters.category && product.category !== filters.category) return false;
  const search = filters.search.toLowerCase();
  return [product.title, product.brand, product.description].some((text) =>
    text?.toLowerCase().includes(search),
  );
}

export function applyLocalChanges(
  list: ProductList,
  filters: ProductFilters,
  changes: LocalChanges,
): ProductList {
  const deletedIds = new Set(changes.deleted.map((product) => product.id));
  const products = list.products
    .filter((product) => !deletedIds.has(product.id))
    .map((product) => ({ ...product, ...changes.updates[product.id] }));
  const created = changes.created.filter((product) => matchesFilters(product, filters));
  const deletedCount = changes.deleted.filter((product) => matchesFilters(product, filters)).length;

  return {
    ...list,
    // new products are listed first on page 1
    products: filters.page === 1 ? [...created, ...products] : products,
    total: Math.max(0, list.total - deletedCount + created.length),
  };
}
