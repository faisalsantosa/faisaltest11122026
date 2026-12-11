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
  it("fills the page again after its products were deleted", async () => {
    // 13 products on the server, 10 per page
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
});
