import { makeStore } from "@/store/store";
import { productsApi } from "./productsApi";

// force the 20% failure to always happen
vi.mock("@/lib/simulateFailure", () => ({ shouldSimulateFailure: () => true }));

afterEach(() => {
  vi.useRealTimers();
});

it("returns a simulated network error after a short delay", async () => {
  vi.useFakeTimers();
  const store = makeStore();

  const request = store.dispatch(
    productsApi.endpoints.deleteProduct.initiate({ id: 1, title: "iPhone 15" }),
  );
  await vi.advanceTimersByTimeAsync(600);
  const result = await request;

  expect(result.error).toEqual({ status: "FETCH_ERROR", error: "Simulated network failure" });
});
