import { combineSlices, configureStore, type Middleware } from "@reduxjs/toolkit";
import { setupListeners } from "@reduxjs/toolkit/query";
import { clearDraft, saveDraft } from "@/lib/draftStorage";
import { productsApi } from "@/services/productsApi";
import { localChangesSlice } from "./slices/localChangesSlice";
import { productsFilterSlice } from "./slices/productsFilterSlice";
import { toastSlice } from "./slices/toastSlice";
import { uiSlice } from "./slices/uiSlice";
import {
  draftCleared,
  draftDiscarded,
  draftSaved,
  wizardDraftSlice,
} from "./slices/wizardDraftSlice";

export const rootReducer = combineSlices(
  productsApi,
  productsFilterSlice,
  uiSlice,
  toastSlice,
  wizardDraftSlice,
  localChangesSlice,
);

export type RootState = ReturnType<typeof rootReducer>;

// keeps the wizard draft in localStorage in sync with the slice
const draftPersistence: Middleware = () => (next) => (action) => {
  const result = next(action);
  if (draftSaved.match(action)) {
    saveDraft(action.payload);
  } else if (draftCleared.match(action) || draftDiscarded.match(action)) {
    clearDraft();
  }
  return result;
};

export function makeStore(preloadedState?: Partial<RootState>) {
  const store = configureStore({
    reducer: rootReducer,
    preloadedState,
    middleware: (getDefaultMiddleware) =>
      getDefaultMiddleware().prepend(draftPersistence).concat(productsApi.middleware),
  });
  setupListeners(store.dispatch);
  return store;
}

export type AppStore = ReturnType<typeof makeStore>;
export type AppDispatch = AppStore["dispatch"];
