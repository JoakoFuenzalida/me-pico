import { expect, test, type Page } from "@playwright/test";

const CLOUD = "https://cloud.test/auth/v1";
const user = { id: "00000000-0000-4000-8000-000000000001", aud: "" };
const email = "ana@example.com";
const headers = { "access-control-allow-origin": "*" };

/** Answers for the cloud: only one password is right, and refreshing never works. */
async function fakeCloud(page: Page, expires_in = 3600) {
  await page.route(`${CLOUD}/**`, async (route) => {
    const request = route.request();
    if (request.method() === "OPTIONS") {
      await route.fulfill({
        headers: {
          ...headers,
          "access-control-allow-headers": "*, authorization",
        },
      });
      return;
    }
    const body = (request.postDataJSON() ?? {}) as { password?: string };
    if (body.password === "correcta") {
      const session = { access_token: "a.b.c", refresh_token: "r", expires_in };
      const json = {
        ...session,
        token_type: "bearer",
        user: { ...user, email },
      };
      await route.fulfill({ headers, json });
      return;
    }
    const code = body.password
      ? "invalid_credentials"
      : "refresh_token_not_found";
    await route.fulfill({
      status: 400,
      headers,
      json: { error_code: code, msg: code },
    });
  });
}

async function signIn(page: Page, password: string) {
  await page.getByLabel("Correo").fill(email);
  await page.getByLabel("Contraseña").fill(password);
  await page.getByRole("button", { name: "Entrar" }).click();
}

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
