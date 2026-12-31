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
  listCatches,
  updateCatch,
  type CatchFields,
} from "../db/catches";
import { findTrip } from "../db/trips";
import { NotFound } from "../NotFound";
import { Screen } from "../Screen";
import { keepStorage } from "../storage";
import { texts } from "../texts";
import { Choices } from "./Choices";
import { DeleteButton, readForm, SaveFailed, yesNo } from "./form";

const OTHER = "other";
const DAY_MS = 86_400_000;

const species = [...speciesCatalog].sort((a, b) =>
  a.common_name.localeCompare(b.common_name, "es"),
);

export function NewCatch() {
  const { tripId = "" } = useParams();
  const trip = useLiveQuery(() => findTrip(db, tripId), [tripId]);

  if (trip === undefined) return null;
  if (trip === null) return <NotFound />;
  return (
    <Screen title={texts.catches.newTitle}>
      <CatchForm
        trip={trip}
        save={(fields) => createCatch(db, tripId, fields)}
      />
    </Screen>
  );
}

export function EditCatch() {
  const { tripId = "", id = "" } = useParams();
  const navigate = useNavigate();
  const data = useLiveQuery(async () => {
    const trip = await findTrip(db, tripId);
    const catches = await listCatches(db, tripId);
    return { trip, fish: catches.find((row) => row.id === id) };
  }, [tripId, id]);

  if (!data) return null;
  const { trip, fish } = data;
  if (!trip || !fish) return <NotFound />;
  return (
    <Screen title={texts.catches.editTitle}>
      <CatchForm
        trip={trip}
        fish={fish}
        save={(fields) => updateCatch(db, id, fields)}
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
  save,
}: {
  trip: Row<"trips">;
  fish?: Row<"catches">;
  save: (fields: CatchFields) => Promise<unknown>;
}) {
  const navigate = useNavigate();
  const [failed, setFailed] = useState(false);
  const [time, setTime] = useState(() =>
    chileanTime(fish ? new Date(fish.caught_at) : likelyTime(trip)),
  );
  const [speciesId, setSpeciesId] = useState(
    fish ? (fish.species_id ?? OTHER) : "",
  );
  const [quantity, setQuantity] = useState(fish?.quantity.toString() ?? "1");

  async function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = readForm(event);
    const isOther = speciesId === OTHER;
    try {
      await save({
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
        released: value("released") === "yes",
        notes: value("notes"),
      });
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
      <Choices
        legend={texts.catches.released}
        name="released"
        required
        defaultValue={fish && (fish.released ? "yes" : "no")}
        options={yesNo}
      />
      <div>
        <label className="block font-bold">
          {texts.catches.notes}
          <textarea
            name="notes"
            rows={3}
            aria-describedby="notes-hint"
            defaultValue={fish?.notes}
            className="mt-1 field font-normal"
          />
        </label>
        <p id="notes-hint" className="mt-2 text-base">
          {texts.catches.notesHint}
        </p>
      </div>
      {failed && <SaveFailed />}
      <button type="submit" className="btn w-full">
        {texts.form.save}
      </button>
    </form>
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
  const [text, setText] = useState(value?.toString().replace(".", ",") ?? "");

  return (
    <div className="space-y-3">
      <label className="block font-bold">
        {label}
        <input
          name={name}
          // Not type="number": some keyboards only offer a comma, others only a dot.
          inputMode="decimal"
          autoComplete="off"
          pattern="\s*(?=.*[1-9])[0-9]{1,6}([.,][0-9]{1,2})?\s*"
          title={texts.catches.measureFormat}
          value={text}
          onChange={(event) => {
            setText(event.target.value);
          }}
          className="mt-1 field font-normal"
        />
      </label>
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

function toNumber(text: string): number | null {
  return text ? Number(text.replace(",", ".")) : null;
}

function toSource(value: string): MeasureSource | null {
  return value === "measured" || value === "estimated" ? value : null;
}
