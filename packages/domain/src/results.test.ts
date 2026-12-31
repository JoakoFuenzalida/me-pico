import { expect, test } from "vitest";
import { countResults } from "./results";

test("counts trips without a catch, and a catch as a bite", () => {
  expect(
    countResults([
      { had_bite: false, catches: 0 },
      { had_bite: true, catches: 0 },
      { had_bite: true, catches: 3 },
      { had_bite: false, catches: 1 },
    ]),
  ).toEqual({ trips: 4, withBite: 3, withCatch: 2 });
  expect(countResults([])).toEqual({ trips: 0, withBite: 0, withCatch: 0 });
});
