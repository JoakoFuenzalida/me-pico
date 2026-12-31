import { chileanDay, chileanTime, tripTimes, type Row } from "@me-pico/domain";
import { useLiveQuery } from "dexie-react-hooks";
import { useState, type SubmitEvent } from "react";
import { useNavigate, useParams } from "react-router";
import { db } from "../db";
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
import { Choices } from "./Choices";

const OTHER = "other";

export function NewTrip() {
  return (
    <Screen title={texts.trip.newTitle}>
      <TripForm save={(fields) => createTrip(db, fields)} />
    </Screen>
  );
}

export function EditTrip() {
  const { id = "" } = useParams();
  const trip = useLiveQuery(() => findTrip(db, id), [id]);

  if (trip === undefined) return null;
  if (trip === null) return <NotFound />;
  return (
    <Screen title={texts.trip.editTitle}>
      <TripForm trip={trip} save={(fields) => updateTrip(db, id, fields)} />
      <DeleteTrip id={id} />
    </Screen>
  );
}

function TripForm({
  trip,
  save,
}: {
  trip?: Row<"trips">;
  save: (fields: TripFields) => Promise<unknown>;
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
  const start = trip ? new Date(trip.started_at) : openedAt;

  async function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const value = (name: string) => {
      const entry = data.get(name);
      return typeof entry === "string" ? entry.trim() : "";
    };
    try {
      await save({
        ...tripTimes(value("day"), value("start"), value("end") || null),
        technique: technique === OTHER ? value("otherTechnique") : technique,
        had_bite: value("hadBite") === "yes",
        notes: value("notes"),
      });
    } catch (error) {
      console.error(error);
      setFailed(true);
      return;
    }
    void keepStorage();
    await navigate("/salidas", { replace: true });
  }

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
      <Choices
        legend={texts.trip.hadBite}
        name="hadBite"
        required
        defaultValue={trip && (trip.had_bite ? "yes" : "no")}
        options={[
          { value: "yes", label: texts.trip.yes },
          { value: "no", label: texts.trip.no },
        ]}
      />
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
      {failed && (
        <p role="alert" className="rounded-xl border-2 border-float p-4">
          {texts.trip.saveFailed}
        </p>
      )}
      <button type="submit" className="btn w-full">
        {texts.trip.save}
      </button>
    </form>
  );
}

function DeleteTrip({ id }: { id: string }) {
  const navigate = useNavigate();
  const [asking, setAsking] = useState(false);

  if (!asking) {
    return (
      <button
        type="button"
        className="mt-4 btn-plain w-full"
        onClick={() => {
          setAsking(true);
        }}
      >
        {texts.trip.delete}
      </button>
    );
  }
  return (
    <div role="group" className="mt-6 rounded-2xl bg-mist p-5">
      <p className="mb-4 font-bold">{texts.trip.confirmDelete}</p>
      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          autoFocus
          className="btn-plain"
          onClick={() => {
            setAsking(false);
          }}
        >
          {texts.trip.cancel}
        </button>
        <button
          type="button"
          className="btn"
          onClick={() => {
            void deleteTrip(db, id).then(() =>
              navigate("/salidas", { replace: true }),
            );
          }}
        >
          {texts.trip.confirmYes}
        </button>
      </div>
    </div>
  );
}
