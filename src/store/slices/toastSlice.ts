import { createSlice, nanoid, type PayloadAction } from "@reduxjs/toolkit";
import { type RetryRequest } from "@/services/retry";

export type ToastType = "success" | "error" | "info";

export interface Toast {
  id: string;
  type: ToastType;
  message: string;
  retry?: RetryRequest;
}

export interface ToastState {
  toasts: Toast[];
}

export const initialToastState: ToastState = {
  toasts: [],
};

const MAX_TOASTS = 4;

export const toastSlice = createSlice({
  name: "toast",
  initialState: initialToastState,
  reducers: {
    toastAdded: {
      reducer(state, action: PayloadAction<Toast>) {
        state.toasts.push(action.payload);
        if (state.toasts.length > MAX_TOASTS) {
          // drop the oldest toast, but keep a Retry button as long as possible
          const index = state.toasts.findIndex((toast) => !toast.retry);
          state.toasts.splice(index >= 0 ? index : 0, 1);
        }
      },
      prepare(toast: Omit<Toast, "id">) {
        return { payload: { ...toast, id: nanoid() } };
      },
    },
    // A newer change of the product makes an older Retry outdated (it would undo
    // the newer change). Without endpoint, all Retry toasts of the product go.
    retryToastsRemoved(
      state,
      action: PayloadAction<{ id: number; endpoint?: RetryRequest["endpoint"] }>,
    ) {
      const { id, endpoint } = action.payload;
      state.toasts = state.toasts.filter(
        ({ retry }) => !retry || retry.args.id !== id || (endpoint && retry.endpoint !== endpoint),
      );
    },
    toastDismissed(state, action: PayloadAction<string>) {
      state.toasts = state.toasts.filter((toast) => toast.id !== action.payload);
    },
  },
  selectors: {
    selectToasts: (state) => state.toasts,
  },
});

export const { toastAdded, retryToastsRemoved, toastDismissed } = toastSlice.actions;
export const { selectToasts } = toastSlice.selectors;

export default toastSlice.reducer;
