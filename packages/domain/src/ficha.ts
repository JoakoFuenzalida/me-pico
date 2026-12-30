const localDate = new Intl.DateTimeFormat("sv-SE", {
  timeZone: "America/Santiago",
  dateStyle: "short",
});

/** Calendar day in Chile, as YYYY-MM-DD. "Same day" rules always use this one. */
export function chileanDay(instant: Date): string {
  return localDate.format(instant);
}

/** Logbook id: YYYY-MM-DD-number, where number is the trip's order within that day. */
export function fichaCode(startedAt: Date, tripNumber: number): string {
  return `${chileanDay(startedAt)}-${tripNumber.toString()}`;
}
