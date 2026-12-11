import reducer, {
  initialToastState,
  retryToastsRemoved,
  toastAdded,
  toastDismissed,
} from "./toastSlice";
import uiReducer, { initialUiState, selectViewMode, viewModeChanged, uiSlice } from "./uiSlice";

describe("toastSlice", () => {
  it("adds toasts with a unique id", () => {
    let state = reducer(initialToastState, toastAdded({ type: "success", message: "Saved" }));
    state = reducer(state, toastAdded({ type: "error", message: "Failed" }));

    expect(state.toasts.map((toast) => toast.message)).toEqual(["Saved", "Failed"]);
    expect(state.toasts[0].id).not.toBe(state.toasts[1].id);
  });

  it("keeps the retry request on error toasts", () => {
    const retry = { endpoint: "deleteProduct" as const, args: { id: 1, title: "Phone" } };
    const state = reducer(initialToastState, toastAdded({ type: "error", message: "x", retry }));
    expect(state.toasts[0].retry).toEqual(retry);
  });

  it("keeps at most 4 toasts, dropping the oldest", () => {
    let state = initialToastState;
    for (let i = 1; i <= 6; i++) {
      state = reducer(state, toastAdded({ type: "info", message: `Toast ${i}` }));
    }
    expect(state.toasts.map((toast) => toast.message)).toEqual([
      "Toast 3",
      "Toast 4",
      "Toast 5",
      "Toast 6",
    ]);
  });

  it("removes Retry toasts that a newer change of the product makes outdated", () => {
    const deleteRetry = { endpoint: "deleteProduct" as const, args: { id: 1, title: "Phone" } };
    const updateRetry = {
      endpoint: "updateProduct" as const,
      args: { id: 1, title: "Phone", changes: { stock: 1 } },
    };
    let state = reducer(
      initialToastState,
      toastAdded({ type: "error", message: "a", retry: deleteRetry }),
    );
    state = reducer(state, toastAdded({ type: "error", message: "b", retry: updateRetry }));
    state = reducer(state, toastAdded({ type: "success", message: "c" }));

    const afterEdit = reducer(state, retryToastsRemoved({ id: 1, endpoint: "updateProduct" }));
    expect(afterEdit.toasts.map((toast) => toast.message)).toEqual(["a", "c"]);

    const afterDelete = reducer(state, retryToastsRemoved({ id: 1 }));
    expect(afterDelete.toasts.map((toast) => toast.message)).toEqual(["c"]);
  });

  it("drops older plain toasts before a toast with Retry", () => {
    const retry = { endpoint: "deleteProduct" as const, args: { id: 1, title: "Phone" } };
    let state = reducer(initialToastState, toastAdded({ type: "error", message: "Failed", retry }));
    for (let i = 1; i <= 4; i++) {
      state = reducer(state, toastAdded({ type: "success", message: `Done ${i}` }));
    }
    expect(state.toasts.map((toast) => toast.message)).toEqual([
      "Failed",
      "Done 2",
      "Done 3",
      "Done 4",
    ]);
  });

  it("dismisses a toast by id", () => {
    const state = reducer(initialToastState, toastAdded({ type: "info", message: "Hi" }));
    expect(reducer(state, toastDismissed(state.toasts[0].id)).toasts).toEqual([]);
  });
});

describe("uiSlice", () => {
  it("switches the view mode", () => {
    const state = uiReducer(initialUiState, viewModeChanged("grid"));
    expect(selectViewMode({ [uiSlice.reducerPath]: state })).toBe("grid");
  });
});
