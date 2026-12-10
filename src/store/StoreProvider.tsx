"use client";

import { type ReactNode, useState } from "react";
import { Provider } from "react-redux";
import { makeStore } from "./store";

/** Creates one store per browser session and exposes it to client components. */
export function StoreProvider({ children }: { children: ReactNode }) {
  const [store] = useState(makeStore);
  return <Provider store={store}>{children}</Provider>;
}
