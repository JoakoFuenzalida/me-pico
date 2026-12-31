import { expect, test, type Page } from "@playwright/test";
import { fakeCloud, PIXEL, signIn } from "./fakeCloud";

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

test("a photo goes up, and is brought back only when looked at", async ({
  page,
  context,
}) => {
  await context.grantPermissions(["geolocation"]);
  await context.setGeolocation({ latitude: -30, longitude: -75, accuracy: 5 });
  const cloud = await fakeCloud(page);
  // Not the one on the map.
  const inList = page
    .getByRole("listitem")
    .getByRole("link", { name: "Roca inventada" });
  await page.goto("/spots/nuevo");
  await page.getByRole("button", { name: "Marcar donde estoy" }).click();
  await page.getByLabel("Nombre").fill("Roca inventada");
  await page.getByRole("button", { name: "Guardar" }).click();
  await page
    .locator("input[type=file]")
    .setInputFiles({ name: "a.png", mimeType: "image/png", buffer: PIXEL });
  const photo = page.getByRole("img", { name: /Roca inventada/ });
  await expect(photo).toBeVisible();

  await page.getByRole("link", { name: "Ajustes" }).click();
  await signIn(page, "correcta");
  // The row goes again, now saying that its picture is there.
  await expect
    .poll(() => cloud.received)
    .toEqual(["spots", "photos", "a picture", "photos"]);

  await page.getByRole("button", { name: "Cerrar sesión" }).click();
  await expect(page.getByText("vuelve cuando entres")).toBeVisible();
  await page.getByRole("button", { name: "Sí, borrar" }).click();
  await signIn(page, "correcta");
  await page.getByRole("link", { name: "Spots", exact: true }).click();
  await expect(inList).toBeVisible();

  await context.setOffline(true);
  // What the test answers would arrive even offline.
  cloud.isDown = true;
  await inList.click();
  await expect(page.getByText("Esta foto está en la nube")).toBeVisible();
  cloud.isDown = false;
  await context.setOffline(false);
  await expect(photo).toBeVisible();
  await context.setOffline(true);
  await page.reload();
  await expect(photo).toBeVisible();
});

test("shows what is left to upload and what the cloud turned down", async ({
  page,
  context,
}) => {
  const cloud = await fakeCloud(page);
  await page.goto("/ajustes");
  await page.evaluate(() => navigator.serviceWorker.ready);
  await signIn(page, "correcta");
  await expect(page.getByText("Todo lo tuyo está en la nube.")).toBeVisible();
  await expect(page.getByText("Última sincronización")).toBeVisible();

  await context.setOffline(true);
  await logTrip(page);
  await expect(page.getByText("Sin subir", { exact: true })).toBeVisible();
  await page.getByRole("link", { name: "Falta 1 registro por subir." }).click();
  const left = page.getByRole("status").filter({ hasText: "Falta 1 registro" });
  await expect(left).toContainText("cuando haya señal");
  const syncNow = page.getByRole("button", { name: "Sincronizar ahora" });
  await expect(syncNow).toBeDisabled();

  cloud.rejects = "trips";
  await context.setOffline(false);
  await expect(page.getByText("La nube no aceptó 1 registro")).toBeVisible();
  await page.getByRole("link", { name: "Salidas", exact: true }).click();
  await page.getByRole("link", { name: /la nube no aceptó/ }).click();

  await page.getByRole("link", { name: /^Salida \d/ }).click();
  await page.getByLabel("Notas").fill("Corregida");
  cloud.rejects = "";
  await page.getByRole("button", { name: "Guardar", exact: true }).click();
  await expect(page.getByText("Corregida")).toBeVisible();
  await page.getByRole("link", { name: "Ajustes" }).click();
  await expect(page.getByText("Todo lo tuyo está en la nube.")).toBeVisible();
  await syncNow.click();
  await expect(syncNow).toBeEnabled();
});
