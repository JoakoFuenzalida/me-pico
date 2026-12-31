import "fake-indexeddb/auto";
import type { TableName } from "@me-pico/domain";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { createCatch, updateCatch, type CatchFields } from "../db/catches";
import { openDatabase, type LocalDatabase } from "../db/database";
import { addSpotPhoto, photosToUpload } from "../db/photos";
import {
  createTrip,
  deleteTrip,
  findTrip,
  findTripWithCatches,
  updateTrip,
  type TripFields,
} from "../db/trips";
import { create, restore } from "../db/write";
import { exportAll, openBackup, type OpenedBackup } from "./file";

let db: LocalDatabase;

beforeEach(() => {
  db = openDatabase(crypto.randomUUID());
});
afterEach(async () => {
  await db.delete();
});

const trip: TripFields = {
  spot_id: null,
  setup_id: null,
  started_at: "2027-01-05T11:00:00.000Z",
  ended_at: "2027-01-05T14:00:00.000Z",
  technique: "Ajing",
  had_bite: true,
  notes: "",
};
const jurel: CatchFields = {
  species_id: "jurel",
  species_other: null,
  quantity: 1,
  caught_at: "2027-01-05T12:30:00.000Z",
  length_cm: 32.5,
  length_source: "measured",
  weight_g: null,
  weight_source: null,
  setup_id: null,
  lure_id: null,
  rig_weight_g: null,
  released: true,
  notes: 'Dijo "ojo"; y saltó',
};
const picture = (text: string) => ({
  name: `${text}.jpg`,
  blob: new Blob([`pixels of ${text}`], { type: "image/webp" }),
});

async function logEverything() {
  const spot = await create(db, "spots", {
    name: "Muelle inventado",
    kind: "pier",
    lat: -30,
    lng: -72,
    source: "pin",
    accuracy_m: null,
    notes: "",
  });
  await addSpotPhoto(db, spot.id, picture("spot"));
  const first = await createTrip(db, { ...trip, spot_id: spot.id });
  const fish = await createCatch(db, first.id, jurel, picture("jurel"));
  const gone = await createTrip(db, trip);
  await deleteTrip(db, gone.id);
  const empty = await createTrip(db, {
    ...trip,
    started_at: "2027-01-05T13:00:00.000Z",
    had_bite: false,
  });
  return { spot, trip: first, fish, gone, empty };
}

async function exported(): Promise<OpenedBackup> {
  const opened = await openBackup((await exportAll(db)).blob);
  if (typeof opened === "string") throw new Error(opened);
  return opened;
}

async function everything() {
  const rows = await Promise.all(
    db.tables
      .filter(({ name }) => !["pending", "photo_files"].includes(name))
      .map(async (table) => [table.name, await table.toArray()]),
  );
  const files = await db.photo_files.toArray();
  const pictures = await Promise.all(
    files.map(async ({ id, blob }) => [id, blob.type, await blob.text()]),
  );
  return { rows, pictures };
}

const wipe = () => Promise.all(db.tables.map((table) => table.clear()));

test("export, erase and import leaves everything the same, and to be uploaded", async () => {
  await logEverything();
  const before = await everything();
  const backup = await exported();
  await wipe();

  expect(await restore(db, backup.backup, backup.pictures)).toBe(7);
  expect(await everything()).toEqual(before);
  expect(await db.pending.count()).toBe(7);

  // Again: nothing to do.
  await db.pending.clear();
  expect(await restore(db, backup.backup, backup.pictures)).toBe(0);
  expect(await everything()).toEqual(before);
  expect(await db.pending.count()).toBe(0);
});

test("what was edited later stays, and what was deleted later comes back", async () => {
  const { trip: deleted, fish, empty, gone } = await logEverything();
  const { backup, pictures } = await exported();
  await updateTrip(db, empty.id, { ...trip, notes: "Más nueva" });
  await deleteTrip(db, deleted.id);
  const tombstone = await db.trips.get(deleted.id);

  await restore(db, backup, pictures);

  expect((await findTrip(db, empty.id))?.notes).toBe("Más nueva");
  expect(await findTrip(db, gone.id)).toBeNull();
  const back = await findTripWithCatches(db, deleted.id);
  expect(back?.catches.map(({ id }) => id)).toEqual([fish.id]);
  const photo = back?.photos.get(fish.id);
  expect(await db.photo_files.get(photo?.id ?? "")).toBeDefined();
  // Later than the deletion, or the cloud would not take it.
  expect((back?.trip.edited_at ?? "") > (tombstone?.edited_at ?? "")).toBe(
    true,
  );
});

