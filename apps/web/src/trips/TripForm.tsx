import { chileanDay, chileanTime, tripTimes, type Row } from "@me-pico/domain";
import { useLiveQuery } from "dexie-react-hooks";
import { useState, type SubmitEvent } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { db } from "../db";
import { listCatches } from "../db/catches";
import {
  createTrip,
  deleteTrip,
  findTrip,
  updateTrip,
  type TripFields,
} from "../db/trips";
import { NotFound } from "../NotFound";
import { Screen } from "../Screen";
import { keepStorage } from "../storage";
import { texts } from "../texts";
import { CatchList } from "./CatchList";
import { Choices } from "./Choices";
import { DeleteButton, readForm, SaveFailed, yesNo } from "./form";

const OTHER = "other";

export function NewTrip() {
  return (
    <Screen title={texts.trip.newTitle}>
      <TripForm save={(fields) => createTrip(db, fields)} />
    </Screen>
  );
}

export function TripPage() {
  const { id = "" } = useParams();
  const navigate = useNavigate();
  const data = useLiveQuery(async () => {
    const [trip, catches] = await Promise.all([
      findTrip(db, id),
      listCatches(db, id),
    ]);
    return { trip, catches };
  }, [id]);

  if (!data) return null;
  const { trip, catches } = data;
  if (!trip) return <NotFound />;
  return (
    <Screen title={texts.trip.title}>
      <section className="mb-10">
        <h2 className="mb-2 text-2xl font-bold">{texts.catches.title}</h2>
        <CatchList catches={catches} />
        <Link to={`/salidas/${id}/capturas/nueva`} className="btn w-full">
          {texts.catches.add}
        </Link>
      </section>
      <h2 className="mb-4 text-2xl font-bold">{texts.trip.details}</h2>
      <TripForm
        trip={trip}
        hasCatches={catches.length > 0}
        save={(fields) => updateTrip(db, id, fields)}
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
  hasCatches = false,
  save,
}: {
  trip?: Row<"trips">;
  hasCatches?: boolean;
  save: (fields: TripFields) => Promise<Row<"trips">>;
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
  const start = trip ? new Date(trip.started_at) : openedAt;

  async function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = readForm(event);
    let saved: Row<"trips">;
    try {
      saved = await save({
        ...tripTimes(value("day"), value("start"), value("end") || null),
        technique: technique === OTHER ? value("otherTechnique") : technique,
        had_bite: hasCatches || hadBite === "yes",
        notes: value("notes"),
      });
    } catch (error) {
      console.error(error);
      setFailed(true);
      return;
    }
    void keepStorage();
    await navigate(
      value("next") === "catch"
        ? `/salidas/${saved.id}/capturas/nueva`
        : "/salidas",
      { replace: true },
    );
  }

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
        <label className="block font-bold">
          {texts.trip.notes}
          <textarea
            name="notes"
            rows={3}
            aria-describedby="notes-hint"
            defaultValue={trip?.notes}
            className="mt-1 field font-normal"
          />
        </label>
        <p id="notes-hint" className="mt-2 text-base">
          {texts.trip.notesHint}
        </p>
      </div>
      {failed && <SaveFailed />}
      {canAddCatch && (
        <button type="submit" name="next" value="catch" className="btn w-full">
          {texts.trip.saveAndAddCatch}
        </button>
      )}
      <button
        type="submit"
        className={`${canAddCatch ? "btn-plain" : "btn"} w-full`}
      >
        {texts.form.save}
      </button>
    </form>
  );
}
