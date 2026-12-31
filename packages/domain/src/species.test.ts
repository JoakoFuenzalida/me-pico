import { expect, test } from "vitest";
import { speciesCatalog } from "./species";

test("every species has its own id and name", () => {
  const ids = speciesCatalog.map((species) => species.id);
  const names = speciesCatalog.map((species) => species.common_name);
  expect(new Set(ids).size).toBe(ids.length);
  expect(new Set(names).size).toBe(names.length);
  for (const id of ids) expect(id).toMatch(/^[a-z]+(-[a-z]+)*$/);
});

test("a scientific name always says where and when it was checked", () => {
  for (const species of speciesCatalog) {
    const known = species.scientific_name !== null;
    expect(species.source_url !== null, species.id).toBe(known);
    expect(species.checked_on !== null, species.id).toBe(known);
  }
});
