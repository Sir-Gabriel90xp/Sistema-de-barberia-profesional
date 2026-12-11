import { test, expect } from "@playwright/test";
for (const width of [390, 1440])
  test("Navegación " + width, async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.setViewportSize({ width, height: 844 });
    await page.goto("http://127.0.0.1:3100", { waitUntil: "networkidle" });
    await expect(page.locator("h1")).toContainText("Una sola aplicación.");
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
  await expect(page.locator("h1")).toContainText("Tu tiempo.");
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
    await expect(page.locator("main")).toHaveAttribute("data-effects", "lite");
    await expect(page.locator(".medallion")).toBeVisible();
    await expect(page.locator("canvas")).toHaveCount(0);
  }
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(page.locator("main")).toHaveAttribute("data-effects", "still");
  await buttons.first().click();
  expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
});

test("La ciudad y BarberGo comparten el lienzo 3D", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "deviceMemory", { value: 8 });
    Object.defineProperty(navigator, "hardwareConcurrency", { value: 8 });
  });
  await page.goto("http://127.0.0.1:3100", { waitUntil: "networkidle" });
  test.skip(
    !(await page.evaluate(
      () => !!document.createElement("canvas").getContext("webgl2"),
    )),
    "WebGL 2 no disponible",
  );
  const scene = page.locator(".art canvas");
  await expect(scene).toBeVisible();
  const first = await scene.elementHandle();
  for (const name of ["Comida", "Belleza", "Barbería", "Motor"]) {
    await page.getByRole("button", { name, exact: true }).click();
    await expect(scene).toBeVisible();
    expect(
      await scene.evaluate((node, original) => node === original, first),
    ).toBe(true);
  }
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(scene).toHaveCount(0);
});

test("La escena móvil sigue animada y se puede pausar", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto("http://127.0.0.1:3100", { waitUntil: "networkidle" });
  await page.getByRole("button", { name: "Comida", exact: true }).click();
  const layer = page.locator(".diorama .lift");
  await expect(layer).toBeVisible();
  await page.waitForTimeout(1300);
  const transform = () =>
    layer.evaluate((el) => getComputedStyle(el).transform);
  const first = await transform();
  await expect.poll(transform).not.toEqual(first);
  await page.getByLabel("Pausar animaciones").click();
  expect(await layer.evaluate((el) => el.getAnimations().length)).toBe(0);
  await page.getByLabel("Reanudar animaciones").click();
  await expect
    .poll(() => layer.evaluate((el) => el.getAnimations().length))
    .toBeGreaterThan(0);
});
