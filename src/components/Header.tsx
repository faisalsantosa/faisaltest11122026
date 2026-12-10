import Link from "next/link";

export function Header() {
  return (
    <header className="border-b border-zinc-200 bg-white">
      <div className="mx-auto flex h-14 w-full max-w-6xl items-center justify-between px-4">
        <Link href="/products" className="font-semibold tracking-tight">
          Inventory Portal
        </Link>
        <nav className="flex items-center gap-4 text-sm">
          <Link href="/products" className="text-zinc-600 hover:text-zinc-900">
            Products
          </Link>
          <Link
            href="/products/new"
            className="rounded-lg bg-zinc-900 px-3 py-1.5 font-medium text-white hover:bg-zinc-700"
          >
            Add product
          </Link>
        </nav>
      </div>
    </header>
  );
}
