"use client";

import { createContext, useState } from "react";

export const TabState = createContext({
  historyPath: "/history",
  setHistoryPath: (() => {}) as (path: string) => void,
});
export function TabProvider({ children }: { children: React.ReactNode }) {
  const [historyPath, setHistoryPath] = useState("/history");
  return <TabState.Provider value={{ historyPath, setHistoryPath }}>{children}</TabState.Provider>;
}
