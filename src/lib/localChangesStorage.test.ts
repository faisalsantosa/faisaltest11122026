import { productDeleted } from "@/store/slices/localChangesSlice";
import { createStoreWithSavedChanges, makeStore } from "@/store/store";
import {
  LOCAL_CHANGES_STORAGE_KEY,
  loadLocalChanges,
  saveLocalChanges,
} from "./localChangesStorage";

describe("local changes storage", () => {
  it("keeps the changes after a refresh", () => {
    const store = makeStore();
    store.dispatch(productDeleted(5));

    // a new store, like after a refresh
    const reloaded = createStoreWithSavedChanges();
    expect(reloaded.getState().localChanges.deleted).toEqual([5]);
  });

  it("ignores missing or broken data", () => {
    expect(loadLocalChanges()).toBeUndefined();
    window.localStorage.setItem(LOCAL_CHANGES_STORAGE_KEY, "{broken");
    expect(loadLocalChanges()).toBeUndefined();
    window.localStorage.setItem(LOCAL_CHANGES_STORAGE_KEY, JSON.stringify({ created: 1 }));
    expect(loadLocalChanges()).toBeUndefined();
  });

  it("reads back what was saved", () => {
    const changes = { created: [], deleted: [1], updates: { 2: { price: 3 } }, nextId: 1_000_001 };
    saveLocalChanges(changes);
    expect(loadLocalChanges()).toEqual(changes);
  });
});
