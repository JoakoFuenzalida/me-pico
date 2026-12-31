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
  await page.getByRole("link", { name: "Editar salida" }).click();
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

  await expect(page.getByRole("term")).toHaveText([
    "ID",
    "Fecha y hora",
    "Lugar",
    "Captura",
    "Caña, carrete, multi y líder",
    "Señuelo",
    "Notas",
  ]);
  await page.getByRole("link", { name: "Editar salida" }).click();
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

test("logs a catch in airplane mode, saying how it was measured", async ({
  page,
  context,
}) => {
  await page.goto("/");
  await page.evaluate(() => navigator.serviceWorker.ready);
  await context.setOffline(true);

  await page.goto("/salidas/nueva");
  await page.getByLabel("Día").fill("2026-01-05");
  await page.getByLabel("Inicio").fill("21:30");
  await page.getByLabel("Término").fill("01:15");
  await page.getByRole("radio", { name: "Sí" }).check();
  await page.getByRole("button", { name: "Guardar y agregar captura" }).click();

  const save = page.getByRole("button", { name: "Guardar" });
  const editing = page.getByRole("heading", { name: "Nueva captura" });
  await page.getByLabel("Especie").selectOption("Jurel");
  await page.getByLabel("Largo (cm)").fill("32,5");
  await page
    .getByRole("group", { name: "¿Devuelto?" })
    .getByRole("radio", { name: "Sí" })
    .check();

  // A measure without its source, or a time outside the trip, is not saved.
  await save.click();
  await expect(editing).toBeVisible();
  await page.getByRole("radio", { name: "Estimado" }).check();
  await page.getByLabel("Hora").fill("03:00");
  await save.click();
  await expect(editing).toBeVisible();
  await page.getByLabel("Hora").fill("00:40");
  await save.click();
  const ficha = async () => {
    const terms = await page.getByRole("term").allTextContents();
    const values = await page.getByRole("definition").allTextContents();
    return terms.map((term, i) => [term, values[i]]);
  };
  await expect(page.getByText("00:40, 32,5 cm (estimado)")).toBeVisible();
  expect(await ficha()).toEqual([
    ["ID", "2026-01-05-1"],
    ["Fecha y hora", "06-01-2026, 00:40"],
    ["Lugar", "Sin anotar"],
    ["Captura", "Sí"],
    ["Especie", "Jurel"],
    ["Tamaño y peso", "32,5 cm (estimado)"],
    ["Caña, carrete, multi y líder", "Sin anotar"],
    ["Señuelo", "Sin anotar"],
    ["Devuelto", "Sí"],
    ["Foto", "Sin anotar"],
    ["Notas", "Sin anotar"],
  ]);

  await page.reload();
  await page.getByRole("link", { name: "Editar captura" }).click();
  await expect(page.getByLabel("Largo (cm)")).toHaveValue("32,5");
  await page.getByLabel("Especie").selectOption("Otra especie");
  await page.getByLabel("¿Cuál?").fill("Pez inventado");
  await page.getByLabel("Cantidad").fill("3");
  await save.click();
  await expect(page.getByRole("heading", { name: "Capturas" })).toBeVisible();
  await page.getByRole("link", { name: "Salidas", exact: true }).click();
  await page.getByRole("link", { name: /^Lunes.*3 × Pez inventado/i }).click();

  await page.getByRole("link", { name: "Editar captura" }).click();
  await page.getByRole("button", { name: "Borrar captura" }).click();
  await page.getByRole("button", { name: "Sí, borrar" }).click();
  await expect(page.getByRole("heading", { name: "Ficha" })).toBeVisible();
});
