import { StrictMode } from "react";
import { createRoot, hydrateRoot } from "react-dom/client";
import App from "./App";
import "@fontsource/sancreek/latin-400.css";
import "@fontsource/bree-serif/latin-400.css";
import "@fontsource/yellowtail/latin-400.css";
import "@fontsource-variable/figtree/index.css";
import "./styles.css";

const root = document.getElementById("root")!;
const app = (
  <StrictMode>
    <App />
  </StrictMode>
);
if (root.firstElementChild) hydrateRoot(root, app);
else createRoot(root).render(app);
