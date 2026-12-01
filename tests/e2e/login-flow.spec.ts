import { test, expect } from "@playwright/test";

test.describe("flujo local demo", () => {
  test("login con admin demo y llegar a cambiar contraseña", async ({
    page,
  }) => {
    test.setTimeout(60_000);
    await page.goto("http://127.0.0.1:3000/login");
    await expect(page.getByRole("heading", { name: /bienvenido/i })).toBeVisible({
      timeout: 20_000,
    });

    await page.locator("#username").fill("admin");
    await page.locator("#password").fill("TempPassword123!");
    await page.getByRole("button", { name: /ingresar/i }).click();

    await expect(page).toHaveURL(/cambiar-contrasena/, { timeout: 30_000 });
    await expect(page.locator("body")).toContainText(/contraseña/i);
  });
});
