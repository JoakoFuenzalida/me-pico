import { expect, test } from "@playwright/test";

test("logs, edits and deletes a trip in airplane mode", async ({
  page,
  context,
}) => {
  await page.goto("/");
  await page.evaluate(() => navigator.serviceWorker.ready);
  await context.setOffline(true);

  // Without a catch: the bite is the only thing to answer.
  await page.getByRole("link", { name: "Registrar salida" }).click();
  await page.getByRole("radio", { name: "No" }).check();
  await page.getByRole("button", { name: "Guardar" }).click();
  await expect(page.getByText("sin pique")).toBeVisible();

  await page.reload();
  await page.getByText("sin pique").click();
  await page.getByLabel("Día").fill("2026-01-05");
  await page.getByLabel("Inicio").fill("21:30");
  await page.getByLabel("Término").fill("01:15");
  await page.getByRole("radio", { name: "Sí" }).check();
  await page.getByRole("radio", { name: "Otra" }).check();
  await page.getByLabel("¿Cuál?").fill("Pesca de fondo");
  await page.getByLabel("Notas").fill("Roca inventada");
  await page.getByRole("button", { name: "Guardar" }).click();
  await expect(
    page.getByText("21:30 a 01:15, Pesca de fondo, con pique"),
  ).toBeVisible();
  await expect(page.getByText("lunes, 5 de enero de 2026")).toBeVisible();

  await page.getByText("Roca inventada").click();
  await expect(page.getByLabel("¿Cuál?")).toHaveValue("Pesca de fondo");
  await page.getByRole("button", { name: "Borrar salida" }).click();
  await page.getByRole("button", { name: "Sí, borrar" }).click();
  await expect(page.getByText("Aquí van a quedar tus salidas")).toBeVisible();
});

test("does not save until the bite is answered", async ({ page }) => {
  await page.goto("/salidas/nueva");
  await page.getByRole("button", { name: "Guardar" }).click();
  await expect(
    page.getByRole("heading", { name: "Nueva salida" }),
  ).toBeVisible();
  await page.goto("/salidas");
  await expect(page.getByText("Aquí van a quedar tus salidas")).toBeVisible();
});
