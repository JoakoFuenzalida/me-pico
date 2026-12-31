import { z } from "zod";

// Field names match the cloud tables, so a row travels as it is. See docs/data-model.md.

const text = z.string().trim();
const name = text.min(1);
const instant = z.iso.datetime();
const id = z.uuid();
const positive = z.number().positive();
const measureSource = z.enum(["measured", "estimated"]);

/** Every stored length or weight says where it came from. */
export type MeasureSource = z.infer<typeof measureSource>;

const base = z.object({
  id,
  created_at: instant,
  edited_at: instant,
  deleted_at: instant.nullable(),
});

const spotKind = z.enum([
  "pier",
  "rocks",
  "beach",
  "river",
  "lagoon",
  "reservoir",
  "boat",
]);

export type SpotKind = z.infer<typeof spotKind>;

const spots = base.extend({
  name,
  kind: spotKind.nullable(),
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
  source: z.enum(["gps", "pin"]),
  /** How far off the GPS could be. Null for a pin. */
  accuracy_m: positive.nullable(),
  notes: text,
});

const trips = base
  .extend({
    /** Null until the person places it: logging comes first. */
    spot_id: id.nullable(),
    setup_id: id.nullable(),
    code: name,
    started_at: instant,
    ended_at: instant.nullable(),
    technique: text,
    had_bite: z.boolean(),
    notes: text,
  })
  .refine(
    (trip) =>
      !trip.ended_at ||
      Date.parse(trip.ended_at) >= Date.parse(trip.started_at),
    {
      path: ["ended_at"],
      error: "ends_before_start",
    },
  );

const catches = base
  .extend({
    trip_id: id,
    species_id: name.nullable(),
    /** For a fish the catalog does not have. */
    species_other: name.nullable(),
    quantity: z.int().min(1),
    caught_at: instant,
    length_cm: positive.nullable(),
    length_source: measureSource.nullable(),
    weight_g: positive.nullable(),
    weight_source: measureSource.nullable(),
    setup_id: id.nullable(),
    lure_id: id.nullable(),
    /** Total cast weight, such as jighead plus soft bait. */
    rig_weight_g: positive.nullable(),
    released: z.boolean(),
    notes: text,
  })
  .refine(
    (fish) => (fish.species_id === null) !== (fish.species_other === null),
    {
      path: ["species_id"],
      error: "needs_one_species",
    },
  )
  .refine(
    (fish) => (fish.length_cm === null) === (fish.length_source === null),
    {
      path: ["length_source"],
      error: "needs_source",
    },
  )
  .refine(
    (fish) => (fish.weight_g === null) === (fish.weight_source === null),
    {
      path: ["weight_source"],
      error: "needs_source",
    },
  );

const photos = base
  .extend({
    catch_id: id.nullable(),
    spot_id: id.nullable(),
    original_name: name,
    uploaded_at: instant.nullable(),
  })
  .refine((photo) => (photo.catch_id === null) !== (photo.spot_id === null), {
    path: ["catch_id"],
    error: "needs_one_subject",
  });

const setups = base.extend({
  name,
  rod_id: id.nullable(),
  reel_id: id.nullable(),
  line_id: id.nullable(),
  leader_id: id.nullable(),
  archived_at: instant.nullable(),
});

// Any gear figure may be unknown. The checks answer "I can't tell", never "it's fine".

const lineMaterial = z.enum(["braid", "mono", "fluorocarbon"]);
const lureKind = z.enum([
  "soft",
  "jighead",
  "jig",
  "minnow",
  "spinner",
  "other",
]);

export type LineMaterial = z.infer<typeof lineMaterial>;
export type LureKind = z.infer<typeof lureKind>;

const gear_rods = base
  .extend({
    name,
    length_cm: positive.nullable(),
    lure_min_g: positive.nullable(),
    lure_max_g: positive.nullable(),
    notes: text,
  })
  .refine(
    (rod) =>
      rod.lure_min_g === null ||
      rod.lure_max_g === null ||
      rod.lure_min_g <= rod.lure_max_g,
    { path: ["lure_max_g"], error: "max_below_min" },
  );

const gear_reels = base.extend({
  name,
  size: positive.nullable(),
  gear_ratio: text.nullable(),
  max_drag_kg: positive.nullable(),
  notes: text,
});

const gear_lines = base.extend({
  name,
  role: z.enum(["main", "leader"]),
  material: lineMaterial.nullable(),
  diameter_mm: positive.nullable(),
  pe_rating: positive.nullable(),
  /** What the package says. */
  rated_kg: positive.nullable(),
  /** What the person believes it really holds. */
  trusted_kg: positive.nullable(),
  notes: text,
});

const gear_lures = base.extend({
  name,
  kind: lureKind.nullable(),
  brand: text.nullable(),
  weight_g: positive.nullable(),
  length_cm: positive.nullable(),
  color: text.nullable(),
  notes: text,
});

/** In upload order: no row travels before what it points to. */
export const recordSchemas = {
  gear_rods,
  gear_reels,
  gear_lines,
  gear_lures,
  setups,
  spots,
  trips,
  catches,
  photos,
};

export type RecordSchemas = typeof recordSchemas;
export type TableName = keyof RecordSchemas;
export type Row<T extends TableName> = z.infer<RecordSchemas[T]>;

/** Written by the database layer, never by a screen. */
export type ManagedField = keyof z.infer<typeof base>;
export type Draft<T extends TableName> = Omit<Row<T>, ManagedField>;
