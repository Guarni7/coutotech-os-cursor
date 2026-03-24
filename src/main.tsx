import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./index.css";

// Suppress non-fatal DOM errors from Radix UI portal cleanup
// These occur when portals (dropdown, dialog) clean up nodes 
// that React has already removed from the DOM during re-render
window.addEventListener("error", (event) => {
  const msg = event.message || "";
  if (
    msg.includes("removeChild") ||
    msg.includes("insertBefore") ||
    msg.includes("The node to be removed is not a child")
  ) {
    event.preventDefault();
    event.stopPropagation();
    console.warn("[DOM] Erro de portal não-fatal suprimido:", msg);
  }
});

createRoot(document.getElementById("root")!).render(<App />);
