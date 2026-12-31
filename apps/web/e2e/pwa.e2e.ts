import { appendFile, readFile, writeFile } from "node:fs/promises";
import { expect, test, type Page } from "@playwright/test";

async function openAndCache(page: Page) {
  await page.goto("/");
  await page.evaluate(() => navigator.serviceWorker.ready);
}

test("opens in airplane mode, even on a route it never visited", async ({
  page,
  context,
}) => {
  await openAndCache(page);
  await context.setOffline(true);

  await page.reload();
  await expect(page.getByRole("heading", { name: "Salidas" })).toBeVisible();

  await page.goto("/salidas/creada-sin-senal");
  await expect(
    page.getByRole("heading", { name: "No encontramos esta página" }),
  ).toBeVisible();
});

test("the browser finds nothing that blocks installing", async ({
  page,
  context,
}) => {
  await openAndCache(page);
  const devtools = await context.newCDPSession(page);
  const { installabilityErrors } = await devtools.send(
    "Page.getInstallabilityErrors",
  );
  // Playwright contexts are incognito, where Chrome never allows installing.
  expect(
    installabilityErrors
      .map((e) => e.errorId)
      .filter((id) => id !== "in-incognito"),
  ).toEqual([]);
});

test("offers a new version and reloads only when asked", async ({ page }) => {
  const worker = new URL("../dist/sw.js", import.meta.url);
  const original = await readFile(worker);
  try {
    await openAndCache(page);
    await page.reload();
    await expect(page.getByText("Hay una versión nueva")).toBeHidden();

    await appendFile(worker, "\n// next version\n");
    await page.evaluate(async () =>
      (await navigator.serviceWorker.ready).update(),
    );
    await expect(page.getByText("Hay una versión nueva")).toBeVisible();

    const reloaded = page.waitForEvent("load");
    await page.getByRole("button", { name: "Actualizar" }).click();
    await reloaded;
    await expect(page.getByText("Hay una versión nueva")).toBeHidden();
  } finally {
    await writeFile(worker, original);
  }
});
