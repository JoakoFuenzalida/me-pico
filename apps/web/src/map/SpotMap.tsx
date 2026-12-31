import type { Row } from "@me-pico/domain";
import { LngLatBounds, Marker, type Map } from "maplibre-gl";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Link } from "react-router";
import { texts } from "../texts";
import { createMap } from "./createMap";
import { PinIcon } from "./PinIcon";

/** Close enough to see the streets around a single spot. */
const MAX_ZOOM = 13;

/** Every spot as a pin that opens it. */
export default function SpotMap({ spots }: { spots: Row<"spots">[] }) {
  const container = useRef<HTMLDivElement>(null);
  const [map, setMap] = useState<Map>();
  const [noBackground, setNoBackground] = useState(false);

  useEffect(() => {
    if (!container.current) return;
    const created = createMap(
      // One finger scrolls the page, two move the map.
      { container: container.current, cooperativeGestures: true },
      () => {
        setNoBackground(true);
      },
    );
    setMap(created);
    return () => {
      created.remove();
    };
  }, []);

  useEffect(() => {
    if (!map || spots.length === 0) return;
    const bounds = new LngLatBounds();
    for (const { lng, lat } of spots) bounds.extend([lng, lat]);
    map.fitBounds(bounds, { padding: 60, maxZoom: MAX_ZOOM, animate: false });
  }, [map, spots]);

  return (
    <div>
      <div
        ref={container}
        className="isolate h-80 overflow-hidden rounded-2xl bg-mist"
      />
      {map &&
        spots.map((spot) => <SpotPin key={spot.id} map={map} spot={spot} />)}
      {noBackground && (
        <p className="mt-2 text-base">{texts.map.noBackground}</p>
      )}
    </div>
  );
}

function SpotPin({ map, spot }: { map: Map; spot: Row<"spots"> }) {
  const [element] = useState(() => document.createElement("div"));

  useEffect(() => {
    const marker = new Marker({ element, anchor: "bottom" })
      .setLngLat([spot.lng, spot.lat])
      .addTo(map);
    // The link inside is what gets the focus and the name.
    element.removeAttribute("aria-label");
    element.removeAttribute("role");
    element.removeAttribute("tabindex");
    return () => {
      marker.remove();
    };
  }, [map, element, spot.lng, spot.lat]);

  return createPortal(
    <Link to={`/spots/${spot.id}`} aria-label={spot.name} className="block">
      <PinIcon className="fill-deep" />
    </Link>,
    element,
  );
}
