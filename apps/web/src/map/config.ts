/** OpenFreeMap: free, no key, no guarantees. Another provider is one variable away. See ADR 0004. */
export const MAP_STYLE_URL =
  import.meta.env.VITE_MAP_STYLE_URL ||
  "https://tiles.openfreemap.org/styles/liberty";

/** Where to look when there is nothing to go by. */
export const CHILE = { center: [-71.5, -35.5] as [number, number], zoom: 3.5 };
