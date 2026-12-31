import { expect, test } from "@playwright/test";

// A made-up point, in the open sea.
const point = { latitude: -30, longitude: -75 };

test("marks a spot in airplane mode and uses it in a trip", async ({
  page,
  context,
}) => {
  await context.grantPermissions(["geolocation"]);
  await context.setGeolocation({ ...point, accuracy: 60 });
  await page.goto("/spots");
  await page.evaluate(() => navigator.serviceWorker.ready);
  await context.setOffline(true);

  await page.getByRole("link", { name: "Marcar spot" }).click();
  const save = page.getByRole("button", { name: "Guardar" });
  await expect(save).toBeDisabled();
  await page.getByRole("button", { name: "Marcar donde estoy" }).click();
  await expect(page.getByText("Precisión: 60 m")).toBeVisible();
  // The phone gets a better fix, and that one is kept.
  await context.setGeolocation({ ...point, accuracy: 7.6 });
  await expect(page.getByText("Precisión: 8 m")).toBeVisible();
  await page.getByLabel("Nombre").fill("Roca inventada");
  await page.getByRole("radio", { name: "Rocas" }).check();
  await save.click();

  await page.getByRole("link", { name: /Roca inventada/ }).click();
  await expect(page.getByText("Precisión: 8 m")).toBeVisible();

  await page.goto("/salidas/nueva");
  await page.getByLabel("Lugar").selectOption("Roca inventada");
  await page.getByRole("radio", { name: "No", exact: true }).check();
  await save.click();
  await page.getByRole("link", { name: /sin pique/ }).click();
  await expect(
    page.getByRole("definition").filter({ hasText: "Roca inventada" }),
  ).toBeVisible();
});

test("marks a new spot from the trip itself", async ({ page, context }) => {
  await context.grantPermissions(["geolocation"]);
  await context.setGeolocation({ ...point, accuracy: 5 });
  await page.goto("/salidas/nueva");
  await page.getByLabel("Lugar").selectOption("Spot nuevo, donde estoy");
  await page.getByRole("button", { name: "Marcar donde estoy" }).click();
  await page.getByLabel("Nombre").fill("Playa inventada");
  await page.getByRole("radio", { name: "No", exact: true }).check();
  await page.getByRole("button", { name: "Guardar" }).click();
  await expect(page.getByText("Playa inventada")).toBeVisible();
  await page.getByRole("link", { name: "Spots" }).click();
  await expect(page.getByText("Playa inventada")).toBeVisible();
});

test("without permission, says how to go on", async ({ page }) => {
  await page.goto("/spots/nuevo");
  await page.getByRole("button", { name: "Marcar donde estoy" }).click();
  await expect(page.getByRole("alert")).toContainText("no tiene permiso");
});
