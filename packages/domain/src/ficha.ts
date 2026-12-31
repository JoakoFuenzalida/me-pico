import { chileanDay } from "./time";

/** The logbook page, one per catch, in the fixed order of docs/data-model.md. */
export const FICHA_FIELDS = [
  "code",
  "when",
  "place",
  "caught",
  "species",
  "size",
  "setup",
  "lure",
  "released",
  "photo",
  "notes",
] as const;

export type FichaField = (typeof FICHA_FIELDS)[number];

/** Logbook id: YYYY-MM-DD-number, where number is the trip's order within that day. */
export function fichaCode(startedAt: Date, tripNumber: number): string {
  return `${chileanDay(startedAt)}-${tripNumber.toString()}`;
}

/** The next free code for that day. Pass deleted trips too, so a number is not reused. */
export function nextFichaCode(
  startedAt: Date,
  takenCodes: readonly string[],
): string {
  const prefix = `${chileanDay(startedAt)}-`;
  const numbers = takenCodes
    .filter((code) => code.startsWith(prefix))
    .map((code) => Number(code.slice(prefix.length)));
  return fichaCode(startedAt, Math.max(0, ...numbers) + 1);
}
