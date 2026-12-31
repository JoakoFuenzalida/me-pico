import { sizeInKm, type Bounds } from "@me-pico/domain";
import type { Map } from "maplibre-gl";
import { useEffect, useRef, useState } from "react";
import { db } from "../db";
import { readForm } from "../form";
import { keepStorage } from "../storage";
import { texts } from "../texts";
import { CHILE } from "./config";
import { createMap } from "./createMap";
import type { Place } from "./PointPicker";
import { MAX_TILES, saveZone, tileCount, type SaveProblem } from "./savedMap";

const number = new Intl.NumberFormat("es-CL", { maximumFractionDigits: 0 });

/** What the map shows is what is kept. */
export default function ZoneSaver({ near }: { near: Place | null }) {
  const container = useRef<HTMLDivElement>(null);
  const map = useRef<Map>(undefined);
  const saving = useRef<AbortController>(undefined);
  const [initial] = useState(() => (near ? { center: near, zoom: 10 } : CHILE));
  const [bounds, setBounds] = useState<Bounds>();
  const [portion, setPortion] = useState<number>();
  const [result, setResult] = useState<SaveProblem | "saved">();
  const [noBackground, setNoBackground] = useState(false);

  useEffect(() => {
    if (!container.current) return;
    const created = createMap(
      { container: container.current, ...initial },
      () => {
        setNoBackground(true);
      },
    );
    const look = () => {
      setBounds(boundsOf(created));
    };
    created.on("moveend", look);
    look();
    map.current = created;
    return () => {
      created.remove();
      saving.current?.abort();
    };
  }, [initial]);

  const isTooBig = bounds !== undefined && tileCount(bounds) > MAX_TILES;
  const isSaving = portion !== undefined;

  async function save(form: HTMLFormElement, name: string, bounds: Bounds) {
    const { signal } = (saving.current = new AbortController());
    setResult(undefined);
    setPortion(0);
    void keepStorage();
    const problem = await saveZone(db, { name, bounds }, setPortion, signal);
    if (signal.aborted) return;
    setPortion(undefined);
    setResult(problem ?? "saved");
    // Or a second tap would keep it twice.
    if (!problem) form.reset();
  }

  const size = bounds && sizeInKm(bounds);
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        const name = readForm(event)("name");
        if (map.current && name && !isSaving && !isTooBig)
          void save(event.currentTarget, name, boundsOf(map.current));
      }}
    >
      <div
        ref={container}
        className="isolate mb-3 h-96 overflow-hidden rounded-2xl bg-mist"
      />
      {noBackground && <p className="mb-2">{texts.map.noBackground}</p>}
      {isTooBig ? (
        <p className="font-bold">{texts.zones.tooBig}</p>
      ) : (
        size && (
          <p>
            {texts.zones.size(
              number.format(size.width),
              number.format(size.height),
            )}{" "}
            {texts.zones.data}
          </p>
        )
      )}
      <label className="mt-4 block font-bold">
        {texts.zones.name}
        <input
          name="name"
          required
          pattern=".*\S.*"
          autoComplete="off"
          className="mt-1 field font-normal"
        />
      </label>
      <button
        type="submit"
        className="mt-4 btn w-full"
        disabled={isSaving || isTooBig}
      >
        {isSaving
          ? texts.zones.saving(number.format(portion * 100))
          : texts.zones.save}
      </button>
      <p role="status" className="mt-4 font-bold empty:hidden">
        {result === "saved" && texts.zones.saved}
      </p>
      {result && result !== "saved" && (
        <p role="alert" className="mt-4 rounded-xl border-2 border-float p-4">
          {texts.zones.problems[result]}
        </p>
      )}
    </form>
  );
}

function boundsOf(map: Map): Bounds {
  const bounds = map.getBounds();
  return {
    west: bounds.getWest(),
    south: bounds.getSouth(),
    east: bounds.getEast(),
    north: bounds.getNorth(),
  };
}
