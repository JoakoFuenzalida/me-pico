import { expect, test } from "vitest";
import { recordSchemas, type Row } from "./records";

const managed = {
  id: "3f0c2a52-6a53-4d0e-9d0b-0d5a3c1f7a11",
  created_at: "2027-01-05T12:00:00.000Z",
  edited_at: "2027-01-05T12:00:00.000Z",
  deleted_at: null,
};

const fish: Row<"catches"> = {
  ...managed,
  trip_id: "7d1f6f0e-52a4-4a56-8f5e-0a4f4a1c2b33",
  species_id: "trachurus-murphyi",
  species_other: null,
  quantity: 1,
  caught_at: "2027-01-05T12:30:00.000Z",
  length_cm: null,
  length_source: null,
  weight_g: null,
  weight_source: null,
  setup_id: null,
  lure_id: null,
  rig_weight_g: null,
  released: true,
  notes: "",
};

const problems = (changes: Partial<Row<"catches">>) =>
  recordSchemas.catches
    .safeParse({ ...fish, ...changes })
    .error?.issues.map((i) => i.path[0]);

test("a catch needs no measurements", () => {
  expect(problems({})).toBeUndefined();
});

test("a measurement without its source is rejected, and so is a source alone", () => {
  expect(problems({ length_cm: 31 })).toEqual(["length_source"]);
  expect(problems({ weight_source: "measured" })).toEqual(["weight_source"]);
  expect(
    problems({ length_cm: 31, length_source: "estimated" }),
  ).toBeUndefined();
});

test("a fish outside the catalog is accepted by name", () => {
  expect(
    problems({ species_id: null, species_other: "Pez raro" }),
  ).toBeUndefined();
  expect(problems({ species_id: null })).toEqual(["species_id"]);
});

test("a trip cannot end before it starts", () => {
  const trip: Row<"trips"> = {
    ...managed,
    spot_id: null,
    setup_id: null,
    code: "2027-01-05-1",
    started_at: "2027-01-05T12:00:00.000Z",
    ended_at: "2027-01-05T11:00:00.000Z",
    technique: "",
    had_bite: false,
    notes: "",
  };
  expect(recordSchemas.trips.safeParse(trip).success).toBe(false);
  expect(
    recordSchemas.trips.safeParse({ ...trip, ended_at: null }).success,
  ).toBe(true);
});
