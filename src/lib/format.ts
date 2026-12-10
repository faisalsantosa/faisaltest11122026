export function formatPrice(value: number): string {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(value);
}

export type StockStatus = "in" | "low" | "out";

export function getStockStatus(stock: number): StockStatus {
  if (stock <= 0) return "out";
  if (stock < 10) return "low";
  return "in";
}

export function getDiscountedPrice(price: number, discountPercentage: number): number {
  return Math.round(price * (1 - discountPercentage / 100) * 100) / 100;
}
