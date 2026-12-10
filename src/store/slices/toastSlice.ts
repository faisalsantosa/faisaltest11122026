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
        if (state.toasts.length > MAX_TOASTS) state.toasts.shift();
      },
      prepare(toast: Omit<Toast, "id">) {
        return { payload: { ...toast, id: nanoid() } };
      },
    },
    toastDismissed(state, action: PayloadAction<string>) {
      state.toasts = state.toasts.filter((toast) => toast.id !== action.payload);
    },
  },
  selectors: {
    selectToasts: (state) => state.toasts,
  },
});

export const { toastAdded, toastDismissed } = toastSlice.actions;
export const { selectToasts } = toastSlice.selectors;

export default toastSlice.reducer;
