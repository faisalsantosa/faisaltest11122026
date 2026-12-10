import { http, HttpResponse } from "msw";
import { DEFAULT_FILTERS } from "@/lib/productQuery";
import { makeStore } from "@/store/store";
import { selectToasts } from "@/store/slices/toastSlice";
import { api } from "@/test/mocks/handlers";
import { server } from "@/test/mocks/server";
import { productsApi } from "./productsApi";
import { retryRequest } from "./retry";

const failWith500 = () => HttpResponse.json({ message: "Server error" }, { status: 500 });

// Store with the first product page already in the cache
async function setupStore() {
  const store = makeStore();
  await store.dispatch(productsApi.endpoints.getProducts.initiate(DEFAULT_FILTERS));
  return store;
}

function cachedList(store: ReturnType<typeof makeStore>) {
  return productsApi.endpoints.getProducts.select(DEFAULT_FILTERS)(store.getState()).data;
}

describe("optimistic delete", () => {
  it("removes the product right away and keeps it removed on success", async () => {
    const store = await setupStore();

    const request = store.dispatch(
      productsApi.endpoints.deleteProduct.initiate({ id: 1, title: "iPhone 15" }),
    );
    // before the server answered
    expect(cachedList(store)?.products.map((product) => product.id)).toEqual([2, 3]);
    expect(cachedList(store)?.total).toBe(2);

    await request;
    expect(cachedList(store)?.products.map((product) => product.id)).toEqual([2, 3]);
    expect(selectToasts(store.getState())).toMatchObject([
      { type: "success", message: '"iPhone 15" was deleted.' },
    ]);
  });

  it("rolls back and shows an error toast with retry when the request fails", async () => {
    const store = await setupStore();
    server.use(http.delete(api("/products/:id"), failWith500));

    const request = store.dispatch(
      productsApi.endpoints.deleteProduct.initiate({ id: 1, title: "iPhone 15" }),
    );
    expect(cachedList(store)?.products).toHaveLength(2);

    await request;
    expect(cachedList(store)?.products.map((product) => product.id)).toEqual([1, 2, 3]);
    expect(cachedList(store)?.total).toBe(3);

    const [toast] = selectToasts(store.getState());
    expect(toast).toMatchObject({
      type: "error",
      message: 'Could not delete "iPhone 15". The change was rolled back.',
      retry: { endpoint: "deleteProduct", args: { id: 1, title: "iPhone 15" } },
    });

    // Retry button: the server works again this time
    server.resetHandlers();
    if (!toast.retry) throw new Error("expected a retry request");
    await store.dispatch(retryRequest(toast.retry));
    expect(cachedList(store)?.products.map((product) => product.id)).toEqual([2, 3]);
  });
});

describe("optimistic update", () => {
  const changes = { title: "iPhone 15 Pro", price: 1199 };

  it("updates the list and detail caches right away", async () => {
    const store = await setupStore();
    await store.dispatch(productsApi.endpoints.getProductById.initiate(1));

    const request = store.dispatch(
      productsApi.endpoints.updateProduct.initiate({ id: 1, title: "iPhone 15", changes }),
    );
    expect(cachedList(store)?.products[0]).toMatchObject(changes);
    expect(productsApi.endpoints.getProductById.select(1)(store.getState()).data).toMatchObject(
      changes,
    );

    await request;
    expect(cachedList(store)?.products[0]).toMatchObject(changes);
    expect(selectToasts(store.getState())[0].message).toBe('"iPhone 15 Pro" was updated.');
  });

  it("rolls back both caches when the request fails", async () => {
    const store = await setupStore();
    await store.dispatch(productsApi.endpoints.getProductById.initiate(1));
    server.use(http.put(api("/products/:id"), failWith500));

    await store.dispatch(
      productsApi.endpoints.updateProduct.initiate({ id: 1, title: "iPhone 15", changes }),
    );

    expect(cachedList(store)?.products[0]).toMatchObject({ title: "iPhone 15", price: 999 });
    expect(productsApi.endpoints.getProductById.select(1)(store.getState()).data).toMatchObject({
      title: "iPhone 15",
      price: 999,
    });
    const [toast] = selectToasts(store.getState());
    expect(toast).toMatchObject({
      type: "error",
      retry: { endpoint: "updateProduct", args: { id: 1, title: "iPhone 15", changes } },
    });

    server.resetHandlers();
    if (!toast.retry) throw new Error("expected a retry request");
    await store.dispatch(retryRequest(toast.retry));
    expect(cachedList(store)?.products[0]).toMatchObject(changes);
  });
});

describe("getProducts", () => {
  it("filters search results by category on the client", async () => {
    const store = makeStore();
    let requestUrl: URL | undefined;
    server.use(
      http.get(api("/products/search"), ({ request }) => {
        requestUrl = new URL(request.url);
        return HttpResponse.json({
          products: [
            { id: 1, category: "smartphones" },
            { id: 2, category: "laptops" },
            { id: 3, category: "smartphones" },
          ],
          total: 3,
          skip: 0,
          limit: 0,
        });
      }),
    );

    const filters = { ...DEFAULT_FILTERS, search: "phone", category: "smartphones" };
    const { data } = await store.dispatch(productsApi.endpoints.getProducts.initiate(filters));

    expect(requestUrl?.searchParams.get("q")).toBe("phone");
    expect(requestUrl?.searchParams.get("limit")).toBe("0");
    expect(data?.products.map((product) => product.id)).toEqual([1, 3]);
    expect(data?.total).toBe(2);
  });

  it("returns the error when the request fails", async () => {
    const store = makeStore();
    server.use(http.get(api("/products"), failWith500));

    const result = await store.dispatch(
      productsApi.endpoints.getProducts.initiate(DEFAULT_FILTERS),
    );
    expect(result.error).toMatchObject({ status: 500 });
  });
});
