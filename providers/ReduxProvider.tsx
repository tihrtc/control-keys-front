"use client";

import React from "react";
import { Provider } from "react-redux";
import { store } from "@/store";
import { SsoProvider } from "@/providers/SsoProvider";

export function ReduxProvider({ children }: { children: React.ReactNode }) {
  return (
    <Provider store={store}>
      {children}
    </Provider>
  );
}