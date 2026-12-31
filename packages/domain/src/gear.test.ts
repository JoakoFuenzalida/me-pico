import { expect, test } from "vitest";
import { checkLure, checkWeight, suggestDrag } from "./gear";

const holds = (rated_kg: number | null, trusted_kg: number | null = null) => ({
  rated_kg,
  trusted_kg,
});
const reel = { max_drag_kg: 8 };

test("a 40 g jig is over a rod of up to 35 g", () => {
  expect(checkWeight({ lure_max_g: 35 }, 40)).toEqual({
    status: "over",
    max_g: 35,
  });
  expect(checkWeight({ lure_max_g: 35 }, 35).status).toBe("ok");
});

test("a 5 g jighead with a 3 g soft bait is over a rod of up to 7 g", () => {
  expect(checkWeight({ lure_max_g: 7 }, 5 + 3).status).toBe("over");
});

test("without a figure, the weight check says which one, never that it is fine", () => {
  const missing = (check: ReturnType<typeof checkWeight>) =>
    check.status === "unknown" && check.missing;
  expect(missing(checkWeight(undefined, 5))).toBe("rod");
  expect(missing(checkWeight({ lure_max_g: null }, 5))).toBe("lure_max_g");
  expect(missing(checkWeight({ lure_max_g: 7 }, null))).toBe("weight");
});

test("the drag is a quarter of the weakest of line and leader", () => {
  expect(suggestDrag({ reel, line: holds(4.5), leader: holds(3) })).toEqual({
    status: "ok",
    kg: 0.75,
    limit: "leader",
    reelKnown: true,
  });
});

test("what the owner trusts counts more than the package", () => {
  expect(
    suggestDrag({ reel, line: holds(12, 8), leader: holds(10) }),
  ).toMatchObject({ kg: 2, limit: "line" });
});

test("the drag is never more than the reel gives", () => {
  const strong = { line: holds(20), leader: holds(20) };
  expect(suggestDrag({ reel: { max_drag_kg: 3 }, ...strong })).toMatchObject({
    kg: 3,
    limit: "reel",
  });
  expect(suggestDrag({ reel: undefined, ...strong })).toMatchObject({
    kg: 5,
    reelKnown: false,
  });
});

test("without a strength, it does not work it out from what is left", () => {
  expect(suggestDrag({ reel, line: holds(4.5), leader: holds(null) })).toEqual({
    status: "unknown",
    missing: ["leader_kg"],
  });
  expect(suggestDrag({ reel, line: holds(null), leader: undefined })).toEqual({
    status: "unknown",
    missing: ["line_kg", "leader"],
  });
});

test("a jighead alone never proves the whole is fine", () => {
  const rod = { lure_max_g: 7 };
  const jighead = { kind: "jighead", weight_g: 5 } as const;
  expect(checkLure(rod, jighead, null)).toEqual({
    status: "unknown",
    missing: "weight",
  });
  expect(checkLure(rod, jighead, 8).status).toBe("over");
  expect(checkLure(rod, jighead, 6).status).toBe("ok");
  // But if it is already too much, the soft bait will not help.
  expect(checkLure(rod, { ...jighead, weight_g: 10 }, null).status).toBe(
    "over",
  );
});

test("a jig is cast alone, so its own weight is enough", () => {
  const jig = { kind: "jig", weight_g: 40 } as const;
  expect(checkLure({ lure_max_g: 35 }, jig, null).status).toBe("over");
  expect(checkLure({ lure_max_g: 60 }, jig, null).status).toBe("ok");
});
