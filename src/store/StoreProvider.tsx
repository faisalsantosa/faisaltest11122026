"use client";

import { type ReactNode, useState } from "react";
import { Provider } from "react-redux";
import { createStoreWithSavedChanges } from "./store";

export function StoreProvider({ children }: { children: ReactNode }) {
  const [store] = useState(createStoreWithSavedChanges);
  return <Provider store={store}>{children}</Provider>;
}
