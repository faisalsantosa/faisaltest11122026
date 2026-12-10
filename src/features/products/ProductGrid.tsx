import Image from "next/image";
import { formatPrice, getDiscountedPrice } from "@/lib/format";
import { type ProductSummary } from "@/types/product";
import { ProductActions, type ProductActionHandlers } from "./ProductActions";
import { StockBadge } from "./StockBadge";

interface ProductGridProps extends ProductActionHandlers {
  products: ProductSummary[];
}

export function ProductGrid({ products, onEdit, onDelete }: ProductGridProps) {
  return (
    <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      {products.map((product) => (
        <li
          key={product.id}
          className="flex flex-col overflow-hidden rounded-xl border border-zinc-200 bg-white"
        >
          <div className="relative aspect-[4/3] bg-zinc-100">
            <Image
              src={product.thumbnail}
              alt={product.title}
              fill
              sizes="(min-width: 1280px) 25vw, (min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
              className="object-contain p-4"
            />
          </div>
          <div className="flex flex-1 flex-col gap-2 p-4">
            <div>
              <p className="text-xs text-zinc-500 capitalize">
                {product.category.replace(/-/g, " ")}
              </p>
              <h3 className="line-clamp-2 font-medium text-zinc-900">{product.title}</h3>
              <p className="text-xs text-zinc-500">{product.brand ?? "No brand"}</p>
            </div>
            <div className="mt-auto flex items-end justify-between gap-2">
              <div>
                <p className="font-semibold tabular-nums">
                  {formatPrice(getDiscountedPrice(product.price, product.discountPercentage))}
                </p>
                {product.discountPercentage > 0 && (
                  <p className="text-xs text-zinc-400 tabular-nums line-through">
                    {formatPrice(product.price)}
                  </p>
                )}
              </div>
              <p className="text-sm text-zinc-600">★ {product.rating.toFixed(1)}</p>
            </div>
            <div className="flex items-center justify-between gap-2">
              <StockBadge stock={product.stock} />
              <ProductActions product={product} onEdit={onEdit} onDelete={onDelete} />
            </div>
          </div>
        </li>
      ))}
    </ul>
  );
}
