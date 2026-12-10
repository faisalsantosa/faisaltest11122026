"use client";

import { useEffect } from "react";
import { retryRequest } from "@/services/retry";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { selectToasts, toastDismissed, type Toast } from "@/store/slices/toastSlice";

const AUTO_DISMISS_MS = { success: 3000, info: 4000, error: 8000 };

const styles = {
  success: "border-emerald-200 bg-emerald-50 text-emerald-900",
  info: "border-zinc-200 bg-white text-zinc-900",
  error: "border-red-200 bg-red-50 text-red-900",
};

function ToastItem({ toast }: { toast: Toast }) {
  const dispatch = useAppDispatch();

  useEffect(() => {
    const timer = setTimeout(() => dispatch(toastDismissed(toast.id)), AUTO_DISMISS_MS[toast.type]);
    return () => clearTimeout(timer);
  }, [toast.id, toast.type, dispatch]);

  return (
    <li
      role={toast.type === "error" ? "alert" : "status"}
      className={`pointer-events-auto flex w-full items-start gap-3 rounded-lg border p-3 text-sm shadow-lg ${styles[toast.type]}`}
    >
      <p className="flex-1 py-0.5">{toast.message}</p>
      {toast.retry && (
        <button
          type="button"
          onClick={() => {
            if (toast.retry) dispatch(retryRequest(toast.retry));
            dispatch(toastDismissed(toast.id));
          }}
          className="rounded-md bg-red-600 px-2.5 py-1 text-xs font-medium text-white hover:bg-red-700"
        >
          Retry
        </button>
      )}
      <button
        type="button"
        aria-label="Dismiss notification"
        onClick={() => dispatch(toastDismissed(toast.id))}
        className="rounded p-1 opacity-60 hover:opacity-100"
      >
        <svg viewBox="0 0 20 20" fill="currentColor" className="size-4">
          <path d="M6.28 5.22a.75.75 0 0 0-1.06 1.06L8.94 10l-3.72 3.72a.75.75 0 1 0 1.06 1.06L10 11.06l3.72 3.72a.75.75 0 1 0 1.06-1.06L11.06 10l3.72-3.72a.75.75 0 0 0-1.06-1.06L10 8.94 6.28 5.22Z" />
        </svg>
      </button>
    </li>
  );
}

export function Toaster() {
  const toasts = useAppSelector(selectToasts);

  return (
    <ol
      aria-live="polite"
      className="pointer-events-none fixed inset-x-4 bottom-4 z-50 flex flex-col gap-2 sm:left-auto sm:w-96"
    >
      {toasts.map((toast) => (
        <ToastItem key={toast.id} toast={toast} />
      ))}
    </ol>
  );
}
