import { act, screen } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { productsApi } from "@/services/productsApi";
import { mockSummaries } from "@/test/mocks/data";
import { api } from "@/test/mocks/handlers";
import { server } from "@/test/mocks/server";
import { renderWithStore } from "@/test/renderWithStore";
import { ProductsView } from "./ProductsView";

vi.mock("next/navigation", () => ({
  usePathname: () => "/products",
  useSearchParams: () => new URLSearchParams(""),
}));

describe("ProductsView", () => {
  it("keeps the next page reachable after every product on this page was deleted", async () => {
    // 13 products on the server: page 1 is loaded, page 2 has the rest
    server.use(
      http.get(api("/products"), () =>
        HttpResponse.json({ products: mockSummaries, total: 13, skip: 0, limit: 10 }),
      ),
    );
    const { store } = renderWithStore(<ProductsView />);
    await screen.findByText("iPhone 15");

    for (const product of mockSummaries) {
      await act(() =>
        store.dispatch(
          productsApi.endpoints.deleteProduct.initiate({ id: product.id, title: product.title }),
        ),
      );
    }

    expect(screen.getByText("No products left on this page")).toBeInTheDocument();
    expect(screen.getByText("10 products")).toBeInTheDocument();
    expect(screen.getByText("Page 1 of 2")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Next" })).toBeEnabled();
  });
});
