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

/** The calendar day that many days later, or earlier if negative. */
function addDays(day: string, days: number): string {
  return new Date(Date.parse(`${day}T00:00:00Z`) + days * DAY_MS)
    .toISOString()
    .slice(0, 10);
}

/**
 * The first moment at or after the start when clocks in Chile show that time.
 * "01:15" on a trip that started at 21:30 is the next day, as in night fishing.
 */
export function timeDuringTrip(startedAt: Date, time: string): Date {
  const day = chileanDay(startedAt);
  return chileanInstant(
    time < chileanTime(startedAt) ? addDays(day, 1) : day,
    time,
  );
}

/** A trip's start and end, out of what the form asks. */
export function tripTimes(
  day: string,
  start: string,
  end: string | null,
): { started_at: string; ended_at: string | null } {
  const startedAt = chileanInstant(day, start);
  return {
    started_at: startedAt.toISOString(),
    ended_at: end && timeDuringTrip(startedAt, end).toISOString(),
  };
}

/** Same time of day, moved by as many days as the trip moved. */
export function moveWithTrip(instant: Date, from: Date, to: Date): Date {
  const days =
    (Date.parse(chileanDay(to)) - Date.parse(chileanDay(from))) / DAY_MS;
  return days === 0
    ? instant
    : chileanInstant(addDays(chileanDay(instant), days), chileanTime(instant));
}
