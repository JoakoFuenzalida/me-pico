import type { Draft, Row } from "@me-pico/domain";
import { useLiveQuery } from "dexie-react-hooks";
import { useState, type SubmitEvent } from "react";
import { useNavigate, useParams } from "react-router";
import { db } from "../db";
import { findSpot } from "../db/spots";
import { create, remove, update } from "../db/write";
import { DeleteButton, readForm, SaveFailed } from "../form";
import { NotFound } from "../NotFound";
import { Screen } from "../Screen";
import { keepStorage } from "../storage";
import { texts } from "../texts";
import { readSpot, SpotFields, type Point } from "./SpotFields";

export function NewSpot() {
  return (
    <Screen title={texts.spots.newTitle}>
      <SpotForm save={(spot) => create(db, "spots", spot)} />
    </Screen>
  );
}

export function EditSpot() {
  const { id = "" } = useParams();
  const navigate = useNavigate();
  const spot = useLiveQuery(() => findSpot(db, id), [id]);

  if (spot === undefined) return null;
  if (spot === null) return <NotFound />;
  return (
    <Screen title={texts.spots.editTitle}>
      <SpotForm
        spot={spot}
        save={(changes) => update(db, "spots", id, changes)}
      />
      <DeleteButton
        label={texts.spots.delete}
        question={texts.spots.confirmDelete}
        onConfirm={async () => {
          await remove(db, "spots", id);
          await navigate("/spots", { replace: true });
        }}
      />
    </Screen>
  );
}

function SpotForm({
  spot,
  save,
}: {
  spot?: Row<"spots">;
  save: (spot: Draft<"spots">) => Promise<unknown>;
}) {
  const navigate = useNavigate();
  const [failed, setFailed] = useState(false);
  const [point, setPoint] = useState<Point | null>(
    spot
      ? {
          lat: spot.lat,
          lng: spot.lng,
          source: spot.source,
          accuracy_m: spot.accuracy_m,
        }
      : null,
  );

  async function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!point) return;
    const value = readForm(event);
    try {
      await save({ ...readSpot(value), ...point, notes: value("notes") });
    } catch (error) {
      console.error(error);
      setFailed(true);
      return;
    }
    void keepStorage();
    await navigate("/spots", { replace: true });
  }

  return (
    <form onSubmit={(event) => void submit(event)} className="space-y-6">
      <SpotFields {...(spot && { spot })} point={point} onPoint={setPoint} />
      <div>
        <label className="block font-bold">
          {texts.spots.notes}
          <textarea
            name="notes"
            rows={3}
            aria-describedby="notes-hint"
            defaultValue={spot?.notes}
            className="mt-1 field font-normal"
          />
        </label>
        <p id="notes-hint" className="mt-2 text-base">
          {texts.spots.notesHint}
        </p>
      </div>
      {!point && <p>{texts.spots.needsPoint}</p>}
      {failed && <SaveFailed />}
      <button type="submit" disabled={!point} className="btn w-full">
        {texts.form.save}
      </button>
    </form>
  );
}
