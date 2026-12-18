import { Button, Heading, Stack, Text } from "@frontguys/ds";
import type { ReactElement } from "react";

import { usePermission } from "../../features/permissions/usePermission";
import type {
  PermissionKind,
  PermissionStatusValue,
} from "../../features/permissions/usePermission";

const STATUS_LABEL: Record<PermissionStatusValue, string> = {
  granted: "Autorisée",
  denied: "Refusée",
  prompt: "Pas encore demandée",
  unknown: "État inconnu",
  unsupported: "Non disponible sur cet appareil",
};

const DENIED_HELP =
  "Pour la réactiver : Réglages du téléphone, puis le navigateur ou l’app installée, puis Autorisations.";

interface PermissionRowProps {
  kind: PermissionKind;
  label: string;
  /** Libellé du bouton de demande */
  requestLabel: string;
  usage: string;
}

export const PermissionRow = ({
  kind,
  label,
  requestLabel,
  usage,
}: PermissionRowProps): ReactElement => {
  const { status, request } = usePermission(kind);
  const canRequest = status === "prompt" || status === "unknown";

  return (
    <Stack gap={2}>
      <Heading as="h3" variant="h6">
        {label}
      </Heading>
      <Text variant="body-2">{usage}</Text>
      <Text variant="body-2">État : {STATUS_LABEL[status]}</Text>
      {status === "denied" && <Text variant="body-2">{DENIED_HELP}</Text>}
      {canRequest && (
        <div>
          <Button onClick={request} variant="secondary">
            {requestLabel}
          </Button>
        </div>
      )}
    </Stack>
  );
};
