import { expect, test, type Page } from "@playwright/test";
import { fakeCloud, signIn } from "./fakeCloud";

async function logTrip(page: Page) {
  await page.goto("/salidas/nueva");
  await page.getByRole("radio", { name: "No" }).check();
  await page.getByRole("button", { name: "Guardar" }).click();
  await expect(page.getByText("sin pique")).toBeVisible();
}

test("uploads by itself, and brings everything back when signing in again", async ({
  page,
  context,
}) => {
  const cloud = await fakeCloud(page);
  await logTrip(page);
  await page.evaluate(() => navigator.serviceWorker.ready);
  expect(cloud.received).toEqual([]);

  await page.goto("/ajustes");
  await signIn(page, "correcta");
  await expect.poll(() => cloud.received).toEqual(["trips"]);

  await context.setOffline(true);
  await page.goto("/salidas");
  await page.getByText("sin pique").click();
  await page.getByRole("link", { name: "Editar salida" }).click();
  await page.getByLabel("Notas").fill("Roca inventada");
  await page.getByRole("button", { name: "Guardar" }).click();
  await expect(page.getByText("Roca inventada")).toBeVisible();
  expect(cloud.received).toEqual(["trips"]);

  await context.setOffline(false);
  await expect.poll(() => cloud.received).toEqual(["trips", "trips"]);

  // Nothing would be lost now.
  await page.getByRole("link", { name: "Ajustes" }).click();
  await page.getByRole("button", { name: "Cerrar sesión" }).click();
  await expect(page.getByText("vuelve cuando entres")).toBeVisible();
  await page.getByRole("button", { name: "Sí, borrar" }).click();
  await signIn(page, "correcta");
  await page.getByRole("link", { name: "Salidas", exact: true }).click();
  await expect(page.getByText("Roca inventada")).toBeVisible();
});

test("if the cloud is down, it tries again after a while", async ({ page }) => {
  await page.clock.install();
  const cloud = await fakeCloud(page);
  await page.goto("/ajustes");
  await signIn(page, "correcta");
  await expect(page.getByText("Entraste como")).toBeVisible();

  cloud.isDown = true;
  const refused = page.waitForResponse((answer) => answer.status() === 503);
  await logTrip(page);
  await refused;
  cloud.isDown = false;
  expect(cloud.received).toEqual([]);

  await expect
    .poll(async () => {
      await page.clock.fastForward(6_000);
      return cloud.received;
    })
    .toEqual(["trips"]);
});
