import { createBrowserRouter } from "react-router-dom";
import VisualizerPage from "./pages/VisualizerPage";

export const router = createBrowserRouter([
  {
    path: "/",
    element: <VisualizerPage />,
  },
]);
