import React from "react";
import { createRoot } from "react-dom/client";
import { App } from "./components/App";

console.log("webview/index.tsx: Script loaded.");
const container = document.getElementById("app");
if (container) {
  console.log("webview/index.tsx: App container found.");
  const root = createRoot(container);
  root.render(<App />);
} else {
  console.error("webview/index.tsx: App container not found!");
}