test("a photo that was changed later is not doubled", async () => {
  const { fish } = await logEverything();
  const { backup, pictures } = await exported();
  await updateCatch(db, fish.id, jurel, picture("mejor"));
  await restore(db, backup, pictures);
  const alive = await db.photos
    .where({ catch_id: fish.id })
    .filter((photo) => !photo.deleted_at)
    .toArray();
  expect(alive.map((photo) => photo.original_name)).toEqual(["mejor.jpg"]);
  expect(await db.photo_files.count()).toBe(2);
});

test("pictures go up again, because the cloud may no longer have them", async () => {
  await logEverything();
  await db.photos.toCollection().modify({ uploaded_at: trip.started_at });
  const { backup, pictures } = await exported();
  await wipe();
  await restore(db, backup, pictures);
  expect(await photosToUpload(db)).toHaveLength(2);
});

test("a picture that is not in this phone is said, and its photo is not lost", async () => {
  await logEverything();
  const [photo] = await db.photos.toArray();
  await db.photos.toCollection().modify({ uploaded_at: trip.started_at });
  await db.photo_files.delete(photo?.id ?? "");
  const { blob, missing } = await exportAll(db);
  expect(missing).toBe(1);
  const { backup, pictures } = (await openBackup(blob)) as OpenedBackup;
  await wipe();
  await restore(db, backup, pictures);
  // Still in the cloud, to be brought from there.
  expect((await db.photos.get(photo?.id ?? ""))?.uploaded_at).toBe(
    trip.started_at,
  );
});

test("if something does not fit, nothing changes", async () => {
  await logEverything();
  const { backup, pictures } = await exported();
  await wipe();
  db.photo_files.hook("creating", () => {
    throw new Error("disk full");
  });
  await expect(restore(db, backup, pictures)).rejects.toThrow("disk full");
  const names = Object.keys(backup.tables) as TableName[];
  for (const table of [...names, "pending"])
    expect(await db.table(table).count()).toBe(0);
});

test("turns down a file that is something else, or is damaged", async () => {
  vi.spyOn(console, "error").mockImplementation(() => undefined);
  await logEverything();
  const { blob } = await exportAll(db);
  expect(await openBackup(new Blob(["hola"]))).toBe("not-a-backup");
  expect(await openBackup(blob.slice(0, blob.size / 2))).toBe("not-a-backup");
  const bytes = new Uint8Array(await blob.arrayBuffer());
  const text = new TextDecoder("latin1").decode(bytes);
  bytes[text.indexOf("pixels of jurel")] = 0;
  expect(await openBackup(new Blob([bytes]))).toBe("not-a-backup");
  vi.restoreAllMocks();
});

test("the spreadsheet has a line per catch, in the order of the logbook page", async () => {
  const { spot } = await logEverything();
  const text = new TextDecoder("utf-8", { ignoreBOM: true }).decode(
    await (await exportAll(db)).blob.arrayBuffer(),
  );
  const sheet = text.slice(text.indexOf("\uFEFF"));
  const [titles, withFish, without] = sheet.split("\r\n");
  expect(titles).toBe(
    "\uFEFFID;Fecha y hora;Lugar;Captura;Especie;Tamaño y peso;Caña, carrete, multi y líder;Señuelo;Devuelto;Foto;Notas;Inicio;Término;Pique;Técnica;Notas de la salida;Cantidad;Largo (cm);Peso (g)",
  );
  expect(withFish).toMatch(
    new RegExp(
      `^2027-01-05-1;05-01-2027, 09:30;${spot.name};Sí;Jurel;32,5 cm \\(medido\\);;;Sí;fotos/[-0-9a-f]+\\.webp;"Dijo ""ojo""; y saltó";08:00;11:00;Sí;Ajing;;1;32,5;$`,
    ),
  );
  expect(without).toBe(
    "2027-01-05-3;05-01-2027, 10:00;;No;;;;;;;;10:00;11:00;No;Ajing;;;;",
  );
});
