import { test, expect } from "@playwright/test";

test.describe("smoke", () => {
  test("login page renders", async ({ page }) => {
    await page.goto("/login");
    await expect(page.getByText("Bienvenido")).toBeVisible();
    await expect(page.getByLabel("Nombre de usuario")).toBeVisible();
    await expect(page.getByLabel("Contraseña")).toBeVisible();
  });

  for (const width of [320, 375, 390, 430, 768, 1440]) {
    test(`login layout at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 800 });
      await page.goto("/login");
      await expect(page.getByText("Horas")).toBeVisible();
      const body = page.locator("body");
      const box = await body.boundingBox();
      expect(box?.width).toBeGreaterThan(0);
    });
  }
});
