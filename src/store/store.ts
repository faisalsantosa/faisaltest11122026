import { combineSlices, configureStore } from "@reduxjs/toolkit";
import { setupListeners } from "@reduxjs/toolkit/query";
import { productsApi } from "@/services/productsApi";
import { productsFilterSlice } from "./slices/productsFilterSlice";

export const rootReducer = combineSlices(productsApi, productsFilterSlice);

export type RootState = ReturnType<typeof rootReducer>;

/**
 * Creates a fresh store. A factory (instead of a module singleton) keeps
 * server requests isolated and lets tests start from a known state.
 */
export function makeStore(preloadedState?: Partial<RootState>) {
  const store = configureStore({
    reducer: rootReducer,
    preloadedState,
    middleware: (getDefaultMiddleware) => getDefaultMiddleware().concat(productsApi.middleware),
  });
  // Enables refetchOnFocus / refetchOnReconnect behaviours.
  setupListeners(store.dispatch);
  return store;
}

export type AppStore = ReturnType<typeof makeStore>;
export type AppDispatch = AppStore["dispatch"];
