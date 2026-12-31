import { expect, test } from "vitest";
import { photoTakenAt } from "./exif";
import { exifSegment } from "./exif.fixture";

const jpeg = (...segments: Uint8Array[]) =>
  Uint8Array.from([
    ...[0xff, 0xd8],
    ...segments.flatMap((segment) => [...segment]),
    ...[0xff, 0xda, 0, 2],
  ]).buffer;
const jfif = Uint8Array.from([0xff, 0xe0, 0, 4, 0, 0]);

test("reads when the photo was taken, on Chile's clock", () => {
  for (const little of [true, false]) {
    const file = jpeg(jfif, exifSegment("2027:01:05 22:30:15", little));
    expect(photoTakenAt(file)?.toISOString()).toBe("2027-01-06T01:30:00.000Z");
  }
});

test("without a usable date, says nothing", () => {
  expect(photoTakenAt(jpeg(jfif))).toBeNull();
  expect(photoTakenAt(jpeg(exifSegment("0000:00:00 00:00:00")))).toBeNull();
  expect(
    photoTakenAt(jpeg(exifSegment("2027:01:05 22:30:15")).slice(0, 60)),
  ).toBeNull();
  expect(photoTakenAt(Uint8Array.from([1, 2, 3, 4]).buffer)).toBeNull();
  expect(photoTakenAt(new ArrayBuffer(0))).toBeNull();
});
