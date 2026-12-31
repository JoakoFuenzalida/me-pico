import {
  chileanTime,
  FICHA_FIELDS,
  type FichaField,
  type Row,
} from "@me-pico/domain";
import type { LocalDatabase } from "../db/database";
import { findTripWithCatches, listTrips } from "../db/trips";
import { texts } from "../texts";
import { fichaValues } from "../trips/format";

/** For a spreadsheet: a line per catch, or per trip without any, from the oldest. */
export async function tripsSheet(
  db: LocalDatabase,
  picturePath: (photo: Row<"photos">) => string,
): Promise<string> {
  const { fields } = texts.ficha;
  const { columns } = texts.backup;
  const columnNames = Object.keys(columns) as (keyof typeof columns)[];
  const lines = [
    [
      ...FICHA_FIELDS.map((field) => fields[field]),
      ...columnNames.map((name) => columns[name]),
    ],
  ];

  for (const { id } of (await listTrips(db)).reverse()) {
    const found = await findTripWithCatches(db, id);
    if (!found) continue;
    const { trip, catches, photos, spot, gear } = found;
    for (const fish of catches.length > 0 ? catches : [null]) {
      const photo = photos.get(fish?.id ?? "");
      const ficha: Partial<Record<FichaField, string>> = {
        ...fichaValues(trip, fish, photo, spot, gear),
        ...(photo && { photo: picturePath(photo) }),
      };
      // The figures again, alone, to be able to add them up.
      const more: Record<(typeof columnNames)[number], string> = {
        start: chileanTime(new Date(trip.started_at)),
        end: trip.ended_at ? chileanTime(new Date(trip.ended_at)) : "",
        bite: trip.had_bite ? texts.form.yes : texts.form.no,
        technique: trip.technique,
        tripNotes: fish ? trip.notes : "",
        quantity: figure(fish?.quantity),
        length: figure(fish?.length_cm),
        weight: figure(fish?.weight_g),
      };
      lines.push([
        ...FICHA_FIELDS.map((field) => ficha[field] ?? ""),
        ...columnNames.map((name) => more[name]),
      ]);
    }
  }
  // As a spreadsheet set to Chile expects it: semicolons, comma for decimals, and the mark
  // at the start that tells it to read the accents.
  return `\uFEFF${lines.map((line) => line.map(cell).join(";")).join("\r\n")}\r\n`;
}

const figure = (value: number | null | undefined) =>
  value?.toString().replace(".", ",") ?? "";

const cell = (text: string) =>
  /[";\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
