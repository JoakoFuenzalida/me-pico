import { expect, test } from "@playwright/test";
import { exifSegment } from "../../../packages/domain/src/exif.fixture";

test("keeps a smaller photo without its location, and offers its time", async ({
  page,
  context,
}) => {
  await page.goto("/salidas/nueva");
  await page.evaluate(() => navigator.serviceWorker.ready);

  // A made-up picture, 2400 x 1200, with the EXIF a camera would add.
  const plain = await page.evaluate(async () => {
    const canvas = document.createElement("canvas");
    canvas.width = 2400;
    canvas.height = 1200;
    canvas.getContext("2d")?.fillRect(0, 0, 1200, 1200);
    const blob = await new Promise<Blob | null>((resolve) => {
      canvas.toBlob(resolve, "image/jpeg");
    });
    return [...new Uint8Array((await blob?.arrayBuffer()) ?? [])];
  });
  const buffer = Buffer.from([
    ...plain.slice(0, 2),
    ...exifSegment("2026:01:05 08:15:00"),
    ...plain.slice(2),
  ]);
  expect(buffer.includes("Exif")).toBe(true);

  await context.setOffline(true);
  await page.getByLabel("Día").fill("2026-01-05");
  await page.getByLabel("Inicio").fill("07:30");
  await page.getByLabel("Término").fill("11:00");
  await page.getByRole("radio", { name: "Sí" }).check();
  await page.getByRole("button", { name: "Guardar y agregar captura" }).click();
  await page.getByLabel("Especie").selectOption("Jurel");
  await page
    .getByRole("group", { name: "¿Devuelto?" })
    .getByRole("radio", { name: "Sí" })
    .check();
  await page
    .locator("input[type=file]")
    .setInputFiles({ name: "jurel.jpg", mimeType: "image/jpeg", buffer });
  await page
    .getByRole("button", { name: "Usar la hora de la foto, 08:15" })
    .click();
  await expect(page.getByLabel("Hora")).toHaveValue("08:15");
  await page.getByRole("button", { name: "Guardar" }).click();

  const photo = page.getByRole("img", { name: "Foto de Jurel" });
  await expect(photo).toBeVisible();
  await expect(page.getByText("jurel.jpg")).toBeVisible();
  await page.reload();
  await expect(photo).toBeVisible();

  const kept = await photo.evaluate(async (img: HTMLImageElement) => {
    await img.decode();
    const blob = await (await fetch(img.src)).blob();
    return {
      type: blob.type,
      size: [img.naturalWidth, img.naturalHeight],
      bytes: [...new Uint8Array(await blob.arrayBuffer())],
    };
  });
  expect(kept.type).toBe("image/webp");
  expect(kept.size).toEqual([1600, 800]);
  expect(Buffer.from(kept.bytes).toString("latin1")).not.toMatch(/exif/i);

  await page.getByRole("link", { name: "Editar captura" }).click();
  await page.getByRole("button", { name: "Quitar" }).click();
  await page.getByRole("button", { name: "Guardar" }).click();
  await expect(page.getByRole("heading", { name: "Capturas" })).toBeVisible();
  await expect(photo).toBeHidden();
});

test("says so when the file is not a photo", async ({ page }) => {
  await page.goto("/salidas/nueva");
  await page.getByRole("radio", { name: "Sí" }).check();
  await page.getByRole("button", { name: "Guardar y agregar captura" }).click();
  await page.locator("input[type=file]").setInputFiles({
    name: "rota.jpg",
    mimeType: "image/jpeg",
    buffer: Buffer.from("not a photo"),
  });
  await expect(page.getByText("No se pudo leer esa foto.")).toBeVisible();
});
