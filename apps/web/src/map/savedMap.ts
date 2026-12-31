import { countTiles, tilesIn, type Bounds } from "@me-pico/domain";
import type { SourceSpecification, StyleSpecification } from "maplibre-gl";
import type { LocalDatabase } from "../db/database";
import { findMapFile, keepMapZone } from "../db/mapZones";
import { MAP_STYLE_URL } from "./config";

/**
 * The map asks for its files as `saved://key?address`. What this phone keeps under that key
 * comes first, and the network after.
 */
export const PROTOCOL = "saved";

// What OpenFreeMap allows per download: https://openfreemap.org/tos/
const MAX_BYTES = 50 * 1024 * 1024;
const AT_ONCE = 4;
/** It allows 3,000. This is some 50 km a side, and less to pay for in mobile data. */
export const MAX_TILES = 1_000;

/** Closer than this, the map enlarges the same pieces. */
const CLOSEST = 14;
/** The letters of Spanish. The map draws the rest with those of the phone. */
const LETTERS = "0-255";

const TRIES = 3;
const PATIENCE_MS = 30_000;
/** With a copy at hand there is no point in waiting for a weak signal. */
const SHORT_PATIENCE_MS = 5_000;

class TooHeavy extends Error {}

export type SaveProblem = "too-heavy" | "unreachable" | "failed";

/** From the network, or the one kept with the last zone. */
export async function loadStyle(
  db: LocalDatabase,
  signal: AbortSignal,
): Promise<StyleSpecification> {
  const kept = await findMapFile(db, MAP_STYLE_URL);
  if (!kept) return fetchStyle(signal);
  const patience = AbortSignal.timeout(SHORT_PATIENCE_MS);
  try {
    return await fetchStyle(AbortSignal.any([signal, patience]));
  } catch {
    return JSON.parse(new TextDecoder().decode(kept)) as StyleSpecification;
  }
}

/** What the map reads: from this phone if it is kept, from the network if not. */
export async function loadFile(
  db: LocalDatabase,
  url: string,
  signal: AbortSignal,
): Promise<ArrayBuffer> {
  const { key, address } = parse(url);
  return (await findMapFile(db, key)) ?? fetchFile(address, signal);
}

/** Answers what went wrong, or nothing. */
export async function saveZone(
  db: LocalDatabase,
  zone: { name: string; bounds: Bounds },
  onProgress: (portion: number) => void,
  signal: AbortSignal,
): Promise<SaveProblem | undefined> {
  const files = new Map<string, ArrayBuffer>();
  try {
    const style = await fetchStyle(signal);
    files.set(
      MAP_STYLE_URL,
      new TextEncoder().encode(JSON.stringify(style)).buffer,
    );
    const urls = filesOf(style, zone.bounds);
    const left = [...urls];
    let bytes = 0;
    // If one fails, the others stop too.
    const failure = new AbortController();
    const either = AbortSignal.any([signal, failure.signal]);
    const work = async () => {
      for (let url = left.pop(); url; url = left.pop()) {
        const { key, address } = parse(url);
        const data = await insist(address, either);
        bytes += data.byteLength;
        if (bytes > MAX_BYTES) throw new TooHeavy();
        files.set(key, data);
        onProgress(files.size / (urls.length + 1));
      }
    };
    try {
      await Promise.all(Array.from({ length: AT_ONCE }, work));
    } finally {
      failure.abort();
    }
  } catch (error) {
    console.error(error);
    return error instanceof TooHeavy ? "too-heavy" : "unreachable";
  }
  try {
    signal.throwIfAborted();
    await keepMapZone(db, zone, files);
    return undefined;
  } catch (error) {
    console.error(error);
    return "failed";
  }
}

