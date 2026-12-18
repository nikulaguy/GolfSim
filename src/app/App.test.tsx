import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import { axeViolations } from "../test/axe";
import { renderApp } from "../test/renderApp";

describe("Gabarit de l'app", () => {
  it.each([
    ["/", "Jouer"],
    ["/swing", "Swing"],
    ["/historique", "Historique"],
    ["/reglages", "Réglages"],
    ["/inconnue", "Page introuvable"],
  ])(
    "la page %s a un h1 unique, un titre de document et aucune erreur axe",
    async (path, title) => {
      const { container } = renderApp(path);
      const heading = await screen.findByRole("heading", { level: 1 });
      expect(heading).toHaveTextContent(title);
      expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
      await waitFor(() => expect(document.title).toBe(`${title} · SimGolf`));
      await expect(axeViolations(container)).resolves.toStrictEqual([]);
    }
  );

  it("expose les landmarks, le lien d'évitement et la page courante", async () => {
    renderApp("/swing");
    await expect(screen.findByRole("main")).resolves.toHaveAttribute(
      "id",
      "contenu"
    );
    expect(
      screen.getByRole("link", { name: "Aller au contenu" })
    ).toHaveAttribute("href", "#contenu");
    const nav = screen.getByRole("navigation", {
      name: "Navigation principale",
    });
    expect(nav).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Swing" })).toHaveAttribute(
      "aria-current",
      "page"
    );
    expect(screen.getByRole("link", { name: "Jouer" })).not.toHaveAttribute(
      "aria-current"
    );
  });

  it("place le focus sur le titre après une navigation", async () => {
    const user = userEvent.setup();
    renderApp("/");
    await screen.findByRole("heading", { level: 1, name: "Jouer" });
    await user.click(screen.getByRole("link", { name: "Réglages" }));
    const heading = await screen.findByRole("heading", {
      level: 1,
      name: "Réglages",
    });
    await waitFor(() => expect(heading).toHaveFocus());
  });

  it("affiche un bandeau hors ligne", async () => {
    Object.defineProperty(navigator, "onLine", {
      configurable: true,
      value: false,
    });
    renderApp("/");
    await expect(screen.findByText(/Hors ligne/u)).resolves.toBeInTheDocument();
    Object.defineProperty(navigator, "onLine", {
      configurable: true,
      value: true,
    });
  });
});
