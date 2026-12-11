import { createApi } from "@reduxjs/toolkit/query/react";
import { applyLocalChanges, isLocalProductId } from "@/lib/localChanges";
import {
  type LocalChangesState,
  productCreated,
  productDeleted,
  productUpdated,
} from "@/store/slices/localChangesSlice";
import { retryToastsRemoved, toastAdded } from "@/store/slices/toastSlice";
import {
  buildProductsRequest,
  filterAndPaginate,
  getTotalPages,
  isSameList,
  type ProductFilters,
} from "@/lib/productQuery";
import {
  type Category,
  type DeleteProductArgs,
  type NewProductPayload,
  type Product,
  type ProductList,
  type ProductsResponse,
  type ProductUpdate,
  type UpdateProductArgs,
} from "@/types/product";
import { baseQueryWithSimulatedFailure } from "./baseQuery";

// Current values of the fields in `changes`
function pickFields(product: Partial<Product>, changes: ProductUpdate): ProductUpdate {
  return Object.fromEntries(
    Object.keys(changes).map((key) => [key, product[key as keyof ProductUpdate]]),
  ) as ProductUpdate;
}

// Put back the old values, but only where our change is still there.
// A newer edit of the same product may have changed the field since.
function restoreFields(product: Partial<Product>, changes: ProductUpdate, previous: ProductUpdate) {
  (Object.keys(changes) as (keyof ProductUpdate)[]).forEach((key) => {
    if (product[key] === changes[key]) Object.assign(product, { [key]: previous[key] });
  });
}

