import { createContext, useContext } from "react";

export const VisualizerContext = createContext(null);

export function useVisualizerContext() {
  const ctx = useContext(VisualizerContext);
  if (!ctx) throw new Error("useVisualizerContext must be used within VisualizerProvider");
  return ctx;
}
