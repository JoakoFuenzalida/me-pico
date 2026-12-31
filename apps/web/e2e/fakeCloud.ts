import type { Page } from "@playwright/test";

const CLOUD = "https://cloud.test";
const user = { id: "00000000-0000-4000-8000-000000000001", aud: "" };
export const email = "ana@example.com";
/** A 1 x 1 picture. */
export const PIXEL = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
  "base64",
);
const headers = { "access-control-allow-origin": "*" };

/** Answers for the cloud: only one password is right, refreshing never works, and any row gets in and stays. */
export async function fakeCloud(page: Page, expires_in = 3600) {
  const cloud = { isDown: false, rejects: "", received: [] as string[] };
  const stored: Record<string, Map<string, object>> = {};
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
    if (request.url().includes("/storage/")) {
      if (cloud.isDown) await route.fulfill({ status: 503, headers, json: {} });
      else if (request.method() === "GET")
        await route.fulfill({ headers, body: PIXEL, contentType: "image/png" });
      else {
        cloud.received.push("a picture");
        await route.fulfill({ headers, json: { Id: "", Key: "" } });
      }
      return;
    }
    const table = /rest\/v1\/(\w+)/.exec(request.url())?.[1];
    if (table && cloud.isDown) {
      await route.fulfill({ status: 503, headers, json: {} });
      return;
    }
    if (table) {
      const kept = (stored[table] ??= new Map<string, object>());
      if (request.method() === "GET") {
        await route.fulfill({ headers, json: [...kept.values()] });
        return;
      }
      const rows = request.postDataJSON() as { id: string }[];
      if (table === cloud.rejects) {
        const json = { code: "23514", message: "Not valid" };
        await route.fulfill({ status: 400, headers, json });
        return;
      }
      for (const row of rows) {
        cloud.received.push(table);
        kept.set(row.id, { ...row, rev: cloud.received.length });
      }
      await route.fulfill({ headers, json: rows });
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
  return cloud;
}

export async function signIn(page: Page, password: string) {
  await page.getByLabel("Correo").fill(email);
  await page.getByLabel("Contraseña").fill(password);
  await page.getByRole("button", { name: "Entrar" }).click();
}
