/**
 * Types mirroring the DummyJSON products API.
 * @see https://dummyjson.com/docs/products
 */

export type AvailabilityStatus = "In Stock" | "Low Stock" | "Out of Stock";

export interface ProductDimensions {
  width: number;
  height: number;
  depth: number;
}

export interface ProductReview {
  rating: number;
  comment: string;
  date: string;
  reviewerName: string;
  reviewerEmail: string;
}

export interface ProductMeta {
  createdAt: string;
  updatedAt: string;
  barcode: string;
  qrCode: string;
}

/** Full product record returned by `GET /products/{id}`. */
export interface Product {
  id: number;
  title: string;
  description: string;
  category: string;
  price: number;
  discountPercentage: number;
  rating: number;
  stock: number;
  tags: string[];
  /** Some products (e.g. groceries) have no brand. */
  brand?: string;
  sku: string;
  weight: number;
  dimensions: ProductDimensions;
  warrantyInformation: string;
  shippingInformation: string;
  availabilityStatus: AvailabilityStatus;
  reviews: ProductReview[];
  returnPolicy: string;
  minimumOrderQuantity: number;
  meta: ProductMeta;
  images: string[];
  thumbnail: string;
}

/** Fields requested via `select=` for directory views, keeping payloads small. */
export const PRODUCT_SUMMARY_FIELDS = [
  "title",
  "brand",
  "category",
  "price",
  "discountPercentage",
  "rating",
  "stock",
  "availabilityStatus",
  "thumbnail",
] as const satisfies readonly (keyof Product)[];

export type ProductSummaryField = (typeof PRODUCT_SUMMARY_FIELDS)[number];

/** Slimmed-down product used by the inventory directory (table and cards). */
export type ProductSummary = Pick<Product, "id" | ProductSummaryField>;

/** Paginated envelope shared by the list, search and category endpoints. */
export interface PaginatedResponse<TItem> {
  products: TItem[];
  total: number;
  skip: number;
  limit: number;
}

export type ProductsResponse = PaginatedResponse<ProductSummary>;

/** Item returned by `GET /products/categories`. */
export interface Category {
  slug: string;
  name: string;
  url: string;
}

/** Fields that can be changed through `PUT /products/{id}`. */
export type ProductUpdate = Partial<
  Pick<Product, "title" | "price" | "stock" | "discountPercentage" | "brand" | "description">
>;
