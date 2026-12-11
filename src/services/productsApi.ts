import { createApi } from "@reduxjs/toolkit/query/react";
import { toastAdded } from "@/store/slices/toastSlice";
import {
  buildProductsRequest,
  filterAndPaginate,
  isSameList,
  type ProductFilters,
} from "@/lib/productQuery";
import {
  type Category,
  type DeleteProductArgs,
  type NewProductPayload,
  type Product,
  type ProductsResponse,
  type UpdateProductArgs,
} from "@/types/product";
import { baseQueryWithSimulatedFailure } from "./baseQuery";

export const productsApi = createApi({
  reducerPath: "productsApi",
  baseQuery: baseQueryWithSimulatedFailure,
  tagTypes: ["Product", "ProductList"],
  keepUnusedDataFor: 120,
  endpoints: (builder) => ({
    getProducts: builder.query<ProductsResponse, ProductFilters>({
      async queryFn(filters, _api, _extraOptions, baseQuery) {
        const request = buildProductsRequest(filters);
        const result = await baseQuery({ url: request.url, params: request.params });
        if (result.error) return { error: result.error };

        const data = result.data as ProductsResponse;
        if (request.filterCategoryLocally) {
          return { data: filterAndPaginate(data.products, filters.category, filters.page) };
        }
        return { data };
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
    }),

    deleteProduct: builder.mutation<Product, DeleteProductArgs>({
      query: ({ id }) => ({ url: `/products/${id}`, method: "DELETE" }),
      async onQueryStarted({ id, title }, { dispatch, getState, queryFulfilled }) {
        // Remove the product from every cached list right away. Other cached pages
        // of the same list don't contain it, but their total goes down too.
        const state = getState();
        const cachedFilters = productsApi.util.selectCachedArgsForQuery(state, "getProducts");
        const listsWithProduct = cachedFilters.filter((filters) =>
          productsApi.endpoints.getProducts
            .select(filters)(state)
            .data?.products.some((product) => product.id === id),
        );
        const patches = cachedFilters
          .filter((filters) => listsWithProduct.some((list) => isSameList(list, filters)))
          .map((filters) =>
            dispatch(
              productsApi.util.updateQueryData("getProducts", filters, (draft) => {
                draft.products = draft.products.filter((product) => product.id !== id);
                draft.total = Math.max(0, draft.total - 1);
              }),
            ),
          );

        try {
          await queryFulfilled;
          dispatch(toastAdded({ type: "success", message: `"${title}" was deleted.` }));
        } catch {
          // Request failed: put the product back
          patches.forEach((patch) => patch.undo());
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

    updateProduct: builder.mutation<Product, UpdateProductArgs>({
      query: ({ id, changes }) => ({ url: `/products/${id}`, method: "PUT", body: changes }),
      async onQueryStarted({ id, title, changes }, { dispatch, getState, queryFulfilled }) {
        const patches = productsApi.util
          .selectInvalidatedBy(getState(), [{ type: "Product", id }])
          .map((entry) => {
            if (entry.endpointName === "getProducts") {
              return dispatch(
                productsApi.util.updateQueryData(
                  "getProducts",
                  entry.originalArgs as ProductFilters,
                  (draft) => {
                    const product = draft.products.find((item) => item.id === id);
                    if (product) Object.assign(product, changes);
                  },
                ),
              );
            }
            return dispatch(
              productsApi.util.updateQueryData("getProductById", id, (draft) => {
                Object.assign(draft, changes);
              }),
            );
          });

        try {
          await queryFulfilled;
          dispatch(
            toastAdded({ type: "success", message: `"${changes.title ?? title}" was updated.` }),
          );
        } catch {
          patches.forEach((patch) => patch.undo());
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
