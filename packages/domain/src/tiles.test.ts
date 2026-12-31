import { expect, test } from "vitest";
import { countTiles, sizeInKm, tilesIn } from "./tiles";

const point = (lat: number, lng: number) => ({
  west: lng,
  east: lng,
  north: lat,
  south: lat,
});

test("finds the piece of a point", () => {
  expect(tilesIn(point(0, 0), 0, 1)).toEqual([
    { z: 0, x: 0, y: 0 },
    { z: 1, x: 1, y: 1 },
  ]);
  // Worked out apart, with the formula of the OpenStreetMap wiki.
  expect(tilesIn(point(-33, -71.6), 14, 14)).toEqual([
    { z: 14, x: 4933, y: 9784 },
  ]);
});

test("covers an area at every zoom, and never leaves the world", () => {
  const world = { west: -180, east: 180, north: 90, south: -90 };
  expect(tilesIn(world, 0, 2)).toHaveLength(1 + 4 + 16);
  const zone = { west: -71.7, east: -71.5, north: -32.9, south: -33.1 };
  const tiles = tilesIn(zone, 0, 14);
  expect(countTiles(zone, 0, 14)).toBe(tiles.length);
  const closest = tiles.filter(({ z }) => z === 14);
  expect(new Set(closest.map(({ x }) => x)).size).toBe(10);
});

test("measures an area", () => {
  const { width, height } = sizeInKm({
    west: 0,
    east: 1,
    north: -59.5,
    south: -60.5,
  });
  expect(width).toBeCloseTo(55.66, 1);
  expect(height).toBeCloseTo(111.32, 1);
});
