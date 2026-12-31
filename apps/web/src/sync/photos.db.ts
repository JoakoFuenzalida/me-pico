import type { Draft } from "@me-pico/domain";
import { beforeEach, expect, test } from "vitest";
import { addPerson, type Person } from "../../../../supabase/tests/cloud";
import { addSpotPhoto, deletePhoto } from "../db/photos";
import { listNotInCloud } from "../db/notInCloud";
import { create } from "../db/write";
import { download } from "./download";
import { downloadPhoto, hasPhotosToSend, syncPhotos } from "./photos";
import {
  answerLost,
  neverLeaves,
  openPhone,
  type TestPhone,
} from "./testPhone";
import { upload } from "./upload";

const spot: Draft<"spots"> = {
  name: "Roca inventada",
  kind: "rocks",
  lat: -30.1,
  lng: -75.6,
  source: "pin",
  accuracy_m: null,
  notes: "",
};
const blob = new Blob(["una foto"], { type: "image/webp" });

let ana: Person;
let mine: TestPhone;
let other: TestPhone;

beforeEach(async () => {
  ana = await addPerson();
  [mine, other] = await Promise.all([openPhone(ana), openPhone(ana)]);
});

/** A whole round, as when the app opens, and what it leaves pending. */
async function sync({ db, cloud }: TestPhone) {
  expect(await upload(db, cloud)).toBe("done");
  expect(await download(db, cloud)).toBe("done");
  expect(await syncPhotos(db, cloud)).toBe("done");
  expect(await upload(db, cloud)).toBe("done");
}

async function addPhoto({ db }: TestPhone, picture = blob): Promise<string> {
  const { id } = await create(db, "spots", spot);
  await addSpotPhoto(db, id, { name: "foto.jpg", blob: picture });
  const photo = await db.photos.where({ spot_id: id }).first();
  return photo?.id ?? "";
}

const inCloud = async () =>
  (await ana.cloud.storage.from("photos").list(ana.id)).data?.map(
    ({ name }) => name,
  );

test("a photo reaches the other phone when someone looks at it", async () => {
  const id = await addPhoto(mine);
  expect(await listNotInCloud(mine.db)).toHaveLength(2);
  await sync(mine);
  expect(await listNotInCloud(mine.db)).toHaveLength(0);
  expect(await inCloud()).toEqual([id]);

  await sync(other);
  expect(await other.db.photo_files.count()).toBe(0);
  expect(await downloadPhoto(other.db, other.cloud, id)).toBe(true);
  const file = await other.db.photo_files.get(id);
  expect(await file?.blob.text()).toBe("una foto");
});

test("another person cannot bring it, not even knowing its id", async () => {
  const id = await addPhoto(mine);
  await sync(mine);
  const beto = await openPhone(await addPerson());
  await beto.db.photos.bulkPut(await mine.db.photos.toArray());
  expect(await downloadPhoto(beto.db, beto.cloud, id)).toBe(false);
  const path = `${ana.id}/${id}`;
  const { data } = await beto.cloud.storage.from("photos").download(path);
  expect(data).toBeNull();
});

test("cut while sending it, it stays here and goes later", async () => {
  const id = await addPhoto(mine);
  const { db, cloud } = mine;
  await upload(db, cloud);
  for (const failure of [answerLost, neverLeaves]) {
    mine.network = [failure];
    expect(await syncPhotos(db, cloud)).toBe("retry");
    expect(await listNotInCloud(db)).toHaveLength(1);
  }
  await sync(mine);
  expect(await inCloud()).toEqual([id]);
  expect(await listNotInCloud(db)).toHaveLength(0);
});

test("deleting it, in either phone, also takes it out of the cloud", async () => {
  const id = await addPhoto(mine);
  await sync(mine);
  await sync(other);
  await deletePhoto(other.db, id);
  await sync(other);
  expect(await inCloud()).toEqual([]);
  await sync(mine);
  expect(await mine.db.photo_files.count()).toBe(0);
});

test("one deleted in another phone before it went up does not come back", async () => {
  const id = await addPhoto(mine);
  await upload(mine.db, mine.cloud);
  await sync(other);
  await deletePhoto(other.db, id);
  await sync(other);

  await sync(mine);
  await sync(other);
  for (const { db } of [mine, other])
    expect((await db.photos.get(id))?.deleted_at).not.toBeNull();
  expect(await inCloud()).toEqual([]);
});

test("deleted while it is being sent, it does not stay in the cloud", async () => {
  const id = await addPhoto(mine);
  await upload(mine.db, mine.cloud);
  mine.network = [
    async (send) => {
      const answer = await send();
      await deletePhoto(mine.db, id);
      return answer;
    },
  ];
  await syncPhotos(mine.db, mine.cloud);
  await sync(mine);
  expect(await inCloud()).toEqual([]);
  expect((await mine.db.photos.get(id))?.deleted_at).not.toBeNull();
});

test("one the cloud turns down says so, and does not hold the others", async () => {
  const bad = await addPhoto(mine, new Blob(["x"], { type: "text/plain" }));
  const good = await addPhoto(mine);
  await sync(mine);
  expect(await inCloud()).toEqual([good]);
  expect((await mine.db.photo_files.get(bad))?.error).toBeTruthy();
  expect(await hasPhotosToSend(mine.db)).toBe(false);
  expect(await listNotInCloud(mine.db)).toHaveLength(1);
});
