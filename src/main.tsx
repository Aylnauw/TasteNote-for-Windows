import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";

// Suppress WebView/browser defaults everywhere, including empty canvas and text fields.
// Do not stop propagation: the board's own context menus still receive the event.
document.addEventListener("contextmenu", (event) => event.preventDefault(), { capture: true });

ReactDOM.createRoot(document.getElementById("root") as HTMLElement).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
