import { renderHook } from "@testing-library/react";
import { type ReactNode } from "react";
import { Provider } from "react-redux";
import { makeStore } from "@/store/store";
import { useProductFiltersUrlSync } from "./useProductFiltersUrlSync";

let urlQuery = "";
vi.mock("next/navigation", () => ({
  usePathname: () => "/products",
  useSearchParams: () => new URLSearchParams(urlQuery),
}));

function renderSync(query: string) {
  urlQuery = query;
  const store = makeStore();
  const replaceState = vi.spyOn(window.history, "replaceState");
  renderHook(() => useProductFiltersUrlSync(), {
    wrapper: ({ children }: { children: ReactNode }) => (
      <Provider store={store}>{children}</Provider>
    ),
  });
  return { store, replaceState };
}

describe("useProductFiltersUrlSync", () => {
  afterEach(() => vi.restoreAllMocks());

  it("cleans up a URL with empty or differently written values", () => {
    const { store, replaceState } = renderSync("search=&category=Laptops");

    expect(store.getState().productsFilter.filters.category).toBe("laptops");
    expect(replaceState).toHaveBeenCalledWith(null, "", "/products?category=laptops");
  });

  it("leaves a clean URL alone", () => {
    const { replaceState } = renderSync("category=laptops&page=2");
    expect(replaceState).not.toHaveBeenCalled();
  });
});
