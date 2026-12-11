import { waitFor } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { DEFAULT_FILTERS } from "@/lib/productQuery";
import { makeStore } from "@/store/store";
import { selectToasts } from "@/store/slices/toastSlice";
import { mockSummaries } from "@/test/mocks/data";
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

  it("lowers the total of other cached pages of the same list", async () => {
    // 11 products: page 1 has ids 1 and 2 (shortened), page 2 has id 3
    server.use(
      http.get(api("/products"), ({ request }) => {
        const onPage2 = new URL(request.url).searchParams.get("skip") === "10";
        const products = onPage2 ? mockSummaries.slice(2) : mockSummaries.slice(0, 2);
        return HttpResponse.json({ products, total: 11, skip: 0, limit: 10 });
      }),
    );
    const store = makeStore();
    const page1 = DEFAULT_FILTERS;
    const page2 = { ...DEFAULT_FILTERS, page: 2 };
    const sorted = { ...DEFAULT_FILTERS, sort: "price_desc" as const };
    for (const filters of [page1, page2, sorted]) {
      await store.dispatch(productsApi.endpoints.getProducts.initiate(filters));
    }
    const list = (filters: typeof page1) =>
      productsApi.endpoints.getProducts.select(filters)(store.getState()).data;

    await store.dispatch(
      productsApi.endpoints.deleteProduct.initiate({ id: 3, title: "Galaxy S24" }),
    );

    expect(list(page2)).toMatchObject({ products: [], total: 10 });
    expect(list(page1)?.total).toBe(10);
    expect(list(page1)?.products).toHaveLength(2);
    // another list: we don't know if it contains the product, so it is left alone
    expect(list(sorted)?.total).toBe(11);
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

describe("rollback with several requests at the same time", () => {
  it("only puts back the product whose delete failed, in its old position", async () => {
    const store = await setupStore();
    server.use(
      http.delete(api("/products/:id"), ({ params }) =>
        params.id === "2" ? failWith500() : HttpResponse.json({ id: 1, isDeleted: true }),
      ),
    );

    // 2 is removed first, then 1 (before it), so 2's old index is no longer right
    await Promise.all([
      store.dispatch(productsApi.endpoints.deleteProduct.initiate({ id: 2, title: "MacBook Pro" })),
      store.dispatch(productsApi.endpoints.deleteProduct.initiate({ id: 1, title: "iPhone 15" })),
    ]);

    expect(cachedList(store)?.products.map((product) => product.id)).toEqual([2, 3]);
    expect(cachedList(store)?.total).toBe(2);
  });

  it("puts back the old values of the right product after a failed update", async () => {
    const store = await setupStore();
    server.use(http.put(api("/products/:id"), failWith500));

    await Promise.all([
      store.dispatch(
        productsApi.endpoints.updateProduct.initiate({
          id: 3,
          title: "Galaxy S24",
          changes: { title: "Galaxy S24 Ultra", price: 1 },
        }),
      ),
      // deleting an earlier product moves the updated one to another index
      store.dispatch(productsApi.endpoints.deleteProduct.initiate({ id: 1, title: "iPhone 15" })),
    ]);

    const products = cachedList(store)?.products ?? [];
    expect(products.map((product) => product.id)).toEqual([2, 3]);
    expect(products[1]).toMatchObject({ title: "Galaxy S24", price: mockSummaries[2].price });
  });

  it("keeps a newer edit of the same product when an older edit fails", async () => {
    const store = await setupStore();
    let calls = 0;
    // the first PUT fails, the second one succeeds
    server.use(
      http.put(api("/products/:id"), async ({ request }) => {
        calls += 1;
        return calls === 1 ? failWith500() : HttpResponse.json(await request.json());
      }),
    );

    await Promise.all([
      store.dispatch(
        productsApi.endpoints.updateProduct.initiate({
          id: 1,
          title: "iPhone 15",
          changes: { price: 20 },
        }),
      ),
      store.dispatch(
        productsApi.endpoints.updateProduct.initiate({
          id: 1,
          title: "iPhone 15",
          changes: { price: 30 },
        }),
      ),
    ]);

    expect(cachedList(store)?.products[0].price).toBe(30);
  });
});

describe("changes in lists loaded later", () => {
  // DummyJSON doesn't store changes, a newly loaded list must still have them
  const sortedByPrice = { ...DEFAULT_FILTERS, sort: "price_asc" as const };

  async function loadSortedList(store: ReturnType<typeof makeStore>) {
    await store.dispatch(productsApi.endpoints.getProducts.initiate(sortedByPrice));
    return productsApi.endpoints.getProducts.select(sortedByPrice)(store.getState()).data;
  }

  it("keeps a deleted product hidden", async () => {
    const store = await setupStore();
    await store.dispatch(
      productsApi.endpoints.deleteProduct.initiate({ id: 1, title: "iPhone 15" }),
    );

    const list = await loadSortedList(store);
    expect(list?.products.map((product) => product.id)).toEqual([3, 2]);
    expect(list?.total).toBe(2);
  });

  it("keeps the edited values", async () => {
    const store = await setupStore();
    await store.dispatch(
      productsApi.endpoints.updateProduct.initiate({
        id: 2,
        title: "MacBook Pro",
        changes: { price: 5 },
      }),
    );

    // sorted with the new price
    const list = await loadSortedList(store);
    expect(list?.products[0]).toMatchObject({ id: 2, price: 5 });
  });

  it("shows a created product, which is then edited and deleted without the API", async () => {
    const store = await setupStore();
    await store.dispatch(
      productsApi.endpoints.addProduct.initiate({
        title: "Pixel 9",
        brand: "Google",
        category: "smartphones",
        description: "A new phone with a great camera",
        price: 799,
        stock: 4,
        variations: [],
        weight: 1,
        dimensions: { width: 1, height: 1, depth: 1 },
        isFragile: false,
      }),
    );
    // the cached list is reloaded with the new product first
    await waitFor(() => expect(cachedList(store)?.products[0].title).toBe("Pixel 9"));
    const id = cachedList(store)?.products[0].id ?? 0;

    // any call to the server for this id would fail
    server.use(
      http.put(api(`/products/${id}`), failWith500),
      http.delete(api(`/products/${id}`), failWith500),
    );
    await store.dispatch(
      productsApi.endpoints.updateProduct.initiate({ id, title: "Pixel 9", changes: { stock: 9 } }),
    );
    expect(cachedList(store)?.products[0].stock).toBe(9);

    await store.dispatch(productsApi.endpoints.deleteProduct.initiate({ id, title: "Pixel 9" }));
    expect(cachedList(store)?.products.map((product) => product.id)).toEqual([1, 2, 3]);
    expect(selectToasts(store.getState()).at(-1)?.type).toBe("success");
  });

  it("keeps a delete that was still running when the list loaded", async () => {
    const store = await setupStore();
    const request = store.dispatch(
      productsApi.endpoints.deleteProduct.initiate({ id: 1, title: "iPhone 15" }),
    );
    const list = loadSortedList(store);
    await request;
    await list;

    await waitFor(() =>
      expect(
        productsApi.endpoints.getProducts
          .select(sortedByPrice)(store.getState())
          .data?.products.map((product) => product.id),
      ).toEqual([3, 2]),
    );
  });

  it("keeps an edit that was still running when the list loaded", async () => {
    const store = await setupStore();
    const request = store.dispatch(
      productsApi.endpoints.updateProduct.initiate({
        id: 3,
        title: "Galaxy S24",
        changes: { stock: 7 },
      }),
    );
    const list = loadSortedList(store);
    await request;
    await list;

    await waitFor(() =>
      expect(
        productsApi.endpoints.getProducts
          .select(sortedByPrice)(store.getState())
          .data?.products.find((product) => product.id === 3)?.stock,
      ).toBe(7),
    );
  });

  it("rolls back to the list values, not an older fetched detail", async () => {
    const store = await setupStore();
    // the detail comes from the server and still has the old stock
    await store.dispatch(productsApi.endpoints.getProductById.initiate(2));
    store.dispatch(
      productsApi.util.updateQueryData("getProducts", DEFAULT_FILTERS, (draft) => {
        draft.products[1].stock = 43;
      }),
    );
    server.use(http.put(api("/products/:id"), failWith500));

    await store.dispatch(
      productsApi.endpoints.updateProduct.initiate({
        id: 2,
        title: "MacBook Pro",
        changes: { stock: 50 },
      }),
    );
    expect(cachedList(store)?.products[1].stock).toBe(43);
  });
});

describe("outdated Retry toasts", () => {
  it("removes the Retry of a failed edit when the product is edited again", async () => {
    const store = await setupStore();
    server.use(http.put(api("/products/:id"), failWith500, { once: true }));
    const edit = (stock: number) =>
      store.dispatch(
        productsApi.endpoints.updateProduct.initiate({
          id: 1,
          title: "iPhone 15",
          changes: { stock },
        }),
      );

    await edit(11);
    expect(selectToasts(store.getState())[0].retry).toBeDefined();

    await edit(22);
    expect(selectToasts(store.getState()).some((toast) => toast.retry)).toBe(false);
    expect(cachedList(store)?.products[0].stock).toBe(22);
  });

  it("removes the Retry of a failed delete when the product is deleted again", async () => {
    const store = await setupStore();
    server.use(http.delete(api("/products/:id"), failWith500, { once: true }));
    const remove = () =>
      store.dispatch(productsApi.endpoints.deleteProduct.initiate({ id: 1, title: "iPhone 15" }));

    await remove();
    await remove();

    expect(selectToasts(store.getState()).map((toast) => toast.type)).toEqual(["success"]);
  });
});
