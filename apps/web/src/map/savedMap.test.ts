import "fake-indexeddb/auto";
import { countTiles } from "@me-pico/domain";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { openDatabase, type LocalDatabase } from "../db/database";
import { deleteMapZone, listMapZones } from "../db/mapZones";
import { MAP_STYLE_URL } from "./config";
import { loadFile, loadStyle, saveZone } from "./savedMap";

const HOST = "https://tiles.openfreemap.org";
const zone = {
  name: "Laguna inventada",
  bounds: { west: -75.1, east: -75, north: -30, south: -30.1 },
};
const signal = new AbortController().signal;

let db: LocalDatabase;
let version: string;
let requests: string[];
let answer: (url: string) => Response | Promise<Response>;

beforeEach(() => {
  db = openDatabase(crypto.randomUUID());
  version = "v1";
  requests = [];
  answer = provider;
  vi.stubGlobal("fetch", async (url: string) => {
    requests.push(url);
    // A turn, as a real network would take.
    await new Promise((resolve) => setTimeout(resolve));
    return answer(url);
  });
  vi.spyOn(console, "error").mockImplementation(() => undefined);
});
afterEach(async () => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  await db.delete();
});

/** A map provider, with the same kinds of files as the real one. */
function provider(url: string): Response {
  if (url === MAP_STYLE_URL)
    return Response.json({
      version: 8,
      sources: {
        roads: { type: "vector", url: `${HOST}/planet` },
        relief: {
          type: "raster",
          maxzoom: 6,
          tiles: [`${HOST}/relief/{z}/{x}/{y}.png`],
        },
      },
      sprite: `${HOST}/icons`,
      glyphs: `${HOST}/fonts/{fontstack}/{range}.pbf`,
      layers: [
        { id: "a", type: "symbol", layout: { "text-font": ["Noto Sans"] } },
        { id: "b", type: "symbol", layout: { "text-font": ["Noto Sans"] } },
      ],
    });
  if (url === `${HOST}/planet`)
    return Response.json({
      maxzoom: 14,
      attribution: "OpenStreetMap",
      tiles: [`${HOST}/planet/${version}/{z}/{x}/{y}.pbf`],
    });
  return new Response(url);
}

const noSignal = () => Promise.reject(new TypeError("Failed to fetch"));
const save = (portions: number[] = []) =>
  saveZone(db, zone, (portion) => portions.push(portion), signal);

/** What the map would ask for, with the style it was given. */
async function read(z: number, x: number, y: number): Promise<string> {
  const { sources } = await loadStyle(db, signal);
  const [url = ""] = (sources["roads"] as { tiles: string[] }).tiles;
  const at = { z, x, y };
  const full = url.replaceAll(/\{([zxy])\}/g, (_, axis: "z" | "x" | "y") =>
    at[axis].toString(),
  );
  return new TextDecoder().decode(await loadFile(db, full, signal));
}

test("keeps a zone with all it needs, four files at a time, and shows it without signal", async () => {
  let atOnce = 0;
  let most = 0;
  answer = async (url) => {
    most = Math.max(most, ++atOnce);
    await new Promise((resolve) => setTimeout(resolve));
    atOnce--;
    return provider(url);
  };
  const portions: number[] = [];
  expect(await save(portions)).toBeUndefined();
  expect(most).toBe(4);
  expect(portions.at(-1)).toBe(1);
  // Style and its index, four of icons, one of letters, and the tiles.
  const { bounds } = zone;
  expect(requests).toHaveLength(
    2 + 4 + 1 + countTiles(bounds, 0, 14) + countTiles(bounds, 0, 6),
  );
  expect((await listMapZones(db))[0]).toMatchObject(zone);

  answer = noSignal;
  expect(await read(0, 0, 0)).toBe(`${HOST}/planet/v1/0/0/0.pbf`);
  const letters = "saved://tiles.openfreemap.org/fonts/Noto Sans/0-255.pbf";
  expect(await loadFile(db, letters, signal)).toBeDefined();
  // Somewhere else, it is not there.
  await expect(read(14, 0, 0)).rejects.toThrow();
});

test("the provider updates its map: what is kept is still found, and the rest comes new", async () => {
  await save();
  version = "v2";
  expect(await read(0, 0, 0)).toBe(`${HOST}/planet/v1/0/0/0.pbf`);
  expect(await read(14, 0, 0)).toBe(`${HOST}/planet/v2/14/0/0.pbf`);
});

test("a file that fails once is asked for again. If it keeps failing, nothing is kept", async () => {
  let failures = 2;
  answer = (url) =>
    url.endsWith("/0/0/0.png") && failures-- > 0
      ? new Response("", { status: 503 })
      : provider(url);
  expect(await save()).toBeUndefined();

  answer = (url) => (url.endsWith("/0/0/0.png") ? noSignal() : provider(url));
  expect(await save()).toBe("unreachable");
  expect(await db.map_zones.count()).toBe(1);
});

test("stops at the 50 MB the provider allows", async () => {
  answer = (url) =>
    url.endsWith(".pbf")
      ? new Response(new Uint8Array(20 * 1024 * 1024))
      : provider(url);
  expect(await save()).toBe("too-heavy");
  expect(await db.map_files.count()).toBe(0);
});

test("deleting a zone leaves what another one uses", async () => {
  await save();
  const files = await db.map_files.count();
  await save();
  expect(await db.map_files.count()).toBe(files);
  const [first, second] = await listMapZones(db);
  await deleteMapZone(db, first?.id ?? "");
  expect(await db.map_files.count()).toBe(files);
  await deleteMapZone(db, second?.id ?? "");
  expect(await db.map_files.count()).toBe(0);
});
