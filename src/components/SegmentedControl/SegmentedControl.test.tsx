import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it } from "vitest";

import { SegmentedControl } from "./SegmentedControl";

const Controlled = () => {
  const [value, setValue] = useState<"a" | "b" | "c">("a");
  return (
    <SegmentedControl
      legend="Choix"
      onChange={setValue}
      options={[
        { value: "a", label: "Un" },
        { value: "b", label: "Deux" },
        { value: "c", label: "Trois" },
      ]}
      value={value}
    />
  );
};

describe(SegmentedControl, () => {
  it("est un groupe de boutons radio natifs utilisable au clavier", async () => {
    const user = userEvent.setup();
    render(<Controlled />);
    expect(screen.getByRole("group", { name: "Choix" })).toBeInTheDocument();
    const first = screen.getByRole("radio", { name: "Un" });
    expect(first).toBeChecked();
    await user.tab();
    expect(first).toHaveFocus();
    await user.keyboard("{ArrowRight}");
    expect(screen.getByRole("radio", { name: "Deux" })).toBeChecked();
  });
});
