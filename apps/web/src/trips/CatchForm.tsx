import {
  chileanTime,
  speciesCatalog,
  timeDuringTrip,
  type MeasureSource,
  type Row,
} from "@me-pico/domain";
import { useLiveQuery } from "dexie-react-hooks";
import { useState, type SubmitEvent } from "react";
import { useNavigate, useParams } from "react-router";
import { db } from "../db";
import {
  createCatch,
  deleteCatch,
  updateCatch,
  type CatchFields,
} from "../db/catches";
import { gearChoices, type GearChoices } from "../db/gearUse";
import type { NewPhoto } from "../db/photos";
import { findTrip, findTripWithCatches } from "../db/trips";
import { NotFound } from "../NotFound";
import { Screen } from "../Screen";
import { keepStorage } from "../storage";
import { texts } from "../texts";
import { Choices } from "../Choices";
import { dayAndTime } from "./format";
import { GearFields, type CatchGear } from "./GearFields";
import { PhotoField } from "../photos/Photo";
import type { PreparedPhoto } from "../photos/preparePhoto";
import {
  DeleteButton,
  NumberField,
  readForm,
  SaveFailed,
  toNumber,
  yesNo,
} from "../form";

const OTHER = "other";
const DAY_MS = 86_400_000;

const species = [...speciesCatalog].sort((a, b) =>
  a.common_name.localeCompare(b.common_name, "es"),
);

export function NewCatch() {
  const { tripId = "" } = useParams();
  const found = useLiveQuery(async () => {
    const trip = await findTrip(db, tripId);
    return trip && { trip, choices: await gearChoices(db, trip) };
  }, [tripId]);

  if (found === undefined) return null;
  if (found === null) return <NotFound />;
  const { trip, choices } = found;
  return (
    <Screen title={texts.catches.newTitle}>
      <CatchForm
        trip={trip}
        choices={choices}
        gear={{
          setup: choices.setups.find(
            ({ setup }) => setup.id === choices.last.setup_id,
          ),
          lure: choices.lures.find(({ id }) => id === choices.last.lure_id),
          rig_weight_g: choices.last.rig_weight_g,
        }}
        save={(fields, photo) => createCatch(db, tripId, fields, photo)}
      />
    </Screen>
  );
}

export function EditCatch() {
  const { tripId = "", id = "" } = useParams();
  const navigate = useNavigate();
  const found = useLiveQuery(() => findTripWithCatches(db, tripId), [tripId]);

  const choices = useLiveQuery(() => gearChoices(db));

  if (found === undefined || !choices) return null;
  const trip = found?.trip;
  const fish = found?.catches.find((row) => row.id === id);
  if (!trip || !fish) return <NotFound />;
  return (
    <Screen title={texts.catches.editTitle}>
      <CatchForm
        trip={trip}
        fish={fish}
        choices={choices}
        gear={{
          setup: found.gear.setups.get(fish.setup_id ?? ""),
          lure: found.gear.lures.get(fish.lure_id ?? ""),
          rig_weight_g: fish.rig_weight_g,
        }}
        photoId={found.photos.get(id)?.id}
        save={(fields, photo) => updateCatch(db, id, fields, photo)}
      />
      <DeleteButton
        label={texts.catches.delete}
        question={texts.catches.confirmDelete}
        onConfirm={async () => {
          await deleteCatch(db, id);
          await navigate(`/salidas/${tripId}`, { replace: true });
        }}
      />
    </Screen>
  );
}

/** Now, if the trip is still going. If it is logged afterwards, its start. */
function likelyTime(trip: Row<"trips">): Date {
  const start = new Date(trip.started_at);
  const now = new Date();
  const elapsed = now.getTime() - start.getTime();
  return !trip.ended_at && elapsed >= 0 && elapsed < DAY_MS ? now : start;
}

function isDuringTrip(trip: Row<"trips">, time: string): boolean {
  const caught = timeDuringTrip(new Date(trip.started_at), time).getTime();
  const end = trip.ended_at ? Date.parse(trip.ended_at) : Date.now();
  return caught <= end;
}

