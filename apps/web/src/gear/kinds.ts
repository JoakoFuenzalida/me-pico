import type { Draft, Row } from "@me-pico/domain";
import type { GearSource, GearTable } from "../db/gear";
import { texts } from "../texts";
import {
  describeLine,
  describeLure,
  describeReel,
  describeRod,
} from "./format";

type Column<T extends GearTable> = T extends GearTable
  ? Exclude<keyof Draft<T>, "name" | "notes" | "role">
  : never;

/** One question of the form. Everything but the name can be left empty. */
export type GearField<T extends GearTable = GearTable> = {
  key: Column<T>;
  label: string;
  hint?: string;
} & (
  | { type: "text" | "number" }
  | { type: "choice"; options: Record<string, string> }
);

export interface GearKind<
  T extends GearTable = GearTable,
> extends GearSource<T> {
  /** Its part of the address: /equipo/canas */
  slug: string;
  texts: {
    title: string;
    add: string;
    newTitle: string;
    editTitle: string;
    delete: string;
    confirmDelete: string;
  };
  fields: GearField<T>[];
  /** What tells it apart in a list, and what is missing for the checks. */
  describe: (item: Row<T>) => string;
}

/** The screens treat every kind alike, so its table is forgotten here. */
function define<T extends GearTable>(kind: GearKind<T>): GearKind {
  return kind;
}

const { fields, materials } = texts.gear;

const strength: GearField<"gear_lines">[] = [
  { key: "rated_kg", type: "number", label: fields.rated },
  {
    key: "trusted_kg",
    type: "number",
    label: fields.trusted,
    hint: fields.trustedHint,
  },
];

export const gearKinds: GearKind[] = [
  define<"gear_rods">({
    slug: "canas",
    table: "gear_rods",
    texts: texts.gear.rods,
    fields: [
      { key: "length_cm", type: "number", label: fields.length },
      { key: "lure_min_g", type: "number", label: fields.lureMin },
      {
        key: "lure_max_g",
        type: "number",
        label: fields.lureMax,
        hint: fields.lureMaxHint,
      },
    ],
    describe: describeRod,
  }),
  define<"gear_reels">({
    slug: "carretes",
    table: "gear_reels",
    texts: texts.gear.reels,
    fields: [
      { key: "size", type: "number", label: fields.size },
      { key: "gear_ratio", type: "text", label: fields.gearRatio },
      { key: "max_drag_kg", type: "number", label: fields.maxDrag },
    ],
    describe: describeReel,
  }),
  define<"gear_lines">({
    slug: "lineas",
    table: "gear_lines",
    role: "main",
    texts: texts.gear.lines,
    fields: [
      {
        key: "material",
        type: "choice",
        label: fields.material,
        options: materials,
      },
      { key: "diameter_mm", type: "number", label: fields.diameter },
      { key: "pe_rating", type: "number", label: fields.pe },
      ...strength,
    ],
    describe: describeLine,
  }),
  define<"gear_lines">({
    slug: "lideres",
    table: "gear_lines",
    role: "leader",
    texts: texts.gear.leaders,
    fields: [
      {
        key: "material",
        type: "choice",
        label: fields.material,
        options: { mono: materials.mono, fluorocarbon: materials.fluorocarbon },
      },
      { key: "diameter_mm", type: "number", label: fields.diameter },
      ...strength,
    ],
    describe: describeLine,
  }),
  define<"gear_lures">({
    slug: "senuelos",
    table: "gear_lures",
    texts: texts.gear.lures,
    // In the order of the logbook: kind, brand, weight or length, color.
    fields: [
      {
        key: "kind",
        type: "choice",
        label: fields.kind,
        options: texts.gear.lureKinds,
      },
      { key: "brand", type: "text", label: fields.brand },
      { key: "weight_g", type: "number", label: fields.weight },
      { key: "length_cm", type: "number", label: fields.length },
      { key: "color", type: "text", label: fields.color },
    ],
    describe: describeLure,
  }),
];
