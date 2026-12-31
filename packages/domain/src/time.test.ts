import { expect, test } from "vitest";
import { chileanDay, chileanInstant, chileanTime, tripTimes } from "./time";

test("reads the clock in Chile, in summer (UTC-3) and winter (UTC-4)", () => {
  expect(chileanInstant("2027-01-05", "22:30").toISOString()).toBe(
    "2027-01-06T01:30:00.000Z",
  );
  expect(chileanInstant("2027-07-10", "00:00").toISOString()).toBe(
    "2027-07-10T04:00:00.000Z",
  );
});

test("day and time survive the round trip, also around the clock changes", () => {
  for (const day of ["2027-04-03", "2027-04-04", "2027-09-04", "2027-09-05"]) {
    for (const time of ["01:00", "03:30", "12:00", "22:59"]) {
      const instant = chileanInstant(day, time);
      expect([chileanDay(instant), chileanTime(instant)]).toEqual([day, time]);
    }
  }
});

test("a trip that ends past midnight ends the next day", () => {
  expect(tripTimes("2027-01-31", "21:00", "02:00")).toEqual({
    started_at: "2027-02-01T00:00:00.000Z",
    ended_at: "2027-02-01T05:00:00.000Z",
  });
  expect(tripTimes("2027-01-31", "08:00", "11:00").ended_at).toBe(
    "2027-01-31T14:00:00.000Z",
  );
  expect(tripTimes("2027-01-31", "08:00", null).ended_at).toBeNull();
});
