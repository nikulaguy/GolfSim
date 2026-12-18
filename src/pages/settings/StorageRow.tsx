import { Button, Stack, Text } from "@frontguys/ds";
import type { ReactElement } from "react";

import { useStorageStatus } from "../../features/storage/useStorageStatus";

const BYTES_PER_MB = 1024 * 1024;
const formatMb = (bytes: number): string =>
  `${(bytes / BYTES_PER_MB).toLocaleString("fr-FR", { maximumFractionDigits: 1 })} Mo`;

export const StorageRow = (): ReactElement => {
  const { status, requestPersistence } = useStorageStatus();

  return (
    <Stack gap={2}>
      {status.usage !== undefined && (
        <Text variant="body-2">Espace utilisé : {formatMb(status.usage)}</Text>
      )}
      {status.persisted === true && (
        <Text variant="body-2">
          Stockage persistant : activé. Le navigateur ne supprimera pas tes
          données pour libérer de la place.
        </Text>
      )}
      {status.persisted === false && (
        <>
          <Text variant="body-2">
            Stockage persistant : non activé. Le navigateur peut effacer tes
            données s’il manque de place.
          </Text>
          <div>
            <Button
              onClick={requestPersistence}

              variant="secondary"
            >
              Activer le stockage persistant
            </Button>
          </div>
        </>
      )}
    </Stack>
  );
};
