import { act, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { productsApi } from "@/services/productsApi";
import { filtersHydrated } from "@/store/slices/productsFilterSlice";
import { DEFAULT_FILTERS } from "@/lib/productQuery";
import { mockSummaries } from "@/test/mocks/data";
import { api } from "@/test/mocks/handlers";
import { server } from "@/test/mocks/server";
import { renderWithStore } from "@/test/renderWithStore";
import { ProductsView } from "./ProductsView";

let urlQuery = "";
vi.mock("next/navigation", () => ({
  usePathname: () => "/products",
  useSearchParams: () => new URLSearchParams(urlQuery),
}));

afterEach(() => {
  urlQuery = "";
});

// 13 products on the server, 10 per page
function serveThirteenProducts() {
  const allProducts = [
    ...mockSummaries,
    ...Array.from({ length: 10 }, (_, index) => ({
      ...mockSummaries[0],
      id: index + 4,
      title: `Product ${index + 4}`,
    })),
  ];
  server.use(
    http.get(api("/products"), ({ request }) => {
      const all = new URL(request.url).searchParams.get("limit") === "0";
      const products = all ? allProducts : allProducts.slice(0, 10);
      return HttpResponse.json({ products, total: 13, skip: 0, limit: 10 });
    }),
  );
}

describe("ProductsView", () => {
  it("fills the page again after its products were deleted", async () => {
    serveThirteenProducts();
    const { store } = renderWithStore(<ProductsView />);
    await screen.findByText("iPhone 15");
    expect(screen.queryByText("Product 13")).not.toBeInTheDocument();

    for (const product of mockSummaries) {
      await act(() =>
        store.dispatch(
          productsApi.endpoints.deleteProduct.initiate({ id: product.id, title: product.title }),
        ),
      );
    }

    expect(await screen.findByText("Product 13")).toBeInTheDocument();
    expect(screen.queryByText("iPhone 15")).not.toBeInTheDocument();
    expect(screen.getByText("10 products")).toBeInTheDocument();
    expect(screen.getByText("Page 1 of 1")).toBeInTheDocument();
  });

  it("closes open dialogs when another list is shown (browser back button)", async () => {
    const user = userEvent.setup();
    const { store } = renderWithStore(<ProductsView />);

    await user.click(await screen.findByRole("button", { name: "Delete iPhone 15" }));
    expect(screen.getByRole("dialog", { name: "Delete product?" })).toBeInTheDocument();
    act(() => {
      store.dispatch(filtersHydrated({ ...DEFAULT_FILTERS, category: "laptops" }));
    });
    expect(screen.queryByRole("dialog", { name: "Delete product?" })).not.toBeInTheDocument();

    act(() => {
      store.dispatch(filtersHydrated(DEFAULT_FILTERS));
    });
    await user.click(await screen.findByRole("button", { name: "Edit iPhone 15" }));
    expect(await screen.findByRole("dialog", { name: "Quick edit" })).toBeInTheDocument();
    act(() => {
      store.dispatch(filtersHydrated({ ...DEFAULT_FILTERS, page: 2 }));
    });
    await waitFor(() =>
      expect(screen.queryByRole("dialog", { name: "Quick edit" })).not.toBeInTheDocument(),
    );
  });

  it("keeps the keyboard focus in the list after a delete or a page change", async () => {
    serveThirteenProducts();
    const user = userEvent.setup();
    renderWithStore(<ProductsView />);

    await user.click(await screen.findByRole("button", { name: "Delete iPhone 15" }));
    await user.click(screen.getByRole("button", { name: "Delete" }));
    expect(screen.getByRole("region", { name: "Products" })).toHaveFocus();

    await user.click(screen.getByRole("button", { name: "Next" }));
    expect(screen.getByRole("region", { name: "Products" })).toHaveFocus();
  });

  it("drops a category from the URL that doesn't exist", async () => {
    urlQuery = "category=does-not-exist&sort=price_asc";
    const replaceState = vi.spyOn(window.history, "replaceState");
    renderWithStore(<ProductsView />);

    // the URL sync then shows all categories
    await waitFor(() => expect(replaceState).toHaveBeenLastCalledWith(null, "", "?sort=price_asc"));
  });
});
