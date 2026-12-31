import { expect, test, type Page } from "@playwright/test";
import { email, fakeCloud, signIn } from "./fakeCloud";

async function logTrip(page: Page) {
  await page.getByRole("link", { name: "Salidas", exact: true }).click();
  await page.getByRole("link", { name: "Registrar salida" }).click();
  await page.getByRole("radio", { name: "No" }).check();
  await page.getByRole("button", { name: "Guardar" }).click();
  await expect(page.getByText("sin pique")).toBeVisible();
}

test("signs in, keeps working in airplane mode and signs out", async ({
  page,
  context,
}) => {
  await fakeCloud(page);
  await page.goto("/ajustes");
  await page.evaluate(() => navigator.serviceWorker.ready);

  await signIn(page, "mala");
  await expect(page.getByRole("alert")).toContainText("no coinciden");
  await signIn(page, "correcta");
  await expect(page.getByText(`Entraste como ${email}.`)).toBeVisible();

  await context.setOffline(true);
  await page.reload();
  await expect(page.getByText(`Entraste como ${email}.`)).toBeVisible();
  await logTrip(page);

  await page.getByRole("link", { name: "Ajustes" }).click();
  await page.getByRole("button", { name: "Cerrar sesión" }).click();
  await expect(page.getByText("Hay 1 registro que no está")).toBeVisible();
  await page.getByRole("button", { name: "Cancelar" }).click();
  await page.getByRole("button", { name: "Cerrar sesión" }).click();
  await page.getByRole("button", { name: "Sí, borrar" }).click();
  await expect(page.getByRole("button", { name: "Entrar" })).toBeVisible();
  await page.getByRole("link", { name: "Salidas", exact: true }).click();
  await expect(page.getByText("Aquí van a quedar tus salidas")).toBeVisible();
});

test("an expired session does not stop logging, and asks to sign in again", async ({
  page,
}) => {
  await fakeCloud(page, -1);
  await page.goto("/ajustes");
  await signIn(page, "correcta");
  await expect(page.getByText(`Entraste como ${email}.`)).toBeVisible();

  await logTrip(page);
  await page.reload();
  await expect(page.getByText("sin pique")).toBeVisible();

  await expect(page.getByRole("link", { name: /sesión venció/ })).toBeVisible();
  // The latest one answers first.
  await fakeCloud(page);
  await page.getByRole("link", { name: "Ajustes" }).click();
  await expect(page.getByText("Tu sesión venció.")).toBeVisible();
  await expect(page.getByLabel("Correo")).toHaveValue(email);
  await signIn(page, "correcta");
  await expect(page.getByText("Tu sesión venció.")).toBeHidden();
  await expect(page.getByText(`Entraste como ${email}.`)).toBeVisible();
});

test("without signal, signing in says so", async ({ page, context }) => {
  await page.goto("/ajustes");
  await context.setOffline(true);
  await signIn(page, "correcta");
  await expect(page.getByRole("alert")).toContainText("cuando tengas señal");
});
