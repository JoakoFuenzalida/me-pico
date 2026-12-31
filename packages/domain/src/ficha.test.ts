import { expect, test } from "vitest";
import { fichaCode, nextFichaCode } from "./ficha";

test("uses the day in Chile, not the UTC day", () => {
  // 22:30 in summer time (UTC-3): already the next day in UTC.
  expect(fichaCode(new Date("2027-01-06T01:30:00Z"), 1)).toBe("2027-01-05-1");
});

test("follows the switch to winter time (UTC-4)", () => {
  expect(fichaCode(new Date("2027-07-10T03:30:00Z"), 2)).toBe("2027-07-09-2");
  expect(fichaCode(new Date("2027-07-10T04:00:00Z"), 1)).toBe("2027-07-10-1");
});

test("numbers the trips of a day, and never reuses a number", () => {
  const start = new Date("2027-01-05T12:00:00Z");
  expect(nextFichaCode(start, [])).toBe("2027-01-05-1");
  expect(
    nextFichaCode(start, ["2027-01-05-10", "2027-01-05-2", "2027-01-04-30"]),
  ).toBe("2027-01-05-11");
});
