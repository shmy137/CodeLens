import { VisualizerProvider } from "../context/VisualizerContext";
import VisualizerLayout from "../components/VisualizerLayout";


export default function VisualizerPage() {
  return (
    <VisualizerProvider>
      <VisualizerLayout />
    </VisualizerProvider>
  );
}
