import { type DeleteProductArgs } from "@/types/product";
import { productsApi } from "./productsApi";

// Saved in a toast so the failed request can be sent again from the Retry button
export type RetryRequest = { endpoint: "deleteProduct"; args: DeleteProductArgs };

export function retryRequest(retry: RetryRequest) {
  return productsApi.endpoints.deleteProduct.initiate(retry.args);
}
