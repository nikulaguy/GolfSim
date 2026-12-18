import type { Button } from "@frontguys/ds";
import type { ComponentProps } from "react";

/** Icône au format du DS Frontguys (le type `Icon` du paquet n'est pas exporté) */
export type Icon = ComponentProps<typeof Button>["icon"];
