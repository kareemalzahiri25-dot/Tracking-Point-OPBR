import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { AppView } from "./views/AppView";
import "./styles/theme.css";

const rootEl = document.getElementById("root");
if (!rootEl) {
  throw new Error("Root element #root not found");
}

createRoot(rootEl).render(
  <StrictMode>
    <AppView />
  </StrictMode>,
);
