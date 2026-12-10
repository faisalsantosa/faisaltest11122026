import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";
import { API_BASE_URL } from "@/lib/config";
import { buildProductsRequest, filterAndPaginate, type ProductFilters } from "@/lib/productQuery";
import { type Category, type Product, type ProductsResponse } from "@/types/product";

export const productsApi = createApi({
  reducerPath: "productsApi",
  baseQuery: fetchBaseQuery({ baseUrl: API_BASE_URL }),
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
  }),
});

export const { useGetProductsQuery, useGetCategoriesQuery, useGetProductByIdQuery } = productsApi;
