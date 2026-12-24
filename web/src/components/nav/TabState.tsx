"use client";

import { createContext, useState } from "react";

export const TabState = createContext({
  logPath: "/",
  setLogPath: (() => {}) as (path: string) => void,
  historyPath: "/history",
  setHistoryPath: (() => {}) as (path: string) => void,
});
export function TabProvider({ children }: { children: React.ReactNode }) {
  const [logPath, setLogPath] = useState("/");
  const [historyPath, setHistoryPath] = useState("/history");
  return (
    <TabState.Provider value={{ logPath, setLogPath, historyPath, setHistoryPath }}>
      {children}
    </TabState.Provider>
  );
}
