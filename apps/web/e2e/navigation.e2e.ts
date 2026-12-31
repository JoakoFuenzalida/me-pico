import { devices, expect, test } from "@playwright/test";

test("moves between the four sections, and back", async ({ page }) => {
  await page.goto("/");
  for (const name of ["Spots", "Equipo", "Ajustes", "Salidas"]) {
    await page.getByRole("link", { name, exact: true }).click();
    await expect(page.getByRole("heading", { level: 1, name })).toBeVisible();
    await expect(page.getByRole("link", { name, exact: true })).toHaveAttribute(
      "aria-current",
      "page",
    );
  }
  await page.goBack();
  await expect(
    page.getByRole("heading", { level: 1, name: "Ajustes" }),
  ).toBeVisible();
});

test("offers Chrome's own install dialog when there is one", async ({
  page,
}) => {
  await page.goto("/ajustes");
  await page.evaluate(() => {
    const event = Object.assign(new Event("beforeinstallprompt"), {
      prompt: () => {
        window.dispatchEvent(new Event("appinstalled"));
        return Promise.resolve();
      },
    });
    window.dispatchEvent(event);
  });
  await page.getByRole("button", { name: "Instalar" }).click();
  await expect(page.getByText("Ya la tienes instalada.")).toBeVisible();
});

test.describe("on an iPhone", () => {
  test.use({ userAgent: devices["iPhone 15"].userAgent });

  test("explains how to add it to the home screen", async ({ page }) => {
    await page.goto("/salidas");
    await page.getByRole("link", { name: "Instalar en tu celular" }).click();
    await expect(page.getByText("Agregar a inicio")).toBeVisible();
  });
});
