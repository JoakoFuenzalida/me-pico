import { beforeAll, expect, test } from "vitest";
import { addPerson, stranger, type Person } from "./cloud";

const picture = new Blob(["not really a photo"], { type: "image/webp" });
const bucket = ({ cloud }: Pick<Person, "cloud">) =>
  cloud.storage.from("photos");

let ana: Person;
let beto: Person;
let path: string;

beforeAll(async () => {
  [ana, beto] = await Promise.all([addPerson(), addPerson()]);
  path = `${ana.id}/${crypto.randomUUID()}.webp`;
  const { error } = await bucket(ana).upload(path, picture);
  if (error) throw error;
});

test("the owner opens it", async () => {
  const { data } = await bucket(ana).download(path);
  expect(await data?.text()).toBe("not really a photo");
});

test("another person cannot open, list or get a link to it", async () => {
  expect((await bucket(beto).download(path)).error).not.toBeNull();
  expect((await bucket(beto).list(ana.id)).data).toEqual([]);
  expect((await bucket(beto).createSignedUrl(path, 60)).error).not.toBeNull();
});

test("another person cannot replace, move or delete it, or add to the folder", async () => {
  const photos = bucket(beto);
  const upsert = await photos.upload(path, picture, { upsert: true });
  expect(upsert.error).not.toBeNull();
  const added = await photos.upload(`${ana.id}/otra.webp`, picture);
  expect(added.error).not.toBeNull();
  const moved = await photos.move(path, `${beto.id}/robada.webp`);
  expect(moved.error).not.toBeNull();
  await photos.remove([path]);
  expect((await bucket(ana).download(path)).error).toBeNull();
});

test("without an account it cannot be opened, not even with its address", async () => {
  const cloud = stranger();
  expect((await bucket({ cloud }).download(path)).error).not.toBeNull();
  const { publicUrl } = bucket({ cloud }).getPublicUrl(path).data;
  expect((await fetch(publicUrl)).ok).toBe(false);
});

test("only pictures go in", async () => {
  const { error } = await bucket(ana).upload(
    `${ana.id}/nota.txt`,
    new Blob(["hola"], { type: "text/plain" }),
  );
  expect(error).not.toBeNull();
});
