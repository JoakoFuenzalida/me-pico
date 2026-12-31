import { expect, test, type Page } from "@playwright/test";
import { PIXEL } from "./fakeCloud";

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
  await expect(page.getByText("Falta el fondo del mapa")).toBeVisible();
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

const LAND = "#33aa77";

/** A piece of the map that is all land, written by hand in the format of vector tiles. */
const landTile = Buffer.from([
  ...[0x1a, 31, 0x78, 2, 0x0a, 4, ...Buffer.from("land")],
  ...[0x28, 0x80, 0x20, 0x12, 18, 0x18, 3, 0x22, 14],
  ...[9, 0, 0, 26, 0x80, 0x40, 0, 0, 0x80, 0x40, 0xff, 0x3f, 0, 15],
]);

/** With the same kinds of files as the real one: icons, letters, drawings and pictures. */
const landMap = {
  version: 8,
  sprite: "https://tiles.openfreemap.org/icons",
  glyphs: "https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf",
  sources: {
    land: {
      type: "vector",
      maxzoom: 14,
      tiles: ["https://tiles.openfreemap.org/land/{z}/{x}/{y}.pbf"],
    },
    relief: {
      type: "raster",
      maxzoom: 6,
      tiles: ["https://tiles.openfreemap.org/relief/{z}/{x}/{y}.png"],
    },
  },
  layers: [
    { id: "relief", type: "raster", source: "relief" },
    {
      id: "land",
      type: "fill",
      source: "land",
      "source-layer": "land",
      paint: { "fill-color": LAND, "fill-antialias": false },
    },
    {
      id: "names",
      type: "symbol",
      source: "land",
      "source-layer": "land",
      layout: { "text-field": "a", "text-font": ["Noto Sans Regular"] },
    },
  ],
};

/** The color in the middle of the map, as it is seen. */
async function colorOf(page: Page): Promise<string> {
  const shot = (await mapOf(page).screenshot()).toString("base64");
  return page.evaluate(async (shot) => {
    const image = new Image();
    image.src = `data:image/png;base64,${shot}`;
    await image.decode();
    const canvas = document.createElement("canvas");
    canvas.width = image.width;
    canvas.height = image.height;
    const context = canvas.getContext("2d");
    context?.drawImage(image, 0, 0);
    const middle = [image.width / 2, image.height / 2] as const;
    const [r = 0, g = 0, b = 0] =
      context?.getImageData(...middle, 1, 1).data ?? [];
    return `#${[r, g, b].map((part) => part.toString(16).padStart(2, "0")).join("")}`;
  }, shot);
}

test("keeps an area of the map, and shows it in airplane mode", async ({
  page,
  context,
}) => {
  await context.unroute("https://tiles.openfreemap.org/**");
  const asked = new Set<string>();
  await context.route("https://tiles.openfreemap.org/**", (route) => {
    const headers = { "access-control-allow-origin": "*" };
    const [, kind = ""] = new URL(route.request().url()).pathname.split("/");
    asked.add(kind);
    if (kind === "styles") return route.fulfill({ headers, json: landMap });
    if (kind.endsWith(".json")) return route.fulfill({ headers, json: {} });
    if (kind === "fonts") return route.fulfill({ headers, body: "" });
    const body = kind === "land" ? landTile : PIXEL;
    return route.fulfill({ headers, body });
  });
  await page.goto("/spots");
  await page.waitForFunction(() => navigator.serviceWorker.controller);
  await page.getByRole("link", { name: "Guardar el mapa" }).click();

  const save = page.getByRole("button", { name: "Guardar esta zona" });
  await expect(page.getByText("Es mucho para una sola vez")).toBeVisible();
  await expect(save).toBeDisabled();
  // The map itself gets each kind of file through the same place.
  const kinds = ["styles", "land", "relief", "fonts", "icons@2x.json"];
  await expect.poll(() => [...asked]).toEqual(expect.arrayContaining(kinds));
  await expect.poll(() => colorOf(page)).toBe(LAND);
  await expect(page.getByText("Falta el fondo del mapa")).toBeHidden();

  const zoomIn = page.getByRole("button", { name: "Acercar", exact: true });
  for (let step = 0; step < 6; step++) await zoomIn.click();
  await expect(page.getByText(/Se ven unos \d+ por \d+ km/)).toBeVisible();
  await page.getByLabel("Nombre de la zona").fill("Laguna inventada");
  await save.click();
  await expect(page.getByText("Ya puedes ver esa zona")).toBeVisible();
  await expect(page.getByText(/^\d+(,\d)? MB, guardada el/)).toBeVisible();

  await context.unroute("https://tiles.openfreemap.org/**");
  await context.setOffline(true);
  await page.reload();
  for (let step = 0; step < 6; step++) await zoomIn.click();
  await expect.poll(() => colorOf(page)).toBe(LAND);
  // Without what was kept, the same place is empty.
  await page.getByRole("button", { name: "Borrar Laguna inventada" }).click();
  await page.getByRole("button", { name: "Sí, borrar" }).click();
  await expect(page.getByText("Zonas guardadas")).toBeHidden();
  await page.reload();
  await expect(page.getByText("Falta el fondo del mapa")).toBeVisible();
  expect(await colorOf(page)).not.toBe(LAND);
});
