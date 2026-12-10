import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import "@fontsource-variable/inter";
import "./styles/tokens.css";
import "./styles/layout.css";
import { initTheme } from "./lib/theme";
import { steadySelectScroll } from "./lib/selectScroll";
import { loadBackend } from "./lib/api";

// Light or dark: the saved choice, or the system setting until one is picked
initTheme();
// Before any Select mounts: lets a dropdown's list scroll without snapping back
steadySelectScroll();

// Ask the Studio API (demo/api) which blocks are ready before the first render, so their cards and settings come from
// their manifests. It never waits more than 1.5 s: without the API the Studio opens on its sample data
await loadBackend();

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
