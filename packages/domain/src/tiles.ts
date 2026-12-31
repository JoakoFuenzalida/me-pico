/** A piece of the map: `z` is how close, `x` and `y` which one, from the northwest. */
export interface Tile {
  z: number;
  x: number;
  y: number;
}

export interface Bounds {
  west: number;
  south: number;
  east: number;
  north: number;
}

/** The pieces that cover an area, at every zoom asked for. */
export function tilesIn(
  bounds: Bounds,
  minZoom: number,
  maxZoom: number,
): Tile[] {
  const tiles: Tile[] = [];
  for (let z = minZoom; z <= maxZoom; z++) {
    const { from, to } = corners(bounds, z);
    for (let x = from.x; x <= to.x; x++)
      for (let y = from.y; y <= to.y; y++) tiles.push({ z, x, y });
  }
  return tiles;
}

/** How many those are, without listing them: a whole country is millions. */
export function countTiles(
  bounds: Bounds,
  minZoom: number,
  maxZoom: number,
): number {
  let count = 0;
  for (let z = minZoom; z <= maxZoom; z++) {
    const { from, to } = corners(bounds, z);
    count += (to.x - from.x + 1) * (to.y - from.y + 1);
  }
  return count;
}

const corners = ({ north, south, east, west }: Bounds, z: number) => ({
  from: tileAt(north, west, z),
  to: tileAt(south, east, z),
});

/** Web Mercator, as in https://wiki.openstreetmap.org/wiki/Slippy_map_tilenames. */
function tileAt(lat: number, lng: number, z: number): Tile {
  const count = 2 ** z;
  const angle = (lat * Math.PI) / 180;
  const inside = (value: number) =>
    Math.min(count - 1, Math.max(0, Math.floor(value * count)));
  return {
    z,
    x: inside((lng + 180) / 360),
    y: inside((1 - Math.asinh(Math.tan(angle)) / Math.PI) / 2),
  };
}

/** Width and height at its middle, in kilometers. */
export function sizeInKm(bounds: Bounds): { width: number; height: number } {
  const KM_PER_DEGREE = 111.32;
  const middle = (((bounds.north + bounds.south) / 2) * Math.PI) / 180;
  return {
    width: (bounds.east - bounds.west) * KM_PER_DEGREE * Math.cos(middle),
    height: (bounds.north - bounds.south) * KM_PER_DEGREE,
  };
}
