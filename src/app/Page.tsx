import { Heading, Stack } from "@frontguys/ds";
import type { ReactElement, ReactNode } from "react";
import { useEffect, useRef } from "react";

export const PAGE_TITLE_ID = "titre-page";
export const APP_NAME = "SimGolf";

interface PageProps {
  /** Titre unique de la page : h1 et titre du document (RGAA 8.5, 8.6) */
  title: string;
  children: ReactNode;
}

/** Page applicative : titre du document, h1 focusable, contenu empilé */
/** Faux pour la toute première page affichée : le focus ne bouge pas au lancement */
let hasNavigated = false;

export const Page = ({ title, children }: PageProps): ReactElement => {
  const headingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    document.title = `${title} · ${APP_NAME}`;
  }, [title]);

  // Après une navigation, le focus va au titre de la nouvelle page (vocalisé par les lecteurs d'écran)
  useEffect(() => {
    if (hasNavigated) {
      headingRef.current?.focus();
    }
    hasNavigated = true;
  }, []);

  return (
    <Stack gap={8}>
      <Heading
        as="h1"
        id={PAGE_TITLE_ID}
        ref={headingRef}
        tabIndex={-1}
        variant="h3"
      >
        {title}
      </Heading>
      {children}
    </Stack>
  );
};
