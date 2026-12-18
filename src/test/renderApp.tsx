import { render } from "@testing-library/react";
import type { RenderResult } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";

import { Providers } from "../app/Providers";
import { routes } from "../app/router";

/** Rend l'app complète sur une route donnée */
export const renderApp = (
  path = "/"
): RenderResult & { router: ReturnType<typeof createMemoryRouter> } => {
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  const result = render(
    <Providers>
      <RouterProvider router={router} />
    </Providers>
  );
  return { ...result, router };
};
