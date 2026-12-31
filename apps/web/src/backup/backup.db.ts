import { beforeEach, expect, test } from "vitest";
import { addPerson, type Person } from "../../../../supabase/tests/cloud";
import { listNotInCloud } from "../db/notInCloud";
import { addSpotPhoto, deletePhoto } from "../db/photos";
import { create, remove, restore } from "../db/write";
import { download } from "../sync/download";
import { downloadMissing, syncPhotos } from "../sync/photos";
import { neverLeaves, openPhone, type TestPhone } from "../sync/testPhone";
import { upload } from "../sync/upload";
import { exportAll, openBackup } from "./file";

let ana: Person;
let mine: TestPhone;
let other: TestPhone;
let spotId: string;
let photoId: string;

/** One spot with its photo, already in the cloud and in both phones. */
beforeEach(async () => {
  ana = await addPerson();
  [mine, other] = await Promise.all([openPhone(ana), openPhone(ana)]);
  const spot = await create(mine.db, "spots", {
    name: "Roca inventada",
    kind: "rocks",
    lat: -30.1,
    lng: -75.6,
    source: "pin",
    accuracy_m: null,
    notes: "",
  });
  const blob = new Blob(["una foto"], { type: "image/webp" });
  await addSpotPhoto(mine.db, spot.id, { name: "foto.jpg", blob });
  spotId = spot.id;
  photoId = (await mine.db.photos.toCollection().first())?.id ?? "";
  await sync(mine);
  await sync(other);
});

async function sync({ db, cloud }: TestPhone) {
  expect(await upload(db, cloud)).toBe("done");
  expect(await download(db, cloud)).toBe("done");
  expect(await syncPhotos(db, cloud)).toBe("done");
  expect(await upload(db, cloud)).toBe("done");
}

async function exportFrom({ db }: TestPhone) {
  const opened = await openBackup((await exportAll(db)).blob);
  if (typeof opened === "string") throw new Error(opened);
  return opened;
}

test("what was deleted everywhere comes back everywhere, with its picture", async () => {
  const { backup, pictures } = await exportFrom(mine);
  await deletePhoto(other.db, photoId);
  await remove(other.db, "spots", spotId);
  await sync(other);
  await sync(mine);
  expect((await mine.db.spots.get(spotId))?.deleted_at).not.toBeNull();

  await restore(mine.db, backup, pictures);
  await sync(mine);
  expect(await listNotInCloud(mine.db)).toEqual([]);
  await sync(other);
  await downloadMissing(other.db, other.cloud);
  expect((await other.db.spots.get(spotId))?.deleted_at).toBeNull();
  const file = await other.db.photo_files.get(photoId);
  expect(await file?.blob.text()).toBe("una foto");
});

test("the pictures that are only in the cloud are brought for the backup", async () => {
  expect((await exportAll(other.db)).missing).toBe(1);
  other.network = [neverLeaves];
  await downloadMissing(other.db, other.cloud);
  expect((await exportAll(other.db)).missing).toBe(1);
  await downloadMissing(other.db, other.cloud);
  expect((await exportAll(other.db)).missing).toBe(0);
});

test("someone else's backup does not touch what is theirs in the cloud", async () => {
  const { backup, pictures } = await exportFrom(mine);
  const beto = await openPhone(await addPerson());
  await restore(beto.db, backup, pictures);
  await upload(beto.db, beto.cloud);
  const turnedDown = await listNotInCloud(beto.db);
  expect(turnedDown.map(({ error }) => Boolean(error))).toEqual([true, true]);
  const { data } = await ana.cloud.from("spots").select("name");
  expect(data).toEqual([{ name: "Roca inventada" }]);
});