/** The style, with the address of every file in it, and each one passing through here. */
async function fetchStyle(signal: AbortSignal): Promise<StyleSpecification> {
  const style = await fetchJson<StyleSpecification>(MAP_STYLE_URL, signal);
  const sources = await Promise.all(
    Object.entries(style.sources).map(async ([name, source]) => [
      name,
      await throughHere(name, source, signal),
    ]),
  );
  return {
    ...style,
    sources: Object.fromEntries(sources) as StyleSpecification["sources"],
    ...(style.glyphs && { glyphs: toSaved(style.glyphs) }),
    ...(typeof style.sprite === "string" && { sprite: toSaved(style.sprite) }),
  };
}

async function throughHere(
  name: string,
  source: SourceSpecification,
  signal: AbortSignal,
): Promise<SourceSpecification> {
  if (source.type !== "vector" && source.type !== "raster") return source;
  const { url, ...own } = source;
  const whole = url
    ? { ...(await fetchJson<object>(url, signal)), ...own }
    : own;
  // Its address changes with every update of the map. Its key does not, or what is kept
  // would stop being found.
  const [address] = whole.tiles ?? [];
  const tiles = [`${PROTOCOL}://tiles/${name}/{z}/{x}/{y}?${address ?? ""}`];
  return { ...whole, tiles };
}

/** Roughly, to know before asking: those of the most detailed source. */
export const tileCount = (bounds: Bounds) => countTiles(bounds, 0, CLOSEST);

/** Everything the map needs to draw that area. */
function filesOf(style: StyleSpecification, bounds: Bounds): string[] {
  const tiles = Object.values(style.sources).flatMap((source) => {
    if (source.type !== "vector" && source.type !== "raster") return [];
    const { minzoom = 0, maxzoom = CLOSEST, tiles: [url = ""] = [] } = source;
    return tilesIn(bounds, minzoom, Math.min(maxzoom, CLOSEST)).map(
      ({ z, x, y }) =>
        url
          .replaceAll("{z}", z.toString())
          .replaceAll("{x}", x.toString())
          .replaceAll("{y}", y.toString()),
    );
  });
  const { glyphs, sprite } = style;
  const letters =
    glyphs === undefined
      ? []
      : fontsOf(style).map((font) =>
          glyphs.replace("{fontstack}", font).replace("{range}", LETTERS),
        );
  // For screens with few pixels, and with many.
  const icons =
    typeof sprite === "string"
      ? [".json", ".png", "@2x.json", "@2x.png"].map((end) => sprite + end)
      : [];
  return [...icons, ...letters, ...tiles];
}

function fontsOf({ layers }: StyleSpecification): string[] {
  // Read as plain data: following the types of a style makes the linter hang.
  const fonts = (layers as { layout?: Record<string, unknown> }[]).flatMap(
    ({ layout }) => {
      const font = layout?.["text-font"];
      return Array.isArray(font) ? font.join(",") : [];
    },
  );
  return [...new Set(fonts)];
}

const toSaved = (address: string) => address.replace(/^https:/, `${PROTOCOL}:`);

function parse(url: string): { key: string; address: string } {
  const [key = "", address] = url.split(/\?(.*)/s);
  if (address) return { key, address };
  const same = url.replace(`${PROTOCOL}:`, "https:");
  return { key: same, address: same };
}

async function insist(url: string, signal: AbortSignal): Promise<ArrayBuffer> {
  for (let attempt = 1; ; attempt++) {
    try {
      const patience = AbortSignal.timeout(PATIENCE_MS);
      return await fetchFile(url, AbortSignal.any([signal, patience]));
    } catch (error) {
      if (attempt === TRIES || signal.aborted) throw error;
    }
  }
}

async function fetchFile(
  url: string,
  signal: AbortSignal,
): Promise<ArrayBuffer> {
  const response = await fetch(url, { signal });
  // There is nothing there, such as in the open sea.
  if (response.status === 404) return new ArrayBuffer(0);
  if (!response.ok)
    throw new Error(`Map: ${response.status.toString()} ${url}`);
  return response.arrayBuffer();
}

async function fetchJson<T>(url: string, signal: AbortSignal): Promise<T> {
  const response = await fetch(url, { signal });
  if (!response.ok)
    throw new Error(`Map: ${response.status.toString()} ${url}`);
  return (await response.json()) as T;
}
