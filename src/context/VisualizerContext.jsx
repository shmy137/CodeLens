import { VisualizerContext } from "../hooks/useVisualizerContext";
import { useVisualizer } from "../hooks/useVisualizer";

export function VisualizerProvider({ children }) {
  const value = useVisualizer();
  return <VisualizerContext.Provider value={value}>{children}</VisualizerContext.Provider>;
}
