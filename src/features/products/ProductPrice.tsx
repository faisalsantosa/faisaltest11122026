import { formatPrice, getDiscountedPrice } from "@/lib/format";

// The list price comes first because "Sort by price" uses it
export function ProductPrice({
  price,
  discountPercentage,
}: {
  price: number;
  discountPercentage: number;
}) {
  return (
    <div className="tabular-nums">
      <p className="font-medium">{formatPrice(price)}</p>
      {discountPercentage > 0 && (
        <p className="text-xs whitespace-nowrap text-emerald-700">
          {discountPercentage}% off · {formatPrice(getDiscountedPrice(price, discountPercentage))}
        </p>
      )}
    </div>
  );
}
