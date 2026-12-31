export interface Results {
  trips: number;
  withBite: number;
  withCatch: number;
}

/** How trips went. Every one counts, also those that brought nothing. */
export function countResults(
  trips: { had_bite: boolean; catches: number }[],
): Results {
  return {
    trips: trips.length,
    withBite: trips.filter((trip) => trip.had_bite || trip.catches > 0).length,
    withCatch: trips.filter((trip) => trip.catches > 0).length,
  };
}
