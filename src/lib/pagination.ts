export type PageItem = number | "ellipsis";

// Always shows first, last and the pages around the current one,
// e.g. [1, "ellipsis", 4, 5, 6, "ellipsis", 20]
export function getPageItems(current: number, total: number): PageItem[] {
  if (total <= 7) {
    return Array.from({ length: total }, (_, index) => index + 1);
  }

  const items: PageItem[] = [1];
  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);

  if (start > 2) items.push("ellipsis");
  for (let page = start; page <= end; page++) items.push(page);
  if (end < total - 1) items.push("ellipsis");

  items.push(total);
  return items;
}
