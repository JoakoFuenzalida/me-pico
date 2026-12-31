import {
  Map,
  NavigationControl,
  setWorkerUrl,
  type MapOptions,
  type StyleSpecification,
} from "maplibre-gl";
import workerUrl from "maplibre-gl/dist/maplibre-gl-worker.mjs?url";
import "maplibre-gl/dist/maplibre-gl.css";
import { texts } from "../texts";
import { MAP_STYLE_URL } from "./config";

setWorkerUrl(workerUrl);

/** Pins and gestures work on it, so a missing background never blocks anything. */
const BLANK: StyleSpecification = { version: 8, sources: {}, layers: [] };

export function createMap(
  options: Omit<MapOptions, "style" | "locale">,
  onNoBackground: () => void,
): Map {
  const map = new Map({
    ...options,
    style: BLANK,
    locale: texts.map.locale,
    // North stays up: less to get lost with on a phone.
    dragRotate: false,
    touchPitch: false,
  });
  map.touchZoomRotate.disableRotation();
  map.keyboard.disableRotation();
  map.addControl(new NavigationControl({ showCompass: false }));

  // The style may come from the browser's cache and its tiles not.
  map.on("error", ({ error }) => {
    console.error(error);
    onNoBackground();
  });
  const gone = new AbortController();
  map.on("remove", () => {
    gone.abort();
  });
  void loadBackground(map, gone.signal).catch((error: unknown) => {
    if (gone.signal.aborted) return;
    console.error(error);
    onNoBackground();
  });
  return map;
}

async function loadBackground(map: Map, signal: AbortSignal): Promise<void> {
  const response = await fetch(MAP_STYLE_URL, { signal });
  if (!response.ok) throw new Error(`Map style: ${response.status.toString()}`);
  const style = (await response.json()) as StyleSpecification;
  if (!signal.aborted) map.setStyle(style);
}
