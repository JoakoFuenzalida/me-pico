import { expect, test } from "@playwright/test";

test("keeps gear in airplane mode, even with data missing", async ({
  page,
  context,
}) => {
  await page.goto("/equipo");
  await page.waitForFunction(() => navigator.serviceWorker.controller);
  await context.setOffline(true);
  const save = page.getByRole("button", { name: "Guardar" });
  const rods = page.getByRole("region", { name: "Cañas" });

  await page.getByRole("link", { name: "Agregar caña" }).click();
  await page.getByLabel("Nombre").fill("Caña inventada");
  await save.click();
  await expect(rods).toContainText("falta el rango de señuelo");

  await rods.getByRole("link", { name: /Caña inventada/ }).click();
  await page.getByLabel("Señuelo mínimo (g)").fill("40");
  await page.getByLabel("Señuelo máximo (g)").fill("7,5");
  await save.click();
  await expect(page.getByRole("alert")).toContainText("no puede pesar más");
  await page.getByLabel("Señuelo mínimo (g)").fill("0.4");
  await save.click();
  await expect(rods).toContainText("0,4 a 7,5 g");

  await rods.getByRole("link", { name: /Caña inventada/ }).click();
  await page.getByRole("button", { name: "Borrar caña" }).click();
  await page.getByRole("button", { name: "Sí, borrar" }).click();
  await expect(rods).toBeVisible();
  await expect(rods).not.toContainText("Caña inventada");
});

test("keeps lines and leaders apart, and each kind of gear", async ({
  page,
}) => {
  const save = page.getByRole("button", { name: "Guardar" });
  await page.goto("/equipo/lideres/nuevo");
  await page.getByLabel("Nombre").fill("Líder inventado");
  await page.getByRole("radio", { name: "Fluorocarbono" }).check();
  await page.getByLabel("Diámetro (mm)").fill("0,4");
  await save.click();
  await expect(page.getByRole("region", { name: "Líderes" })).toContainText(
    "Fluorocarbono, 0,4 mm, falta la resistencia",
  );
  await expect(page.getByRole("region", { name: "Líneas" })).not.toContainText(
    "Líder inventado",
  );

  await page.goto("/equipo/carretes/nuevo");
  await page.getByLabel("Nombre").fill("Carrete inventado");
  await page.getByLabel("Tamaño").fill("2000");
  await page.getByLabel("Ratio").fill("5.2:1");
  await page.getByLabel("Freno máximo (kg)").fill("8");
  await save.click();
  await expect(page.getByRole("region", { name: "Carretes" })).toContainText(
    "tamaño 2000, 5.2:1, freno máximo 8 kg",
  );

  await page.goto("/equipo/senuelos/nuevo");
  await page.getByLabel("Nombre").fill("Señuelo inventado");
  await page.getByRole("radio", { name: "Jig", exact: true }).check();
  await page.getByLabel("Peso (g)").fill("20");
  await page.getByLabel("Color").fill("azul");
  await save.click();
  await expect(page.getByRole("region", { name: "Señuelos" })).toContainText(
    "Jig, 20 g, azul",
  );
});

