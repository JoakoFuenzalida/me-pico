import type { Draft, Row, SpotKind } from "@me-pico/domain";
import { useLiveQuery } from "dexie-react-hooks";
import { useRef, useState } from "react";
import { Choices } from "../Choices";
import { db } from "../db";
import { listSpots } from "../db/spots";
import { PointPicker } from "../map";
import { texts } from "../texts";
import { useGps } from "./useGps";

/** Where the spot is, and how it is known. */
export type Point = Pick<
  Draft<"spots">,
  "lat" | "lng" | "source" | "accuracy_m"
>;

const IMPRECISE_M = 50;
const number = new Intl.NumberFormat("es-CL");
const kinds = Object.entries(texts.spots.kinds) as [SpotKind, string][];

/** Reads what SpotFields asks, from the form around it. */
export function readSpot(
  value: (name: string) => string,
): Pick<Draft<"spots">, "name" | "kind"> {
  const kind = kinds.find(([id]) => id === value("spotKind"))?.[0] ?? null;
  return { name: value("spotName"), kind };
}

export function SpotFields({
  spot,
  point,
  onPoint,
}: {
  spot?: Row<"spots">;
  point: Point | null;
  onPoint: (point: Point) => void;
}) {
  return (
    <>
      <PointField point={point} onPoint={onPoint} />
      <label className="block font-bold">
        {texts.spots.name}
        <input
          name="spotName"
          required
          pattern=".*\S.*"
          autoComplete="off"
          defaultValue={spot?.name}
          className="mt-1 field font-normal"
        />
      </label>
      <Choices
        legend={texts.spots.kind}
        name="spotKind"
        defaultValue={spot?.kind ?? undefined}
        options={kinds.map(([value, label]) => ({ value, label }))}
      />
    </>
  );
}

/** Where it is: with the GPS out there, or by hand from home. */
function PointField({
  point,
  onPoint,
}: {
  point: Point | null;
  onPoint: (point: Point) => void;
}) {
  const [mapOpen, setMapOpen] = useState(false);
  const { state, start, cancel } = useGps((fix) => {
    onPoint({ ...fix, source: "gps" });
  });
  const status = useRef<HTMLDivElement>(null);
  const searching = state === "searching";

  return (
    <div className="space-y-3">
      <div ref={status} role="status" className="space-y-2 empty:hidden">
        {point && (
          <p>
            <span className="block text-xl font-bold">
              {texts.spots.marked}
            </span>
            {howItIsKnown(point)}
          </p>
        )}
        {searching && (
          <p>{point ? texts.spots.improving : texts.spots.searching}</p>
        )}
        {!searching && (point?.accuracy_m ?? 0) > IMPRECISE_M && (
          <p>{texts.spots.imprecise}</p>
        )}
      </div>
      {(state === "denied" || state === "unavailable") && (
        <p role="alert" className="rounded-xl border-2 border-float p-4">
          {texts.spots[state]}
        </p>
      )}
      {!searching && (
        <button
          type="button"
          className="btn-outline w-full"
          onClick={() => {
            setMapOpen(false);
            start();
          }}
        >
          {point?.source === "gps"
            ? texts.spots.locateAgain
            : texts.spots.locate}
        </button>
      )}
      <button
        type="button"
        aria-expanded={mapOpen}
        className="btn-outline w-full"
        onClick={() => {
          setMapOpen(!mapOpen);
        }}
      >
        {mapOpen
          ? texts.spots.closeMap
          : point
            ? texts.spots.moveOnMap
            : texts.spots.onMap}
      </button>
      {mapOpen && (
        <PickerNearSpots
          point={point}
          onPick={(place) => {
            cancel();
            onPoint({ ...place, source: "pin", accuracy_m: null });
            setMapOpen(false);
            // The map was tall: without it, the page would end up further down.
            requestAnimationFrame(() => {
              status.current?.scrollIntoView({ block: "center" });
            });
          }}
        />
      )}
    </div>
  );
}

function howItIsKnown({ source, accuracy_m }: Point): string | null {
  if (source === "pin") return texts.spots.byHand;
  if (accuracy_m === null) return null;
  return texts.spots.accuracy(number.format(accuracy_m));
}

/** Opens around the last spot saved, which is usually in the same area. */
function PickerNearSpots({
  point,
  onPick,
}: {
  point: Point | null;
  onPick: (place: { lat: number; lng: number }) => void;
}) {
  const spots = useLiveQuery(() => listSpots(db));
  if (!spots) return null;
  const last = spots.reduce<Row<"spots"> | null>(
    (latest, spot) =>
      latest && latest.created_at > spot.created_at ? latest : spot,
    null,
  );
  return <PointPicker start={point} near={last} onPick={onPick} />;
}
