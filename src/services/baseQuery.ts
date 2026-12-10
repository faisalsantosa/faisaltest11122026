import {
  type BaseQueryFn,
  type FetchArgs,
  fetchBaseQuery,
  type FetchBaseQueryError,
} from "@reduxjs/toolkit/query/react";
import { API_BASE_URL } from "@/lib/config";
import { shouldSimulateFailure } from "@/lib/simulateFailure";

const rawBaseQuery = fetchBaseQuery({ baseUrl: API_BASE_URL });

const SIMULATED_FAILURE_DELAY_MS = 600;

export const baseQueryWithSimulatedFailure: BaseQueryFn<
  string | FetchArgs,
  unknown,
  FetchBaseQueryError
> = async (args, api, extraOptions) => {
  const method = typeof args === "string" ? "GET" : (args.method ?? "GET");

  if (shouldSimulateFailure(method)) {
    // small delay so the optimistic update is visible before the rollback
    await new Promise((resolve) => setTimeout(resolve, SIMULATED_FAILURE_DELAY_MS));
    return { error: { status: "FETCH_ERROR", error: "Simulated network failure" } };
  }

  return rawBaseQuery(args, api, extraOptions);
};
