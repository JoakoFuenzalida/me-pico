import type { Row } from "./records";

type Rod = Pick<Row<"gear_rods">, "lure_max_g">;
type Reel = Pick<Row<"gear_reels">, "max_drag_kg">;
type Line = Pick<Row<"gear_lines">, "rated_kg" | "trusted_kg">;

export type WeightCheck =
  | { status: "ok" | "over"; max_g: number }
  | { status: "unknown"; missing: "rod" | "lure_max_g" | "weight" };

/**
 * Is the cast weight within what the rod takes? The weight is everything that
 * flies: a jighead with its soft bait, not one of them.
 */
export function checkWeight(
  rod: Rod | undefined,
  weight_g: number | null,
): WeightCheck {
  if (!rod) return { status: "unknown", missing: "rod" };
  if (rod.lure_max_g === null)
    return { status: "unknown", missing: "lure_max_g" };
  if (weight_g === null) return { status: "unknown", missing: "weight" };
  return {
    status: weight_g > rod.lure_max_g ? "over" : "ok",
    max_g: rod.lure_max_g,
  };
}

export type DragMissing = "line" | "leader" | "line_kg" | "leader_kg";

export type DragAdvice =
  | {
      status: "ok";
      kg: number;
      /** What the figure comes from. */
      limit: "line" | "leader" | "reel";
      /** False when nobody wrote down how much drag the reel has. */
      reelKnown: boolean;
    }
  | { status: "unknown"; missing: DragMissing[] };

const DRAG_SHARE = 0.25;

/** A quarter of the weakest part, and never more than the reel gives. */
export function suggestDrag({
  reel,
  line,
  leader,
}: {
  reel: Reel | undefined;
  line: Line | undefined;
  leader: Line | undefined;
}): DragAdvice {
  const line_kg = strength(line);
  const leader_kg = strength(leader);
  // With one of them unknown, the other could well be the strong one.
  if (line_kg === null || leader_kg === null) {
    const missing: DragMissing[] = [];
    if (line_kg === null) missing.push(line ? "line_kg" : "line");
    if (leader_kg === null) missing.push(leader ? "leader_kg" : "leader");
    return { status: "unknown", missing };
  }
  const weakest = line_kg < leader_kg ? "line" : "leader";
  const kg = Math.min(line_kg, leader_kg) * DRAG_SHARE;
  const max = reel?.max_drag_kg ?? null;
  const capped = max !== null && max < kg;
  return {
    status: "ok",
    kg: capped ? max : kg,
    limit: capped ? "reel" : weakest,
    reelKnown: max !== null,
  };
}

/** What its owner trusts counts more than what the package says. */
function strength(line: Line | undefined): number | null {
  return line?.trusted_kg ?? line?.rated_kg ?? null;
}
