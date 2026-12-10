import { type Category, type Product, type ProductSummary } from "@/types/product";

function makeProduct(id: number, title: string, category: string, price: number): Product {
  return {
    id,
    title,
    description: `${title} description`,
    category,
    price,
    discountPercentage: 10,
    rating: 4.5,
    stock: 20,
    tags: [],
    brand: "Brand",
    sku: `SKU-${id}`,
    weight: 1,
    dimensions: { width: 1, height: 1, depth: 1 },
    warrantyInformation: "",
    shippingInformation: "",
    availabilityStatus: "In Stock",
    reviews: [],
    returnPolicy: "",
    minimumOrderQuantity: 1,
    images: [],
    thumbnail: "https://cdn.dummyjson.com/thumb.webp",
  };
}

export const mockProducts: Product[] = [
  makeProduct(1, "iPhone 15", "smartphones", 999),
  makeProduct(2, "MacBook Pro", "laptops", 1999),
  makeProduct(3, "Galaxy S24", "smartphones", 899),
];

export const mockSummaries: ProductSummary[] = mockProducts.map(
  ({
    id,
    title,
    brand,
    category,
    price,
    discountPercentage,
    rating,
    stock,
    availabilityStatus,
    thumbnail,
  }) => ({
    id,
    title,
    brand,
    category,
    price,
    discountPercentage,
    rating,
    stock,
    availabilityStatus,
    thumbnail,
  }),
);

export const mockCategories: Category[] = [
  { slug: "laptops", name: "Laptops", url: "https://dummyjson.com/products/category/laptops" },
  {
    slug: "smartphones",
    name: "Smartphones",
    url: "https://dummyjson.com/products/category/smartphones",
  },
];
