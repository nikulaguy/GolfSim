import { Link, Text } from "@frontguys/ds";
import type { ReactElement } from "react";

import { Page } from "../app/Page";

export const NotFoundPage = (): ReactElement => (
  <Page title="Page introuvable">
    <Text>Cette page n’existe pas.</Text>
    <Link href={import.meta.env.BASE_URL} variant="back">
      Revenir à l’accueil
    </Link>
  </Page>
);