test("puts a setup together and changes it", async ({ page }) => {
  const save = page.getByRole("button", { name: "Guardar" });
  await page.goto("/equipo");
  // Without pieces there is nothing to put together.
  await expect(page.getByRole("link", { name: "Agregar caña" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Armar combo" })).toBeHidden();

  for (const [kind, name] of [
    ["canas", "Caña inventada"],
    ["carretes", "Carrete inventado"],
  ] as const) {
    await page.goto(`/equipo/${kind}/nuevo`);
    await page.getByLabel("Nombre").fill(name);
    await save.click();
    await expect(page.getByRole("heading", { name: "Equipo" })).toBeVisible();
  }

  await page.getByRole("link", { name: "Armar combo" }).click();
  await page.getByLabel("Nombre").fill("Playa");
  await page
    .getByRole("combobox", { name: "Caña" })
    .selectOption("Caña inventada");
  await save.click();
  const setups = page.getByRole("region", { name: "Combos" });
  await setups.getByRole("link", { name: /Playa/ }).click();
  await page
    .getByRole("combobox", { name: "Carrete" })
    .selectOption("Carrete inventado");
  await save.click();
  await expect(setups).toContainText("Caña inventada, Carrete inventado");
  await expect(setups.getByRole("listitem")).toHaveCount(1);
});

test("suggests a drag, or says what it needs", async ({ page }) => {
  const save = page.getByRole("button", { name: "Guardar" });
  for (const [kind, name, kg] of [
    ["lineas", "Línea inventada", "4,5"],
    ["lideres", "Líder inventado", ""],
  ] as const) {
    await page.goto(`/equipo/${kind}/nuevo`);
    await page.getByLabel("Nombre").fill(name);
    await page.getByLabel("Resistencia que dice el envase (kg)").fill(kg);
    await save.click();
    await expect(page.getByRole("heading", { name: "Equipo" })).toBeVisible();
  }
  await page.goto("/equipo/combos/nuevo");
  await page.getByLabel("Nombre").fill("Muelle");
  await page
    .getByRole("combobox", { name: "Línea" })
    .selectOption("Línea inventada");
  await page
    .getByRole("combobox", { name: "Líder" })
    .selectOption("Líder inventado");
  await save.click();
  const setups = page.getByRole("region", { name: "Combos" });
  await setups.getByRole("link", { name: /Muelle/ }).click();
  await expect(
    page.getByText("No puedo calcularlo. Falta la resistencia del líder."),
  ).toBeVisible();

  await page.getByRole("link", { name: "Equipo" }).click();
  await page
    .getByRole("region", { name: "Líderes" })
    .getByRole("link", { name: /Líder inventado/ })
    .click();
  await page.getByLabel("Resistencia que tú le crees (kg)").fill("3");
  await save.click();
  await expect(setups).toContainText("Freno sugerido: 0,75 kg");
});

test("logs a catch with its gear, and warns when it is too heavy", async ({
  page,
  context,
}) => {
  await page.goto("/equipo/canas/nuevo");
  await page.waitForFunction(() => navigator.serviceWorker.controller);
  await context.setOffline(true);
  const save = page.getByRole("button", { name: "Guardar", exact: true });
  const saved = page.getByRole("heading", { name: "Equipo" });
  await page.getByLabel("Nombre").fill("Caña inventada");
  await page.getByLabel("Señuelo máximo (g)").fill("7");
  await save.click();
  await expect(saved).toBeVisible();
  await page.goto("/equipo/senuelos/nuevo");
  await page.getByLabel("Nombre").fill("Jighead inventado");
  await page.getByRole("radio", { name: "Jighead" }).check();
  await page.getByLabel("Peso (g)").fill("5");
  await save.click();
  await expect(saved).toBeVisible();
  await page.goto("/equipo/combos/nuevo");
  await page.getByLabel("Nombre").fill("Muelle");
  await page
    .getByRole("combobox", { name: "Caña" })
    .selectOption("Caña inventada");
  await save.click();
  await expect(saved).toBeVisible();

  await page.goto("/salidas/nueva");
  await page.getByLabel("Combo").selectOption("Muelle");
  await page.getByRole("radio", { name: "Sí" }).check();
  await page.getByRole("button", { name: "Guardar y agregar captura" }).click();
  // The trip's setup is already chosen.
  await expect(page.getByLabel("Combo").locator("option:checked")).toHaveText(
    "Muelle",
  );
  await page.getByLabel("Especie").selectOption("Jurel");
  await page.getByLabel("Señuelo").selectOption("Jighead inventado");
  await expect(page.getByText("Falta el total de lo que lanzas")).toBeVisible();
  await page.getByLabel("Peso total lanzado (g)").fill("8");
  await expect(page.getByRole("alert")).toContainText("lanza hasta 7 g");
  await page
    .getByRole("group", { name: "¿Devuelto?" })
    .getByRole("radio", { name: "Sí" })
    .check();
  await save.click();

  await expect(
    page.getByRole("definition").filter({ hasText: "Caña inventada" }),
  ).toBeVisible();
  await expect(
    page.getByText("Jighead inventado: Jighead, 5 g, 8 g en total"),
  ).toBeVisible();

  // The next trip remembers it.
  await page.goto("/salidas/nueva");
  await expect(page.getByLabel("Combo").locator("option:checked")).toHaveText(
    "Muelle",
  );
});