export const productsApi = createApi({
  reducerPath: "productsApi",
  baseQuery: baseQueryWithSimulatedFailure,
  tagTypes: ["Product", "ProductList"],
  keepUnusedDataFor: 120,
  endpoints: (builder) => ({
    getProducts: builder.query<ProductList, ProductFilters>({
      async queryFn(filters, api, _extraOptions, baseQuery) {
        const request = buildProductsRequest(filters);
        const result = await baseQuery({ url: request.url, params: request.params });
        if (result.error) return { error: result.error };

        let data = result.data as ProductsResponse;
        if (request.filterCategoryLocally) {
          data = filterAndPaginate(data.products, filters.category, filters.page);
        }
        const list = { ...data, pageCount: getTotalPages(data.total) };
        const { localChanges } = api.getState() as { localChanges: LocalChangesState };
        return { data: applyLocalChanges(list, filters, localChanges) };
      },
      providesTags: (result) => [
        { type: "ProductList", id: "LIST" },
        ...(result?.products.map((product) => ({ type: "Product" as const, id: product.id })) ??
          []),
      ],
    }),

    getCategories: builder.query<Category[], void>({
      query: () => "/products/categories",
      keepUnusedDataFor: 60 * 60,
    }),

    getProductById: builder.query<Product, number>({
      query: (id) => `/products/${id}`,
      providesTags: (_result, _error, id) => [{ type: "Product", id }],
    }),

    addProduct: builder.mutation<Product, NewProductPayload>({
      query: (body) => ({ url: "/products/add", method: "POST", body }),
      async onQueryStarted(body, { dispatch, queryFulfilled }) {
        try {
          await queryFulfilled;
        } catch {
          return; // the wizard shows the error
        }
        dispatch(
          productCreated({
            title: body.title,
            brand: body.brand,
            category: body.category,
            description: body.description,
            price: body.price,
            discountPercentage: body.discountPercentage ?? 0,
            stock: body.stock,
            rating: 0,
            availabilityStatus: body.stock > 0 ? "In Stock" : "Out of Stock",
            thumbnail: "",
          }),
        );
        // reload the cached lists so the new product shows up
        dispatch(productsApi.util.invalidateTags([{ type: "ProductList", id: "LIST" }]));
      },
    }),

    deleteProduct: builder.mutation<{ id: number }, DeleteProductArgs>({
      async queryFn({ id }, _api, _extraOptions, baseQuery) {
        // products created in the wizard only exist here, not on the server
        if (isLocalProductId(id)) return { data: { id } };
        const result = await baseQuery({ url: `/products/${id}`, method: "DELETE" });
        return result.error ? { error: result.error } : { data: { id } };
      },
      async onQueryStarted({ id, title }, { dispatch, getState, queryFulfilled }) {
        dispatch(retryToastsRemoved({ id }));
        const state = getState();
        const cachedFilters = productsApi.util.selectCachedArgsForQuery(state, "getProducts");
        const listsWithProduct = cachedFilters.filter((filters) =>
          productsApi.endpoints.getProducts
            .select(filters)(state)
            .data?.products.some((product) => product.id === id),
        );

        // Remove the product from every cached list right away. Other cached pages
        // of the same list don't contain it, but their total goes down too.
        // Remember where it was, so it can be put back if the request fails.
        const removed = cachedFilters
          .filter((filters) => listsWithProduct.some((list) => isSameList(list, filters)))
          .map((filters) => {
            const products =
              productsApi.endpoints.getProducts.select(filters)(state).data?.products;
            const index = products?.findIndex((product) => product.id === id) ?? -1;
            dispatch(
              productsApi.util.updateQueryData("getProducts", filters, (draft) => {
                draft.products = draft.products.filter((product) => product.id !== id);
                draft.total = Math.max(0, draft.total - 1);
              }),
            );
            // the next product is used to find the position again later
            return {
              filters,
              index,
              product: products?.[index],
              nextId: products?.[index + 1]?.id,
            };
          });

        try {
          await queryFulfilled;
          const product = removed.find((list) => list.product)?.product;
          dispatch(
            productDeleted({ id, title, category: product?.category ?? "", brand: product?.brand }),
          );
          dispatch(toastAdded({ type: "success", message: `"${title}" was deleted.` }));
        } catch {
          // Put the product back by id. patch.undo() is not used because it restores
          // the whole list and would also undo other deletes made in the meantime.
          removed.forEach(({ filters, index, product, nextId }) =>
            dispatch(
              productsApi.util.updateQueryData("getProducts", filters, (draft) => {
                if (product && !draft.products.some((item) => item.id === id)) {
                  const nextIndex = draft.products.findIndex((item) => item.id === nextId);
                  const position =
                    nextIndex >= 0 ? nextIndex : Math.min(index, draft.products.length);
                  draft.products.splice(position, 0, product);
                }
                draft.total += 1;
              }),
            ),
          );
          dispatch(
            toastAdded({
              type: "error",
              message: `Could not delete "${title}". The change was rolled back.`,
              retry: { endpoint: "deleteProduct", args: { id, title } },
            }),
          );
        }
      },
      // DummyJSON doesn't really delete, so no refetch here (it would bring the item back)
    }),

    updateProduct: builder.mutation<{ id: number }, UpdateProductArgs>({
      async queryFn({ id, changes }, _api, _extraOptions, baseQuery) {
        if (isLocalProductId(id)) return { data: { id } };
        const result = await baseQuery({ url: `/products/${id}`, method: "PUT", body: changes });
        return result.error ? { error: result.error } : { data: { id } };
      },
      async onQueryStarted({ id, title, changes }, { dispatch, getState, queryFulfilled }) {
        dispatch(retryToastsRemoved({ id, endpoint: "updateProduct" }));
        const state = getState();
        const lists = productsApi.util
          .selectCachedArgsForQuery(state, "getProducts")
          .map((filters) => ({
            filters,
            product: productsApi.endpoints.getProducts
              .select(filters)(state)
              .data?.products.find((item) => item.id === id),
          }))
          .filter((list) => list.product);
        const detail = productsApi.endpoints.getProductById.select(id)(state).data;
        // the list has the latest values, a refetched detail may be older
        const current = lists[0]?.product ?? detail;
        // Old values of the changed fields, put back by id if the request fails
        const previous = current ? pickFields(current, changes) : null;

        function updateCache(update: (product: Partial<Product>) => void) {
          lists.forEach(({ filters }) =>
            dispatch(
              productsApi.util.updateQueryData("getProducts", filters, (draft) => {
                const product = draft.products.find((item) => item.id === id);
                if (product) update(product);
              }),
            ),
          );
          if (detail) {
            dispatch(productsApi.util.updateQueryData("getProductById", id, update));
          }
        }

        updateCache((product) => Object.assign(product, changes));
        try {
          await queryFulfilled;
          dispatch(productUpdated({ id, changes }));
          dispatch(
            toastAdded({ type: "success", message: `"${changes.title ?? title}" was updated.` }),
          );
        } catch {
          if (previous) updateCache((product) => restoreFields(product, changes, previous));
          dispatch(
            toastAdded({
              type: "error",
              message: `Could not update "${title}". The change was rolled back.`,
              retry: { endpoint: "updateProduct", args: { id, title, changes } },
            }),
          );
        }
      },
    }),
  }),
});

export const {
  useGetProductsQuery,
  useGetCategoriesQuery,
  useGetProductByIdQuery,
  useAddProductMutation,
  useDeleteProductMutation,
  useUpdateProductMutation,
} = productsApi;
