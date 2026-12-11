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
  brand?: string;
  sku: string;
  weight: number;
  dimensions: ProductDimensions;
  warrantyInformation: string;
  shippingInformation: string;
  availabilityStatus: string;
  reviews: ProductReview[];
  returnPolicy: string;
  minimumOrderQuantity: number;
  images: string[];
  thumbnail: string;
}

// Only the fields the list page needs (sent as ?select=...)
export const PRODUCT_LIST_FIELDS =
  "title,brand,category,price,discountPercentage,rating,stock,availabilityStatus,thumbnail";

export type ProductSummary = Pick<
  Product,
  | "id"
  | "title"
  | "brand"
  | "category"
  | "price"
  | "discountPercentage"
  | "rating"
  | "stock"
  | "availabilityStatus"
  | "thumbnail"
>;

export interface ProductsResponse {
  products: ProductSummary[];
  total: number;
  skip: number;
  limit: number;
}

// pageCount comes from the server total. A delete lowers `total`, but the other
// products stay on their server page (DummyJSON doesn't really delete), so the
// number of pages must not go down with it.
export interface ProductList extends ProductsResponse {
  pageCount: number;
}

export interface Category {
  slug: string;
  name: string;
  url: string;
}

export type ProductUpdate = Partial<
  Pick<Product, "title" | "price" | "stock" | "discountPercentage" | "brand" | "description">
>;

export interface DeleteProductArgs {
  id: number;
  title: string;
}

export interface UpdateProductArgs {
  id: number;
  title: string; // current title, used in toast messages
  changes: ProductUpdate;
}

export interface ProductVariation {
  color: string;
  size: string;
  sku: string;
  extraPrice: number;
}

// Body for POST /products/add. DummyJSON accepts extra fields and echoes them back.
export interface NewProductPayload {
  title: string;
  brand: string;
  category: string;
  description: string;
  price: number;
  stock: number;
  discountPercentage?: number;
  variations: ProductVariation[];
  weight: number;
  dimensions: ProductDimensions;
  isFragile: boolean;
  hazardousDisclaimer?: boolean;
  shippingNotes?: string;
}
