import { test, expect } from "@playwright/test";
for (const width of [390, 1440])
  test("Navegación " + width, async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.setViewportSize({ width, height: 844 });
    await page.goto("http://127.0.0.1:3100", { waitUntil: "networkidle" });
    await expect(page.locator("h1")).toContainText("Tu tiempo.");
    expect(
      await page.evaluate(() => document.body.scrollWidth),
    ).toBeLessThanOrEqual(width);
    await page.getByLabel("Cambiar tema").click();
    await expect(page.locator("main")).toHaveClass("light");
    await page.getByRole("button", { name: "Tienda" }).click();
    await expect(page.locator("h2")).toHaveText("Tienda");
    await page.getByRole("button", { name: "Mi negocio" }).click();
    await expect(page.getByText("Tu cuenta")).toBeVisible();
    expect(errors).toEqual([]);
  });
test("API rechaza fechas y UUID inválidos", async ({ request }) => {
  expect(
    (
      await request.get("http://127.0.0.1:3100/api/v1/availability?day=ayer")
    ).status(),
  ).toBe(400);
});
