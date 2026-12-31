import { chileanInstant } from "./time";

const EXIF_IFD = 0x8769;
const DATE_TIME_ORIGINAL = 0x9003;

/**
 * When a JPEG was taken, from its EXIF. Null if it does not say.
 * Cameras write the local time without a zone, so it is read as Chile's clock.
 */
export function photoTakenAt(file: ArrayBuffer): Date | null {
  try {
    const exif = findExif(new DataView(file));
    const date = exif && readDate(exif);
    return date && !Number.isNaN(date.getTime()) ? date : null;
  } catch {
    // Truncated or malformed: reading past the end throws.
    return null;
  }
}

/** The EXIF block of a JPEG, which is a small TIFF file. */
function findExif(jpeg: DataView): DataView | null {
  const isJpeg = jpeg.getUint16(0) === 0xffd8;
  let at = 2;
  // Segments run until the image itself (0xffda).
  while (isJpeg && jpeg.getUint16(at) !== 0xffda) {
    const size = jpeg.getUint16(at + 2);
    const isExif =
      jpeg.getUint16(at) === 0xffe1 && jpeg.getUint32(at + 4) === 0x45786966;
    if (isExif)
      return new DataView(jpeg.buffer, jpeg.byteOffset + at + 10, size - 8);
    if (jpeg.getUint8(at) !== 0xff) return null;
    at += 2 + size;
  }
  return null;
}

function readDate(tiff: DataView): Date | null {
  const little = tiff.getUint16(0) === 0x4949;
  /** What the tag holds: here, always where to look next. */
  const lookUp = (directory: number, tag: number): number | null => {
    const count = tiff.getUint16(directory, little);
    for (let i = 0; i < count; i++) {
      const entry = directory + 2 + i * 12;
      if (tiff.getUint16(entry, little) === tag)
        return tiff.getUint32(entry + 8, little);
    }
    return null;
  };

  const exif = lookUp(tiff.getUint32(4, little), EXIF_IFD);
  const at = exif === null ? null : lookUp(exif, DATE_TIME_ORIGINAL);
  if (at === null) return null;
  let text = "";
  for (let i = 0; i < 16; i++)
    text += String.fromCharCode(tiff.getUint8(at + i));
  const match = /^(\d{4}):(\d\d):(\d\d) (\d\d:\d\d)$/.exec(text);
  if (!match) return null;
  const [, year = "", month = "", day = "", time = ""] = match;
  return chileanInstant(`${year}-${month}-${day}`, time);
}
