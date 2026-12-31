import { useEffect, useRef, useState } from "react";

export interface Fix {
  lat: number;
  lng: number;
  accuracy_m: number;
}

export type GpsState = "idle" | "searching" | "denied" | "unavailable";

const GOOD_ENOUGH_M = 10;
/** Keep improving for this long after the first fix. More, and the person may have walked away. */
const IMPROVE_MS = 20_000;

/** Measures where the phone is, keeping the most precise fix. Works without a connection. */
export function useGps(onFix: (fix: Fix) => void): {
  state: GpsState;
  start: () => void;
  /** Forget the measuring in course, so it does not replace a point set by hand. */
  cancel: () => void;
} {
  const [state, setState] = useState<GpsState>("idle");
  const stop = useRef<() => void>(undefined);

  useEffect(() => () => stop.current?.(), []);

  function start() {
    stop.current?.();
    let best = Infinity;
    let timer: number | undefined;
    const finish = (end: GpsState) => {
      stop.current?.();
      setState(end);
    };
    const watch = navigator.geolocation.watchPosition(
      ({ coords }) => {
        if (coords.accuracy < best) {
          best = coords.accuracy;
          onFix({
            lat: coords.latitude,
            lng: coords.longitude,
            // Some phones report 0, which would claim a perfect fix.
            accuracy_m: Math.max(1, Math.round(coords.accuracy)),
          });
        }
        if (best <= GOOD_ENOUGH_M) finish("idle");
        else
          timer ??= window.setTimeout(() => {
            finish("idle");
          }, IMPROVE_MS);
      },
      (error) => {
        // Losing the signal for a moment is normal: the fix so far stays, and may improve.
        if (best < Infinity) return;
        finish(
          error.code === error.PERMISSION_DENIED ? "denied" : "unavailable",
        );
      },
      { enableHighAccuracy: true, maximumAge: 0 },
    );
    stop.current = () => {
      navigator.geolocation.clearWatch(watch);
      window.clearTimeout(timer);
    };
    setState("searching");
  }

  function cancel() {
    stop.current?.();
    setState("idle");
  }

  return { state, start, cancel };
}
