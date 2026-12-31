import { FICHA_FIELDS, type Row } from "@me-pico/domain";
import { texts } from "../texts";
import { fichaValues } from "./format";

/** The logbook page of a catch, or of a trip without any. */
export function Ficha({
  trip,
  fish,
}: {
  trip: Row<"trips">;
  fish: Row<"catches"> | null;
}) {
  const values = fichaValues(trip, fish);
  return (
    <dl className="space-y-3">
      {FICHA_FIELDS.map((field) => {
        const value = values[field];
        if (value === undefined) return null;
        return (
          <div key={field}>
            <dt className="text-base">{texts.ficha.fields[field]}</dt>
            <dd className="font-bold break-words whitespace-pre-line">
              {value || (
                <span className="font-normal italic">
                  {texts.ficha.unknown}
                </span>
              )}
            </dd>
          </div>
        );
      })}
    </dl>
  );
}
