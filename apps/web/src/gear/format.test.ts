import type { Row } from "@me-pico/domain";
import { expect, test } from "vitest";
import { describeLine, describeRod } from "./format";

const managed = {
  id: "7f1f3f0e-6a53-4a4e-9f3b-6a1f2f0c9d11",
  created_at: "2027-01-05T11:00:00.000Z",
  edited_at: "2027-01-05T11:00:00.000Z",
  deleted_at: null,
  notes: "",
};
const rod: Row<"gear_rods"> = {
  ...managed,
  name: "Caña inventada",
  length_cm: null,
  lure_min_g: null,
  lure_max_g: null,
};
const line: Row<"gear_lines"> = {
  ...managed,
  name: "Línea inventada",
  role: "main",
  material: null,
  diameter_mm: null,
  pe_rating: null,
  rated_kg: null,
  trusted_kg: null,
};

test("a rod shows its range, or what is missing from it", () => {
  expect(describeRod({ ...rod, length_cm: 270, lure_max_g: 35 })).toBe(
    "270 cm, hasta 35 g",
  );
  expect(describeRod({ ...rod, lure_min_g: 0.4, lure_max_g: 7 })).toBe(
    "0,4 a 7 g",
  );
  expect(describeRod({ ...rod, lure_min_g: 5 })).toBe(
    "desde 5 g, falta el máximo",
  );
  expect(describeRod(rod)).toBe("falta el rango de señuelo");
});

test("a line shows the strength its owner trusts, next to the package's", () => {
  expect(
    describeLine({
      ...line,
      material: "braid",
      diameter_mm: 0.18,
      rated_kg: 12,
    }),
  ).toBe("Multifilamento, 0,18 mm, 12 kg");
  expect(describeLine({ ...line, rated_kg: 12, trusted_kg: 9 })).toBe(
    "le crees 9 kg de los 12 del envase",
  );
  expect(describeLine(line)).toBe("falta la resistencia");
});
