import Image from "next/image";
import { ProductPrice } from "./ProductPrice";
import { type ProductSummary } from "@/types/product";
import { ProductActions, type ProductActionHandlers } from "./ProductActions";
import { StockBadge } from "./StockBadge";

interface ProductTableProps extends ProductActionHandlers {
  products: ProductSummary[];
}

export function ProductTable({ products, onEdit, onDelete }: ProductTableProps) {
  return (
    <div className="overflow-x-auto rounded-xl border border-zinc-200 bg-white">
      <table className="w-full min-w-[720px] text-left text-sm">
        <thead className="border-b border-zinc-200 bg-zinc-50 text-xs tracking-wide text-zinc-500 uppercase">
          <tr>
            <th className="px-4 py-3 font-medium">Product</th>
            <th className="px-4 py-3 font-medium">Category</th>
            <th className="px-4 py-3 text-right font-medium">Price</th>
            <th className="px-4 py-3 font-medium">Stock</th>
            <th className="px-4 py-3 text-right font-medium">Rating</th>
            <th className="px-4 py-3">
              <span className="sr-only">Actions</span>
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-zinc-100">
          {products.map((product) => (
            <tr key={product.id} className="hover:bg-zinc-50">
              <td className="px-4 py-3">
                <div className="flex items-center gap-3">
                  {/* products made in the wizard have no image */}
                  {product.thumbnail ? (
                    <Image
                      src={product.thumbnail}
                      alt=""
                      width={40}
                      height={40}
                      className="size-10 rounded-md bg-zinc-100 object-cover"
                    />
                  ) : (
                    <div className="size-10 shrink-0 rounded-md bg-zinc-100" />
                  )}
                  {/* max width so a long title is cut off instead of widening the table */}
                  <div className="max-w-72 min-w-0">
                    <p className="truncate font-medium text-zinc-900" title={product.title}>
                      {product.title}
                    </p>
                    <p className="truncate text-xs text-zinc-500">{product.brand ?? "No brand"}</p>
                  </div>
                </div>
              </td>
              <td className="px-4 py-3 text-zinc-600 capitalize">
                {product.category.replace(/-/g, " ")}
              </td>
              <td className="px-4 py-3 text-right tabular-nums">
                <ProductPrice
                  price={product.price}
                  discountPercentage={product.discountPercentage}
                />
              </td>
              <td className="px-4 py-3">
                <StockBadge stock={product.stock} />
              </td>
              <td className="px-4 py-3 text-right text-zinc-600 tabular-nums">
                {product.rating.toFixed(1)}
              </td>
              <td className="px-4 py-3">
                <ProductActions product={product} onEdit={onEdit} onDelete={onDelete} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