/** Fields follow the logbook order in docs/data-model.md. */
function CatchForm({
  trip,
  fish,
  choices,
  gear,
  photoId,
  save,
}: {
  trip: Row<"trips">;
  fish?: Row<"catches">;
  choices: GearChoices;
  gear: CatchGear;
  photoId?: string | undefined;
  save: (fields: CatchFields, photo?: NewPhoto | null) => Promise<unknown>;
}) {
  const navigate = useNavigate();
  const [failed, setFailed] = useState(false);
  const [time, setTime] = useState(() =>
    chileanTime(fish ? new Date(fish.caught_at) : likelyTime(trip)),
  );
  const [speciesId, setSpeciesId] = useState(
    fish ? (fish.species_id ?? OTHER) : "",
  );
  // Undefined while untouched: the catch keeps the photo it has.
  const [photo, setPhoto] = useState<PreparedPhoto | null>();
  const [preparing, setPreparing] = useState(false);
  const [quantity, setQuantity] = useState(fish?.quantity.toString() ?? "1");

  async function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = readForm(event);
    const isOther = speciesId === OTHER;
    try {
      await save(
        {
          caught_at: timeDuringTrip(
            new Date(trip.started_at),
            time,
          ).toISOString(),
          species_id: isOther ? null : speciesId,
          species_other: isOther ? value("speciesOther") : null,
          quantity: Number(quantity),
          length_cm: toNumber(value("length")),
          length_source: toSource(value("lengthSource")),
          weight_g: toNumber(value("weight")),
          weight_source: toSource(value("weightSource")),
          setup_id: value("setup") || null,
          lure_id: value("lure") || null,
          rig_weight_g: toNumber(value("rigWeight")),
          released: value("released") === "yes",
          notes: value("notes"),
        },
        photo,
      );
    } catch (error) {
      console.error(error);
      setFailed(true);
      return;
    }
    void keepStorage();
    await navigate(`/salidas/${trip.id}`, { replace: true });
  }

  return (
    <form onSubmit={(event) => void submit(event)} className="space-y-6">
      <label className="block font-bold">
        {texts.catches.time}
        <input
          type="time"
          required
          value={time}
          ref={(input) => {
            input?.setCustomValidity(
              time && !isDuringTrip(trip, time)
                ? texts.catches.timeOutside
                : "",
            );
          }}
          onChange={(event) => {
            setTime(event.target.value);
          }}
          className="mt-1 field font-normal"
        />
      </label>
      <label className="block font-bold">
        {texts.catches.species}
        <select
          required
          value={speciesId}
          onChange={(event) => {
            setSpeciesId(event.target.value);
          }}
          className="mt-1 field font-normal"
        >
          <option value="" disabled>
            {texts.catches.chooseSpecies}
          </option>
          {species.map(({ id, common_name }) => (
            <option key={id} value={id}>
              {common_name}
            </option>
          ))}
          <option value={OTHER}>{texts.catches.otherSpecies}</option>
        </select>
      </label>
      {speciesId === OTHER && (
        <label className="block font-bold">
          {texts.catches.whichSpecies}
          <input
            name="speciesOther"
            required
            pattern=".*\S.*"
            defaultValue={fish?.species_other ?? ""}
            className="mt-1 field font-normal"
          />
        </label>
      )}
      <div>
        <label className="block font-bold">
          {texts.catches.quantity}
          <input
            type="number"
            inputMode="numeric"
            required
            min={1}
            step={1}
            value={quantity}
            onChange={(event) => {
              setQuantity(event.target.value);
            }}
            className="mt-1 field font-normal"
          />
        </label>
        {Number(quantity) > 1 && (
          <p className="mt-2 text-base">{texts.catches.quantityHint}</p>
        )}
      </div>
      <Measure
        label={texts.catches.length}
        sourceLabel={texts.catches.lengthSource}
        name="length"
        value={fish?.length_cm}
        source={fish?.length_source}
      />
      <Measure
        label={texts.catches.weight}
        sourceLabel={texts.catches.weightSource}
        name="weight"
        value={fish?.weight_g}
        source={fish?.weight_source}
      />
      <GearFields choices={choices} start={gear} />
      <Choices
        legend={texts.catches.released}
        name="released"
        required
        defaultValue={fish && (fish.released ? "yes" : "no")}
        options={yesNo}
      />
      <div>
        <PhotoField
          savedId={photoId}
          photo={photo}
          preparing={preparing}
          onPreparing={setPreparing}
          onChange={setPhoto}
        />
        {photo?.takenAt && (
          <PhotoTime
            trip={trip}
            takenAt={photo.takenAt}
            time={time}
            onUse={setTime}
          />
        )}
      </div>
      <div>
        <label className="block font-bold">
          {texts.catches.notes}
          <textarea
            name="notes"
            rows={3}
            defaultValue={fish?.notes}
            className="mt-1 field font-normal"
          />
        </label>
      </div>
      {failed && <SaveFailed />}
      {/* Saving before the photo is ready would leave it out. */}
      <button type="submit" disabled={preparing} className="btn w-full">
        {texts.form.save}
      </button>
    </form>
  );
}

/** Offers the photo's time for the catch, or says it does not fit the trip. */
function PhotoTime({
  trip,
  takenAt,
  time,
  onUse,
}: {
  trip: Row<"trips">;
  takenAt: Date;
  time: string;
  onUse: (time: string) => void;
}) {
  const photoTime = chileanTime(takenAt);
  const inTrip = timeDuringTrip(new Date(trip.started_at), photoTime);
  if (
    inTrip.getTime() !== takenAt.getTime() ||
    !isDuringTrip(trip, photoTime)
  ) {
    return (
      <p className="mt-2 text-base">
        {texts.catches.photoOutside(dayAndTime(takenAt))}
      </p>
    );
  }
  if (photoTime === time) return null;
  return (
    <button
      type="button"
      className="btn-plain w-full"
      onClick={() => {
        onUse(photoTime);
      }}
    >
      {texts.catches.usePhotoTime(photoTime)}
    </button>
  );
}

/** A figure, and once there is one, whether it was measured. */
function Measure({
  label,
  sourceLabel,
  name,
  value,
  source,
}: {
  label: string;
  sourceLabel: string;
  name: string;
  value: number | null | undefined;
  source: MeasureSource | null | undefined;
}) {
  const [text, setText] = useState(value?.toString() ?? "");

  return (
    <div className="space-y-3">
      <NumberField label={label} name={name} value={value} onText={setText} />
      {text.trim() && (
        <Choices
          legend={sourceLabel}
          name={`${name}Source`}
          required
          defaultValue={source ?? undefined}
          options={[
            { value: "measured", label: texts.catches.measured },
            { value: "estimated", label: texts.catches.estimated },
          ]}
        />
      )}
    </div>
  );
}

function toSource(value: string): MeasureSource | null {
  return value === "measured" || value === "estimated" ? value : null;
}
