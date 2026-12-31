import type { Row, TableName } from "../../packages/domain/src/index";

export type Rows = { [T in TableName]: Row<T> };

/** One valid row per table, each pointing to the others. All made up. */
export function sampleRows(): Rows {
  const base = () => ({
    id: crypto.randomUUID(),
    created_at: "2027-01-05T11:00:00.000Z",
    edited_at: "2027-01-05T11:00:00.000Z",
    deleted_at: null,
  });
  const line = {
    material: "braid" as const,
    diameter_mm: 0.18,
    pe_rating: null,
    rated_kg: 12,
    trusted_kg: 9.5,
    notes: "",
  };
  const gear_rods: Rows["gear_rods"] = {
    ...base(),
    name: "Caña inventada",
    length_cm: 270,
    lure_min_g: null,
    lure_max_g: 35,
    notes: "",
  };
  const gear_reels: Rows["gear_reels"] = {
    ...base(),
    name: "Carrete inventado",
    size: 4000,
    gear_ratio: "5.2:1",
    max_drag_kg: 8,
    notes: "",
  };
  const gear_lines: Rows["gear_lines"] = {
    ...base(),
    ...line,
    name: "Línea inventada",
    role: "main",
  };
  const gear_lures: Rows["gear_lures"] = {
    ...base(),
    name: "Señuelo inventado",
    kind: "jig",
    brand: null,
    weight_g: 20,
    length_cm: null,
    color: "azul",
    notes: "",
  };
  const setups: Rows["setups"] = {
    ...base(),
    name: "Playa",
    rod_id: gear_rods.id,
    reel_id: gear_reels.id,
    line_id: gear_lines.id,
    leader_id: null,
    archived_at: null,
  };
  const spots: Rows["spots"] = {
    ...base(),
    name: "Roca inventada",
    kind: "rocks",
    lat: -30.123456,
    lng: -75.654321,
    source: "gps",
    accuracy_m: 7.6,
    notes: "",
  };
  const trips: Rows["trips"] = {
    ...base(),
    spot_id: spots.id,
    setup_id: setups.id,
    code: "2027-01-05-1",
    started_at: "2027-01-05T11:00:00.000Z",
    ended_at: null,
    technique: "Spinning",
    had_bite: true,
    notes: "",
  };
  const catches: Rows["catches"] = {
    ...base(),
    trip_id: trips.id,
    species_id: "a-species-the-cloud-never-heard-of",
    species_other: null,
    quantity: 1,
    caught_at: "2027-01-05T11:30:00.000Z",
    length_cm: 32.5,
    length_source: "measured",
    weight_g: null,
    weight_source: null,
    setup_id: setups.id,
    lure_id: gear_lures.id,
    rig_weight_g: null,
    released: true,
    notes: "",
  };
  const photos: Rows["photos"] = {
    ...base(),
    catch_id: catches.id,
    spot_id: null,
    original_name: "foto.jpg",
    uploaded_at: null,
  };
  return {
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
}
