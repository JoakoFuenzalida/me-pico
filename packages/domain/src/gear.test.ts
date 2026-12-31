import { expect, test } from "vitest";
import { checkWeight, suggestDrag } from "./gear";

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
