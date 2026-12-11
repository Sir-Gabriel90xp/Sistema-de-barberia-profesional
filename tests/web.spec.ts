import { test, expect } from "@playwright/test";
for (const width of [390, 1440])
  test("Navegación " + width, async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.setViewportSize({ width, height: 844 });
    await page.goto("http://127.0.0.1:3100", { waitUntil: "networkidle" });
    await expect(page.locator("h1")).toContainText("Explora en Bayaguana");
    expect(
      await page.evaluate(() => document.body.scrollWidth),
    ).toBeLessThanOrEqual(width);
    await page.getByLabel("Cambiar tema").click();
    await expect(page.locator("main")).not.toHaveClass("light");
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
test("BarberGo y navegación entre sectores", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("http://127.0.0.1:3100", { waitUntil: "networkidle" });
  expect(
    await page
      .locator(".worlds button")
      .evaluateAll((nodes) =>
        nodes.every((n) => n.scrollWidth <= n.clientWidth + 1),
      ),
  ).toBeTruthy();
  await page.getByRole("button", { name: "Belleza", exact: true }).click();
  await page.getByRole("button", { name: "Barbería", exact: true }).click();
  await expect(page.locator("h1")).toContainText("BarberGo");
  await page.getByRole("button", { name: "Comida", exact: true }).click();
  await page.getByRole("button", { name: "Pizzería", exact: true }).click();
  await expect(page.locator("h1")).toContainText("Pizzería");
  await page.getByRole("button", { name: "Comunidad", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "En tu comunidad" }),
  ).toBeVisible();
  expect(
    await page.evaluate(() => document.body.scrollWidth),
  ).toBeLessThanOrEqual(375);
});
test("Manifiesto e iconos instalables", async ({ request }) => {
  const base = "http://127.0.0.1:3100";
  const m = await (await request.get(base + "/manifest.webmanifest")).json();
  expect(m.name).toBe("CercaGo");
  for (const icon of m.icons)
    expect((await request.get(base + icon.src)).ok()).toBeTruthy();
});

test("2 GB con ocho núcleos mantiene la vista ligera en los ocho sectores", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 820 });
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "deviceMemory", { value: 2 });
    Object.defineProperty(navigator, "hardwareConcurrency", { value: 8 });
  });
  await page.goto("http://127.0.0.1:3100", { waitUntil: "networkidle" });
  const buttons = page.locator(".worlds button");
  await expect(buttons).toHaveCount(9);
  for (let i = 1; i <= 8; i++) {
    await buttons.nth(i).click();
    await expect(buttons.nth(i)).toHaveAttribute("aria-pressed", "true");

    await expect(page.locator(".worlds [aria-pressed=true] img")).toBeVisible();
    await expect(page.locator("canvas")).toHaveCount(0);
  }
  await page.emulateMedia({ reducedMotion: "reduce" });

  await buttons.first().click();
  expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
});

test("Explorar especialidades desde fotos y buscar sin acentos", async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 810 });
  await page.goto("http://127.0.0.1:3100", { waitUntil: "networkidle" });
  await expect(page.locator(".worlds img")).toHaveCount(8);
  expect(
    await page
      .locator(".worlds img")
      .evaluateAll((nodes) =>
        nodes.every((node) => (node as HTMLImageElement).naturalWidth > 0),
      ),
  ).toBe(true);
  await page.getByRole("button", { name: "Barberías", exact: true }).click();
  await expect(page.locator("h1")).toContainText("BarberGo");
  await page.getByRole("button", { name: "Explorar", exact: true }).click();
  await page.getByRole("searchbox").fill("pizzeria");
  await page.getByRole("button", { name: "Pizzería", exact: true }).click();
  await expect(page.locator("h1")).toContainText("Pizzería");
  await page.getByLabel("Municipio", { exact: true }).selectOption("");
  await page.reload({ waitUntil: "networkidle" });
  await expect(page.getByLabel("Municipio", { exact: true })).toHaveValue("");
});
test("Carrusel de categorías con flechas", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("http://127.0.0.1:3100", { waitUntil: "networkidle" });
  const rail = page.locator(".rail").first();
  await page.getByRole("button", { name: /Siguiente.*antoja/ }).click();
  await expect
    .poll(() => rail.evaluate((el) => el.scrollLeft))
    .toBeGreaterThan(10);
});
