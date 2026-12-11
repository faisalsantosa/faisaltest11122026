import { combineSlices, configureStore, type Middleware } from "@reduxjs/toolkit";
import { setupListeners } from "@reduxjs/toolkit/query";
import { clearDraft, saveDraft } from "@/lib/draftStorage";
import { loadLocalChanges, saveLocalChanges } from "@/lib/localChangesStorage";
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

// keeps the local changes in localStorage, so a refresh doesn't lose them
const localChangesPersistence: Middleware<object, RootState> = (api) => (next) => (action) => {
  const result = next(action);
  if (isLocalChangesAction(action)) {
    saveLocalChanges(api.getState().localChanges);
  }
  return result;
};

function isLocalChangesAction(action: unknown) {
  return (
    typeof action === "object" &&
    action !== null &&
    "type" in action &&
    String(action.type).startsWith(`${localChangesSlice.name}/`)
  );
}

export function makeStore(preloadedState?: Partial<RootState>) {
  const store = configureStore({
    reducer: rootReducer,
    preloadedState,
    middleware: (getDefaultMiddleware) =>
      getDefaultMiddleware()
        .prepend(draftPersistence, localChangesPersistence)
        .concat(productsApi.middleware),
  });
  setupListeners(store.dispatch);
  return store;
}

// The app store: starts with the local changes saved before the refresh
export function createStoreWithSavedChanges() {
  const localChanges = loadLocalChanges();
  return makeStore(localChanges ? { localChanges } : undefined);
}

export type AppStore = ReturnType<typeof makeStore>;
export type AppDispatch = AppStore["dispatch"];
