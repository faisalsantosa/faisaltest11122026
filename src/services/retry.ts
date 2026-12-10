import { type DeleteProductArgs, type UpdateProductArgs } from "@/types/product";
import { productsApi } from "./productsApi";

// Saved in a toast so the failed request can be sent again from the Retry button
export type RetryRequest =
  | { endpoint: "deleteProduct"; args: DeleteProductArgs }
  | { endpoint: "updateProduct"; args: UpdateProductArgs };

export function retryRequest(retry: RetryRequest) {
  if (retry.endpoint === "deleteProduct") {
    return productsApi.endpoints.deleteProduct.initiate(retry.args);
  }
  return productsApi.endpoints.updateProduct.initiate(retry.args);
}
