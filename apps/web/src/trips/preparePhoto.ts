import { photoTakenAt } from "@me-pico/domain";
import type { NewPhoto } from "../db/photos";

export interface PreparedPhoto extends NewPhoto {
  takenAt: Date | null;
}

const MAX_SIDE = 1600;
const QUALITY = 0.8;
/** EXIF comes before the image. No need to read the whole file for a date. */
const HEADER_BYTES = 256 * 1024;

/** Redraws the picture smaller. Only pixels survive, so its location stays out. */
export async function preparePhoto(file: File): Promise<PreparedPhoto> {
  const takenAt = photoTakenAt(await file.slice(0, HEADER_BYTES).arrayBuffer());
  const image = await createImageBitmap(file);
  const scale = Math.min(1, MAX_SIDE / Math.max(image.width, image.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(image.width * scale);
  canvas.height = Math.round(image.height * scale);
  const context = canvas.getContext("2d");
  if (!context) throw new Error("No 2D canvas");
  context.imageSmoothingQuality = "high";
  context.drawImage(image, 0, 0, canvas.width, canvas.height);
  image.close();

  let blob = await encode(canvas, "image/webp");
  // A browser that cannot write WebP answers with a heavy PNG instead.
  if (blob.type !== "image/webp") blob = await encode(canvas, "image/jpeg");
  return { name: file.name, blob, takenAt };
}

function encode(canvas: HTMLCanvasElement, type: string): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob);
        else reject(new Error(`Could not encode ${type}`));
      },
      type,
      QUALITY,
    );
  });
}
