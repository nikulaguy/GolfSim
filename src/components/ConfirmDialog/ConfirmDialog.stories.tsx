import { Button } from "@frontguys/ds";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";

import { ConfirmDialog } from "./ConfirmDialog";

const Demo = () => {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button onClick={() => setOpen(true)}>Clôturer la partie</Button>
      <ConfirmDialog
        confirmLabel="Clôturer"
        onCancel={() => setOpen(false)}
        onConfirm={() => setOpen(false)}
        open={open}
        title="Clôturer la partie ?"
      >
        La carte passe en lecture seule.
      </ConfirmDialog>
    </>
  );
};

export default { component: Demo, title: "App/ConfirmDialog" } satisfies Meta<
  typeof Demo
>;

export const Default: StoryObj<typeof Demo> = {};
