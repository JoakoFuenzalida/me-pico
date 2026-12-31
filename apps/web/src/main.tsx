import "@fontsource-variable/atkinson-hyperlegible-next/wght.css";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { cloud } from "./account/cloud";
import { App } from "./App";
import { db } from "./db";
import "./styles.css";
import { startSync } from "./sync/startSync";

const root = document.getElementById("root");
if (!root) throw new Error("Missing #root");

createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

if (cloud) startSync(db, cloud);
