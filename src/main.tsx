import "./styles/global.css";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { RouterProvider } from "react-router";

import { Providers } from "./app/Providers";
import { createAppRouter } from "./app/router";

const container = document.querySelector("#root");
if (!container) {
  throw new Error("Élément #root introuvable");
}

createRoot(container).render(
  <StrictMode>
    <Providers>
      <RouterProvider router={createAppRouter()} />
    </Providers>
  </StrictMode>
);
