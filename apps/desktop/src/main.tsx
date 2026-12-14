import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import { ErrorBoundary } from "./components/ErrorBoundary";
import { LicenseGate } from "./components/LicenseGate";
// Bundled, not fetched: the app works offline. Chakra Petch for headings and
// timecode; Inter only at extra-bold, for the wordmark.
import "@fontsource/chakra-petch/latin-500.css";
import "@fontsource/chakra-petch/latin-600.css";
import "@fontsource/chakra-petch/latin-700.css";
import "@fontsource/inter/latin-800.css";
import "./styles.css";
import { readTheme } from "./theme";

// Before the first paint, so a light-theme user never sees a dark flash.
document.documentElement.dataset.theme = readTheme();

// Outside the boundary, because a boundary only catches what its children
// throw while rendering: the gate is a child so its own crashes are caught,
// and anything the boundary itself needs is imported above, before render.
ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <ErrorBoundary>
      <LicenseGate>
        <App />
      </LicenseGate>
    </ErrorBoundary>
  </React.StrictMode>
);
