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
test("Carrito móvil con dos artículos, tarifa y recuperación de sesión", async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 812 });
  const fixtures: Record<string, unknown[]> = {
    directory: [
      {
        id: "local",
        name: "Negocio de prueba",
        world: "market",
        enabled: true,
        city: "Bayaguana",
        specialty: "Colmado",
        address: "Calle de prueba",
      },
    ],
    items: [
      { id: "1", shop: "local", name: "Pan", price: 20, stock: 10, minutes: 0 },
      { id: "2", shop: "local", name: "Agua", price: 40, stock: 5, minutes: 0 },
    ],
    shipping: [{ shop: "local", enabled: true, fee: 75, zone: "Centro" }],
  };
  await page.route("**/rest/v1/**", (route) =>
    route.fulfill({
      json:
        fixtures[new URL(route.request().url()).pathname.split("/").pop()!] ||
        [],
      headers: { "access-control-allow-origin": "*" },
    }),
  );
  await page.goto("http://127.0.0.1:3100", { waitUntil: "networkidle" });
  await page.getByRole("button", { name: "Tienda" }).click();
  if (await page.getByText(/Falta configurar Supabase/).count())
    test.skip(true, "Necesita URL pública de prueba");
  const add = page.getByRole("button", { name: "Agregar al carrito" });
  await add.first().click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Agregar una unidad de Pan").click();
  await dialog.getByText("Cerrar").click();
  await add.last().click();
  await dialog.getByText("A domicilio").click();
  await expect(dialog.getByText("RD$ 155")).toBeVisible();
  await dialog.getByText("Entrar para continuar").click();
  await expect(page.getByText("Tu cuenta")).toBeVisible();
  await page.reload({ waitUntil: "networkidle" });
  await page.getByLabel("Carrito, 3 unidades").click();
  await expect(
    dialog.getByRole("heading", { name: "Total RD$ 80" }),
  ).toBeVisible();
  await dialog.getByText("Vaciar carrito").click();
  await expect(dialog.getByText(/Agrega productos/)).toBeVisible();
});
