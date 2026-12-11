import { getStockStatus } from "@/lib/format";

const styles = {
  in: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
  low: "bg-amber-50 text-amber-700 ring-amber-600/20",
  out: "bg-red-50 text-red-700 ring-red-600/20",
};

const labels = {
  in: "In stock",
  low: "Low stock",
  out: "Out of stock",
};

export function StockBadge({ stock }: { stock: number }) {
  const status = getStockStatus(stock);

  return (
    <span
      className={`inline-flex w-fit items-center rounded-full px-2 py-0.5 text-xs font-medium whitespace-nowrap ring-1 ring-inset ${styles[status]}`}
    >
      {labels[status]} · {stock}
    </span>
  );
}
