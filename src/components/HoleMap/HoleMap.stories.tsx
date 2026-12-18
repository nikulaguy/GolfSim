import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";

import { localFrame } from "../../features/courses/geo";
import type { Hole, LonLat } from "../../features/courses/types";
import { HoleMap } from "./HoleMap";

const frame = localFrame([2.69, 48.84]);
const at = (x: number, y: number): LonLat => frame.toLonLat([x, y]);
const square = (cx: number, cy: number, half: number): LonLat[] => [
  at(cx - half, cy - half),
  at(cx + half, cy - half),
  at(cx + half, cy + half),
  at(cx - half, cy + half),
  at(cx - half, cy - half),
];

const hole: Hole = {
  id: "h",
  ref: 4,
  par: 4,
  handicap: 3,
  line: [at(0, 0), at(20, 200), at(0, 340)],
  length: 342,
  greenId: "g",
  teeIds: [],
  hazardIds: [],
};
const green = { id: "g", center: at(0, 340), outline: square(0, 340, 14) };

const Demo = ({ photos }: { photos: boolean }) => {
  const [aim, setAim] = useState<LonLat | null>(at(20, 200));
  const [target, setTarget] = useState<LonLat>(green.center);
  return (
    <HoleMap
      aim={aim}
      formatDistance={(m) => `${Math.round(m)} m`}
      green={green}
      hazards={[
        { id: "b", kind: "bunker", outline: square(30, 230, 8) },
        { id: "w", kind: "water", outline: square(-30, 120, 15) },
      ]}
      hole={hole}
      label="Plan du trou 4"
      onAimChange={setAim}
      onTargetChange={setTarget}
      photos={photos}
      placeMode="aim"
      start={hole.line[0] as LonLat}
      startLabel="Départ"
      style={{ maxInlineSize: "24rem" }}
      target={target}
    />
  );
};

export default {
  args: { photos: false },
  component: Demo,
  title: "App/HoleMap",
} satisfies Meta<typeof Demo>;

export const Default: StoryObj<typeof Demo> = {};
