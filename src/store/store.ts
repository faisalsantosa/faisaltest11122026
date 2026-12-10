import { combineSlices, configureStore } from "@reduxjs/toolkit";
import { setupListeners } from "@reduxjs/toolkit/query";
import { productsApi } from "@/services/productsApi";
import { productsFilterSlice } from "./slices/productsFilterSlice";
import { toastSlice } from "./slices/toastSlice";
import { uiSlice } from "./slices/uiSlice";

export const rootReducer = combineSlices(productsApi, productsFilterSlice, uiSlice, toastSlice);

export type RootState = ReturnType<typeof rootReducer>;

export function makeStore(preloadedState?: Partial<RootState>) {
  const store = configureStore({
    reducer: rootReducer,
    preloadedState,
    middleware: (getDefaultMiddleware) => getDefaultMiddleware().concat(productsApi.middleware),
  });
  setupListeners(store.dispatch);
  return store;
}

export type AppStore = ReturnType<typeof makeStore>;
export type AppDispatch = AppStore["dispatch"];
