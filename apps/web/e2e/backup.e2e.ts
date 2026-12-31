import { expect, test } from "@playwright/test";
import { PIXEL } from "./fakeCloud";

test("exports everything and brings it back to an empty phone, without signal", async ({
  page,
  context,
}) => {
  await page.goto("/salidas/nueva");
  await page.evaluate(() => navigator.serviceWorker.ready);
  await context.setOffline(true);
  await page.getByRole("radio", { name: "Sí" }).check();
  await page.getByRole("button", { name: "Guardar y agregar captura" }).click();
  await page.getByLabel("Especie").selectOption("Jurel");
  await page
    .getByRole("group", { name: "¿Devuelto?" })
    .getByRole("radio", { name: "Sí" })
    .check();
  await page
    .locator("input[type=file]")
    .setInputFiles({ name: "a.png", mimeType: "image/png", buffer: PIXEL });
  await page.getByRole("button", { name: "Guardar" }).click();
  const photo = page.getByRole("img", { name: "Foto de Jurel" });
  await expect(photo).toBeVisible();
  const trip = page.url();

  await page.getByRole("link", { name: "Ajustes" }).click();
  const [file] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("button", { name: "Exportar todo" }).click(),
  ]);
  expect(file.suggestedFilename()).toMatch(/^me-pico-\d{4}-\d\d-\d\d\.zip$/);
  await expect(page.getByText("Listo. Busca me-pico-")).toBeVisible();

  // As when the phone is lost, or its browser data is erased.
  await page.evaluate(
    () =>
      new Promise((resolve) => {
        indexedDB.deleteDatabase("me-pico").onsuccess = resolve;
      }),
  );
  await page.goto(trip);
  await expect(page.getByText("No encontramos esta página")).toBeVisible();

  await page.goto("/ajustes");
  const input = page.locator("input[type=file]");
  await input.setInputFiles({
    name: "otra.zip",
    mimeType: "application/zip",
    buffer: PIXEL,
  });
  await expect(page.getByRole("alert")).toContainText("no es un respaldo");

  await input.setInputFiles(await file.path());
  for (const line of ["1 salida", "1 captura", "1 foto"])
    await expect(page.getByText(line, { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Importar", exact: true }).click();
  await expect(page.getByText("Se recuperaron 3 registros")).toBeVisible();
  await page.goto(trip);
  await expect(photo).toBeVisible();
});
