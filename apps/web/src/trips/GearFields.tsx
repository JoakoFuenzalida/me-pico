import {
  checkLure,
  needsRigWeight,
  type Row,
  type WeightCheck,
} from "@me-pico/domain";
import { useState } from "react";
import type { GearChoices } from "../db/gearUse";
import type { SetupWithGear } from "../db/setups";
import { NumberField, PickField, toNumber } from "../form";
import { texts } from "../texts";

export interface CatchGear {
  setup: SetupWithGear | undefined;
  lure: Row<"gear_lures"> | undefined;
  /** Everything that was cast, such as jighead plus soft bait. */
  rig_weight_g: number | null;
}

/** Setup and lure of a catch, checked against each other. It warns and never blocks. */
export function GearFields({
  choices,
  start,
}: {
  choices: GearChoices;
  start: CatchGear;
}) {
  const [{ setup, lure, rig_weight_g }, setGear] = useState(start);
  const hadTotal = start.rig_weight_g !== null && lure?.id === start.lure?.id;
  const asksWeight = lure && (needsRigWeight(lure) || hadTotal);

  return (
    <>
      <PickField
        label={texts.catches.setup}
        name="setup"
        items={choices.setups.map((found) => found.setup)}
        current={start.setup?.setup}
        empty={texts.catches.notNoted}
        onChange={(id) => {
          const next = [start.setup, ...choices.setups].find(
            (found) => found?.setup.id === id,
          );
          setGear({ setup: next, lure, rig_weight_g });
        }}
      />
      <PickField
        label={texts.catches.lure}
        name="lure"
        items={choices.lures}
        current={start.lure}
        empty={texts.catches.notNoted}
        onChange={(id) => {
          const next = [start.lure, ...choices.lures].find(
            (found) => found?.id === id,
          );
          // The total belonged to the other lure.
          setGear({ setup, lure: next, rig_weight_g: null });
        }}
      />
      {asksWeight && (
        <NumberField
          key={lure.id}
          label={texts.catches.rigWeight}
          name="rigWeight"
          hint={texts.catches.rigWeightHint}
          value={rig_weight_g}
          onText={(text) => {
            const weight = toNumber(text.trim());
            setGear({
              setup,
              lure,
              rig_weight_g: Number.isFinite(weight) ? weight : null,
            });
          }}
        />
      )}
      {lure && <Weight check={checkLure(setup?.rod, lure, rig_weight_g)} />}
      {choices.setups.length === 0 && choices.lures.length === 0 && (
        <p className="text-base">{texts.catches.noGear}</p>
      )}
    </>
  );
}

function Weight({ check }: { check: WeightCheck }) {
  if (check.status === "unknown") {
    return <p>{texts.catches.weightUnknown[check.missing]}</p>;
  }
  const max = check.max_g.toLocaleString("es-CL");
  if (check.status === "ok") return <p>{texts.catches.weightOk(max)}</p>;
  return (
    <p role="alert" className="rounded-xl border-2 border-float p-4">
      {texts.catches.weightOver(max)}
    </p>
  );
}
