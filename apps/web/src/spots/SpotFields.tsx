import type { Draft, Row, SpotKind } from "@me-pico/domain";
import { Choices } from "../Choices";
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
      <GpsField point={point} onPoint={onPoint} />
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

function GpsField({
  point,
  onPoint,
}: {
  point: Point | null;
  onPoint: (point: Point) => void;
}) {
  const { state, start } = useGps((fix) => {
    onPoint({ ...fix, source: "gps" });
  });
  const searching = state === "searching";
  const accuracy = point?.accuracy_m ?? null;

  return (
    <div>
      <div role="status">
        {point && (
          <p className="mb-2">
            <span className="block text-xl font-bold">
              {texts.spots.marked}
            </span>
            {accuracy !== null && texts.spots.accuracy(number.format(accuracy))}
          </p>
        )}
        {searching && (
          <p className="mb-2">
            {point ? texts.spots.improving : texts.spots.searching}
          </p>
        )}
        {!searching && accuracy !== null && accuracy > IMPRECISE_M && (
          <p className="mb-2">{texts.spots.imprecise}</p>
        )}
      </div>
      {(state === "denied" || state === "unavailable") && (
        <p role="alert" className="mb-2 rounded-xl border-2 border-float p-4">
          {texts.spots[state]}
        </p>
      )}
      {!searching && (
        <button type="button" className="btn-outline w-full" onClick={start}>
          {point ? texts.spots.locateAgain : texts.spots.locate}
        </button>
      )}
    </div>
  );
}
