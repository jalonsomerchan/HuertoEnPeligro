import { createRoot } from "react-dom/client";
import "@fontsource/lilita-one/latin-400.css";
import "@fontsource/nunito/latin-800.css";
import "./index.css";
import App from "./App";
import { restore } from "./store";
restore();
createRoot(document.getElementById("root")!).render(<App />);
