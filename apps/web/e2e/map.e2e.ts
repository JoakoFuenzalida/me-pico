import { expect, test, type Page } from "@playwright/test";

// Without animations, each zoom is immediate.
test.use({ contextOptions: { reducedMotion: "reduce" } });

// The tests never call the map provider: a plain background stands in for it.
test.beforeEach(async ({ context }) => {
  await context.route("https://tiles.openfreemap.org/**", (route) =>
    route.fulfill({
      headers: { "access-control-allow-origin": "*" },
      json: {
        version: 8,
        sources: {},
        layers: [
          {
            id: "sea",
            type: "background",
            paint: { "background-color": "#9cc" },
          },
        ],
      },
    }),
  );
});

/** The map with its pins, which have the same names as the list below. */
const mapOf = (page: Page) => page.locator(".maplibregl-map");

async function zoomInAndPick(page: Page) {
  const pick = page.getByRole("button", { name: "Poner el pin aquí" });
  const zoomIn = page.getByRole("button", { name: "Acercar", exact: true });
  await expect(async () => {
    await zoomIn.click();
    await expect(pick).toBeVisible({ timeout: 100 });
  }).toPass({ intervals: [50] });
  await pick.click();
}

test("sets a pin from home, sees it on the map, and moves it", async ({
  page,
}) => {
  await page.goto("/spots/nuevo");
  await page.getByRole("button", { name: "Marcar en el mapa" }).click();
  // Too far out to be a point: it asks to zoom in first.
  await expect(
    page.getByRole("button", { name: "Acerca más el mapa" }),
  ).toBeDisabled();
  await zoomInAndPick(page);
  await expect(page.getByText("A mano, en el mapa")).toBeVisible();
  await page.getByLabel("Nombre").fill("Laguna inventada");
  await page.getByRole("button", { name: "Guardar" }).click();

  await page.getByRole("link", { name: "Spots", exact: true }).click();
  await mapOf(page).getByRole("link", { name: "Laguna inventada" }).click();
  await page.getByRole("link", { name: "Editar spot" }).click();

  const readPoint = () =>
    page.evaluate(
      () =>
        new Promise<{ lat: number; lng: number; source: string }>((resolve) => {
          const open = indexedDB.open("me-pico");
          open.onsuccess = () => {
            const all = open.result
              .transaction("spots")
              .objectStore("spots")
              .getAll();
            all.onsuccess = () => {
              open.result.close();
              const [spot] = all.result as {
                lat: number;
                lng: number;
                source: string;
              }[];
              if (spot) resolve(spot);
            };
          };
        }),
    );
  const before = await readPoint();
  await page.getByRole("button", { name: "Mover en el mapa" }).click();
  await page.getByRole("region", { name: "Mapa" }).press("ArrowUp");
  await page.getByRole("button", { name: "Poner el pin aquí" }).click();
  await page.getByRole("button", { name: "Guardar" }).click();
  await expect(
    page.getByRole("heading", { name: "Laguna inventada" }),
  ).toBeVisible();
  const after = await readPoint();
  expect(after.source).toBe("pin");
  expect(after.lat).toBeGreaterThan(before.lat);
  expect(after.lng).toBeCloseTo(before.lng, 4);
});

test("in airplane mode the spots stay, without the background", async ({
  page,
  context,
}) => {
  await context.grantPermissions(["geolocation"]);
  await context.setGeolocation({ latitude: -30, longitude: -75, accuracy: 5 });
  await page.goto("/spots/nuevo");
  await page.waitForFunction(() => navigator.serviceWorker.controller);
  await context.unroute("https://tiles.openfreemap.org/**");
  await context.setOffline(true);

  await page.getByRole("button", { name: "Marcar donde estoy" }).click();
  await page.getByLabel("Nombre").fill("Roca inventada");
  await page.getByRole("button", { name: "Guardar" }).click();
  await expect(
    page.getByText("No se pudo cargar el fondo del mapa"),
  ).toBeVisible();
  await page.getByRole("link", { name: "Spots", exact: true }).click();
  await mapOf(page).getByRole("link", { name: "Roca inventada" }).click();
  await expect(
    page.getByRole("heading", { name: "Roca inventada" }),
  ).toBeVisible();
});

test("a phone that cannot draw the map still shows the spots page", async ({
  page,
}) => {
  await page.addInitScript(() => {
    HTMLCanvasElement.prototype.getContext = () => null;
  });
  await page.goto("/spots/nuevo");
  await page.getByRole("button", { name: "Marcar en el mapa" }).click();
  await expect(page.getByText("No se pudo abrir el mapa")).toBeVisible();
  await expect(page.getByLabel("Nombre")).toBeVisible();
});
