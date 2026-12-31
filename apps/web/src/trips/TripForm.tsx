import {
  chileanDay,
  chileanTime,
  tripTimes,
  type Draft,
  type Row,
} from "@me-pico/domain";
import { useLiveQuery } from "dexie-react-hooks";
import { useState, type SubmitEvent } from "react";
import { useNavigate, useParams } from "react-router";
import { db } from "../db";
import {
  createTrip,
  deleteTrip,
  findTripWithCatches,
  updateTrip,
  type TripFields,
} from "../db/trips";
import { NotFound } from "../NotFound";
import { Screen } from "../Screen";
import { keepStorage } from "../storage";
import { texts } from "../texts";
import { Choices } from "../Choices";
import { DeleteButton, PickField, readForm, SaveFailed, yesNo } from "../form";

import { SpotFields, readSpot, type Point } from "../spots/SpotFields";
import { gearChoices } from "../db/gearUse";
import type { SetupWithGear } from "../db/setups";
import { listSpots } from "../db/spots";

const OTHER = "other";
const NEW_SPOT = "new";

export function NewTrip() {
  const choices = useLiveQuery(() => gearChoices(db));
  if (!choices) return null;
  return (
    <Screen title={texts.trip.newTitle}>
      <TripForm
        setups={choices.setups}
        setup={choices.setups.find(
          ({ setup }) => setup.id === choices.last.setup_id,
        )}
        save={(fields, newSpot) => createTrip(db, fields, newSpot)}
      />
    </Screen>
  );
}

export function EditTrip() {
  const { id = "" } = useParams();
  const navigate = useNavigate();
  const found = useLiveQuery(() => findTripWithCatches(db, id), [id]);

  const choices = useLiveQuery(() => gearChoices(db));

  if (found === undefined || !choices) return null;
  if (found === null) return <NotFound />;
  return (
    <Screen title={texts.trip.edit}>
      <TripForm
        trip={found.trip}
        spot={found.spot}
        setups={choices.setups}
        setup={found.gear.setups.get(found.trip.setup_id ?? "")}
        hasCatches={found.catches.length > 0}
        save={(fields, newSpot) => updateTrip(db, id, fields, newSpot)}
      />
      <DeleteButton
        label={texts.trip.delete}
        question={texts.trip.confirmDelete}
        onConfirm={async () => {
          await deleteTrip(db, id);
          await navigate("/salidas", { replace: true });
        }}
      />
    </Screen>
  );
}

