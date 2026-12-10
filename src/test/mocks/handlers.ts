import { http, type HttpHandler, HttpResponse } from "msw";
import { API_BASE_URL } from "@/lib/config";
import { mockCategories, mockProducts, mockSummaries } from "./data";

export const api = (path: string) => `${API_BASE_URL}${path}`;

// Happy path DummyJSON. Tests override single routes with server.use().
export const handlers: HttpHandler[] = [
  http.get(api("/products"), () =>
    HttpResponse.json({ products: mockSummaries, total: mockSummaries.length, skip: 0, limit: 10 }),
  ),
  http.get(api("/products/categories"), () => HttpResponse.json(mockCategories)),
  http.get(api("/products/:id"), ({ params }) => {
    const product = mockProducts.find((item) => item.id === Number(params.id));
    return product
      ? HttpResponse.json(product)
      : HttpResponse.json({ message: "Not found" }, { status: 404 });
  }),
  http.post(api("/products/add"), async ({ request }) => {
    const body = (await request.json()) as Record<string, unknown>;
    return HttpResponse.json({ id: 195, ...body }, { status: 201 });
  }),
  http.put(api("/products/:id"), async ({ params, request }) => {
    const body = (await request.json()) as Record<string, unknown>;
    return HttpResponse.json({ id: Number(params.id), ...body });
  }),
  http.delete(api("/products/:id"), ({ params }) =>
    HttpResponse.json({ id: Number(params.id), isDeleted: true }),
  ),
];
