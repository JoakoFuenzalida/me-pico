import type { Map } from "maplibre-gl";
import { useEffect, useRef, useState } from "react";
import { texts } from "../texts";
import { createMap } from "./createMap";
import { PinIcon } from "./PinIcon";

export interface Place {
  lat: number;
  lng: number;
}

/** Farther out, a finger's width is hundreds of meters. */
const MIN_ZOOM = 13;
const CHILE = { center: [-71.5, -35.5] as [number, number], zoom: 3.5 };

/** The map moves under a fixed pin, so the finger never covers the point. */
export default function PointPicker({
  start,
  near,
  onPick,
}: {
  /** The point to move, if there is one. */
  start: Place | null;
  /** Where to look otherwise, such as the last spot. */
  near: Place | null;
  onPick: (place: Place) => void;
}) {
  const container = useRef<HTMLDivElement>(null);
  const map = useRef<Map>(undefined);
  const [initial] = useState(() => {
    if (start) return { center: start, zoom: 15 };
    return near ? { center: near, zoom: 10 } : CHILE;
  });
  const [isClose, setIsClose] = useState(initial.zoom >= MIN_ZOOM);
  const [noBackground, setNoBackground] = useState(false);

  useEffect(() => {
    if (!container.current) return;
    const created = createMap(
      { container: container.current, ...initial },
      () => {
        setNoBackground(true);
      },
    );
    created.on("zoom", () => {
      setIsClose(created.getZoom() >= MIN_ZOOM);
    });
    map.current = created;
    return () => {
      created.remove();
    };
  }, [initial]);

  return (
    <div>
      <p className="mb-2 text-base">
        {noBackground ? texts.map.noBackground : texts.map.howToPick}
      </p>
      <div className="relative mb-3">
        <div
          ref={container}
          className="isolate h-80 overflow-hidden rounded-2xl bg-mist"
        />
        <div className="pointer-events-none absolute bottom-1/2 left-1/2 -translate-x-1/2">
          <PinIcon className="fill-float" />
        </div>
      </div>
      <button
        type="button"
        disabled={!isClose}
        className="btn w-full"
        onClick={() => {
          const center = map.current?.getCenter();
          if (center)
            onPick({ lat: round(center.lat), lng: round(center.lng) });
        }}
      >
        {isClose ? texts.map.pick : texts.map.zoomIn}
      </button>
    </div>
  );
}

/** Six decimals are about 10 cm. */
function round(degrees: number): number {
  return Number(degrees.toFixed(6));
}
