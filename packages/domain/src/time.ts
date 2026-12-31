const DAY_MS = 86_400_000;

// Swedish writes dates as YYYY-MM-DD and times as HH:MM:SS.
const localClock = new Intl.DateTimeFormat("sv-SE", {
  timeZone: "America/Santiago",
  dateStyle: "short",
  timeStyle: "medium",
});

/** Calendar day in Chile, as YYYY-MM-DD. "Same day" rules always use this one. */
export function chileanDay(instant: Date): string {
  return localClock.format(instant).slice(0, 10);
}

/** Time of day in Chile, as HH:MM. */
export function chileanTime(instant: Date): string {
  return localClock.format(instant).slice(11, 16);
}

/** The instant when clocks in Chile show that day and time, in summer or winter. */
export function chileanInstant(day: string, time: string): Date {
  const wall = Date.parse(`${day}T${time}:00Z`);
  let instant = wall;
  // The second pass matters when the clock changes between the guess and the answer.
  for (let pass = 0; pass < 2; pass++) {
    const shown = Date.parse(
      `${localClock.format(instant).replace(" ", "T")}Z`,
    );
    instant += wall - shown;
  }
  return new Date(instant);
}

/** A trip's start and end. An end before the start means the next day, as in night fishing. */
export function tripTimes(
  day: string,
  start: string,
  end: string | null,
): { started_at: string; ended_at: string | null } {
  const nextDay = new Date(Date.parse(`${day}T00:00:00Z`) + DAY_MS)
    .toISOString()
    .slice(0, 10);
  return {
    started_at: chileanInstant(day, start).toISOString(),
    ended_at:
      end && chileanInstant(end < start ? nextDay : day, end).toISOString(),
  };
}
