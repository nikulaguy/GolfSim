import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import { db } from "../../db";
import { renderApp } from "../../test/renderApp";

describe("Réglages", () => {
  it("applique et enregistre le thème choisi", async () => {
    const user = userEvent.setup();
    renderApp("/reglages");
    const theme = await screen.findByRole("group", { name: "Thème" });
    expect(theme).toBeInTheDocument();
    await user.click(screen.getByRole("radio", { name: "Plein soleil" }));
    expect(screen.getByRole("radio", { name: "Plein soleil" })).toBeChecked();
    expect(document.documentElement.dataset.theme).toBe("sun");
    await waitFor(async () => {
      const stored = await db.settings.get("app");
      expect(stored?.theme).toBe("sun");
    });

    await user.click(screen.getByRole("radio", { name: "Système" }));
    expect(document.documentElement.dataset.theme).toBeUndefined();
  });

  it("ramène le coefficient de distance jouée dans ses bornes", async () => {
    const user = userEvent.setup();
    renderApp("/reglages");
    const field = await screen.findByRole("spinbutton", {
      name: "Coefficient de distance jouée",
    });
    await user.clear(field);
    await user.type(field, "5");
    await user.tab();
    await waitFor(async () => {
      const stored = await db.settings.get("app");
      expect(stored?.playsLikeFactor).toBe(2);
    });
  });

  it("garde l'annonce vocale automatique désactivée par défaut", async () => {
    await db.settings.clear();
    renderApp("/reglages");
    await expect(
      screen.findByRole("checkbox", {
        name: "Annonce vocale automatique au changement de trou",
      })
    ).resolves.not.toBeChecked();
  });
});