function TripForm({
  trip,
  spot,
  setups,
  setup,
  hasCatches = false,
  save,
}: {
  trip?: Row<"trips">;
  spot?: Row<"spots"> | undefined;
  setups: SetupWithGear[];
  /** The one it starts with. */
  setup: SetupWithGear | undefined;
  hasCatches?: boolean;
  save: (
    fields: TripFields,
    newSpot: Draft<"spots"> | null,
  ) => Promise<Row<"trips">>;
}) {
  const navigate = useNavigate();
  const [failed, setFailed] = useState(false);
  const [openedAt] = useState(() => new Date());
  const [technique, setTechnique] = useState(() => {
    if (!trip?.technique) return "";
    return texts.trip.techniques.includes(trip.technique)
      ? trip.technique
      : OTHER;
  });
  const [hadBite, setHadBite] = useState(
    trip && (trip.had_bite ? "yes" : "no"),
  );
  const [place, setPlace] = useState(trip?.spot_id ?? "");
  const [point, setPoint] = useState<Point | null>(null);
  const start = trip ? new Date(trip.started_at) : openedAt;

  async function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = readForm(event);
    let saved: Row<"trips">;
    try {
      saved = await save(
        {
          spot_id: place && place !== NEW_SPOT ? place : null,
          setup_id: value("setup") || null,
          ...tripTimes(value("day"), value("start"), value("end") || null),
          technique: technique === OTHER ? value("otherTechnique") : technique,
          had_bite: hasCatches || hadBite === "yes",
          notes: value("notes"),
        },
        place === NEW_SPOT && point
          ? { ...readSpot(value), ...point, notes: "" }
          : null,
      );
    } catch (error) {
      console.error(error);
      setFailed(true);
      return;
    }
    void keepStorage();
    if (value("next") === "catch") {
      await navigate(`/salidas/${saved.id}/capturas/nueva`, { replace: true });
    } else {
      await navigate(trip ? `/salidas/${trip.id}` : "/salidas", {
        replace: true,
      });
    }
  }

  const needsPoint = place === NEW_SPOT && !point;
  const canAddCatch = !trip && hadBite === "yes";

  return (
    <form onSubmit={(event) => void submit(event)} className="space-y-6">
      <label className="block font-bold">
        {texts.trip.day}
        <input
          type="date"
          name="day"
          required
          max={chileanDay(openedAt)}
          defaultValue={chileanDay(start)}
          className="mt-1 field font-normal"
        />
      </label>
      <div>
        <div className="grid grid-cols-2 gap-4">
          <label className="block font-bold">
            {texts.trip.start}
            <input
              type="time"
              name="start"
              required
              defaultValue={chileanTime(start)}
              className="mt-1 field font-normal"
            />
          </label>
          <label className="block font-bold">
            {texts.trip.end}
            <input
              type="time"
              name="end"
              aria-describedby="end-hint"
              defaultValue={
                trip?.ended_at ? chileanTime(new Date(trip.ended_at)) : ""
              }
              className="mt-1 field font-normal"
            />
          </label>
        </div>
        <p id="end-hint" className="mt-2 text-base">
          {texts.trip.endHint}
        </p>
      </div>
      <PlaceField current={spot} value={place} onChange={setPlace} />
      {place === NEW_SPOT && (
        <div className="space-y-6 rounded-2xl bg-mist p-5">
          <SpotFields point={point} onPoint={setPoint} />
        </div>
      )}
      {!hasCatches && (
        <Choices
          legend={texts.trip.hadBite}
          name="hadBite"
          required
          defaultValue={hadBite}
          onChange={setHadBite}
          options={yesNo}
        />
      )}
      <Choices
        legend={texts.trip.technique}
        name="technique"
        defaultValue={technique}
        onChange={setTechnique}
        options={[
          ...texts.trip.techniques.map((name) => ({
            value: name,
            label: name,
          })),
          { value: OTHER, label: texts.trip.otherTechnique },
        ]}
      />
      {technique === OTHER && (
        <label className="block font-bold">
          {texts.trip.whichTechnique}
          <input
            name="otherTechnique"
            required
            defaultValue={trip?.technique}
            className="mt-1 field font-normal"
          />
        </label>
      )}
      <div>
        <PickField
          label={texts.trip.setup}
          name="setup"
          items={setups.map((found) => found.setup)}
          current={setup?.setup}
          empty={texts.trip.noSetup}
        />
        {hasCatches && <p className="mt-2 text-base">{texts.trip.setupHint}</p>}
      </div>
      <div>
        <label className="block font-bold">
          {texts.trip.notes}
          <textarea
            name="notes"
            rows={3}
            defaultValue={trip?.notes}
            className="mt-1 field font-normal"
          />
        </label>
      </div>
      {needsPoint && <p>{texts.trip.needsPoint}</p>}
      {failed && <SaveFailed />}
      {canAddCatch && (
        <button
          type="submit"
          name="next"
          value="catch"
          disabled={needsPoint}
          className="btn w-full"
        >
          {texts.trip.saveAndAddCatch}
        </button>
      )}
      <button
        type="submit"
        disabled={needsPoint}
        className={`${canAddCatch ? "btn-plain" : "btn"} w-full`}
      >
        {texts.form.save}
      </button>
    </form>
  );
}

function PlaceField({
  current,
  value,
  onChange,
}: {
  /** Offered even if it was deleted, so editing the trip does not lose it. */
  current: Row<"spots"> | undefined;
  value: string;
  onChange: (value: string) => void;
}) {
  const spots = useLiveQuery(() => listSpots(db)) ?? [];
  const isListed = spots.some((spot) => spot.id === current?.id);
  const options = current && !isListed ? [current, ...spots] : spots;

  return (
    <label className="block font-bold">
      {texts.trip.place}
      <select
        value={value}
        onChange={(event) => {
          onChange(event.target.value);
        }}
        className="mt-1 field font-normal"
      >
        <option value="">{texts.trip.noPlace}</option>
        <option value={NEW_SPOT}>{texts.trip.newPlace}</option>
        {options.map(({ id, name }) => (
          <option key={id} value={id}>
            {name}
          </option>
        ))}
      </select>
    </label>
  );
}
