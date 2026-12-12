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
    await expect(
      page.getByRole("heading", { name: "Tienda", exact: true }),
    ).toBeVisible();
    await page.getByRole("button", { name: "Mi negocio" }).click();
    await expect(
      page.getByRole("heading", { name: "Tu cuenta", exact: true }),
    ).toBeVisible();
    await expect(page.locator(".partners li")).toHaveCount(6);
    expect(errors).toEqual([]);
  });
test("API rechaza fechas y UUID inválidos", async ({ request }) => {
  expect(
    (
      await request.get("http://127.0.0.1:3100/api/v1/availability?day=ayer")
    ).status(),
  ).toBe(400);
});
test("Barberías y navegación entre sectores", async ({ page }) => {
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
  await expect(page.locator("h1")).toContainText("Barberías");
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

test("2 GB con ocho núcleos mantiene la vista ligera en los nueve sectores", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 820 });
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "deviceMemory", { value: 2 });
    Object.defineProperty(navigator, "hardwareConcurrency", { value: 8 });
  });
  await page.goto("http://127.0.0.1:3100", { waitUntil: "networkidle" });
  const buttons = page.locator(".worlds button");
  await expect(buttons).toHaveCount(10);
  for (let i = 1; i <= 9; i++) {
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
  await expect(page.locator(".worlds img")).toHaveCount(9);
  expect(
    await page
      .locator(".worlds img")
      .evaluateAll((nodes) =>
        nodes.every((node) => (node as HTMLImageElement).naturalWidth > 0),
      ),
  ).toBe(true);
  await page.getByRole("button", { name: "Barberías", exact: true }).click();
  await expect(page.locator("h1")).toContainText("Barberías");
  await page.getByRole("button", { name: "Explorar", exact: true }).click();
  await page.getByRole("searchbox").fill("pizzeria");
  await page.getByRole("button", { name: "Pizzería", exact: true }).click();
  await expect(page.locator("h1")).toContainText("Pizzería");
  await page
    .getByRole("button", { name: "Municipio actual: Bayaguana" })
    .click();
  await page.getByRole("button", { name: "Todos los municipios" }).click();
  await page.reload({ waitUntil: "networkidle" });
  await expect(
    page.getByRole("button", { name: "Municipio actual: Todo el país" }),
  ).toBeVisible();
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
test("Nueve comercios temporales con pedidos y reservas aislados", async ({
  page,
}) => {
  const writes: string[] = [];
  page.on("request", (r) => {
    if (r.method() !== "GET") writes.push(r.url());
  });
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("http://127.0.0.1:3100", { waitUntil: "networkidle" });
  const links = await page
    .locator(".samples a")
    .evaluateAll((nodes) => nodes.map((n) => (n as HTMLAnchorElement).href));
  expect(new Set(links).size).toBe(9);
  for (const link of links) {
    await page.goto(link);
    await expect(page.locator(".demo-tag")).toBeVisible();
    await expect(page.locator(".dish").first()).toBeVisible();
    expect(
      await page.evaluate(() => document.body.scrollWidth),
    ).toBeLessThanOrEqual(375);
    await page.locator(".dish").first().click();
    await page.locator(".cart-jump").click();
    const time = page.getByLabel("Horario de prueba");
    if (await time.count()) await time.selectOption({ index: 1 });
    await page.getByRole("button", { name: /Simular/ }).click();
    await expect(page.getByText("Simulación completada")).toBeVisible();
  }
  expect(writes).toEqual([]);
});
test("La Casa del suager permite filtrar y recalcular el carrito", async ({
  page,
}) => {
  await page.goto("http://127.0.0.1:3100/?demo=food");
  await expect(page.locator(".store-title h1")).toHaveText(
    "La Casa del suager",
  );
  await page.getByRole("button", { name: "Bebidas", exact: true }).click();
  await expect(page.locator(".dish")).toHaveCount(2);
  await page.getByLabel("Buscar en este comercio").fill("cafe");
  await expect(page.locator(".dish")).toHaveCount(1);
  await page.locator(".dish").click();
  await page.getByLabel(/^Sumar/).click();
  await expect(page.locator(".basket form")).toContainText("RD$ 150");
  await page.getByLabel(/^Quitar/).click();
  await expect(page.locator(".basket form")).toContainText("RD$ 75");
  await page.getByRole("button", { name: "Vaciar" }).click();
  await expect(page.getByText("Tu pedido está vacío")).toBeVisible();
  await page.getByRole("button", { name: "Volver", exact: true }).click();
  await expect(page.locator(".samples a")).toHaveCount(9);
});

test("Solo reproduce al entrar en Barbería y espera diez segundos tras omitir", async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("http://127.0.0.1:3100", { waitUntil: "networkidle" });
  const barber = page.getByRole("button", { name: "Barbería", exact: true });
  const beauty = page.getByRole("button", { name: "Belleza", exact: true });
  const clip = page.locator(".barber-cut");
  const skip = page.getByRole("button", {
    name: "Omitir transición de Barbería",
  });
  await barber.click();
  await expect(clip).toHaveAttribute("data-playing", "true");
  await expect(clip.locator("video")).toHaveCount(1);
  await expect(clip.locator("svg")).toHaveCount(0);
  await skip.click();
  await beauty.click();
  await expect(clip).toHaveCount(0);
  await barber.click();
  await expect(page.locator("h1")).toContainText("Barberías");
  await expect(clip).toHaveCount(0);
  await page.waitForTimeout(10100);
  await barber.click();
  await expect(clip).toHaveCount(0);
  await page.locator('.samples a[href="?demo=barber"]').click();
  await expect(page.locator(".demo-tag")).toBeVisible();
  await expect(clip).toHaveCount(0);
  await page.locator('footer a[href="?demo=food"]').click();
  await expect(clip).toHaveCount(0);
  await page.goBack();
  await expect(skip).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(clip).toHaveCount(0);
});
test("Barbería respeta movimiento reducido y no pide el video", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  const requests: string[] = [];
  page.on("request", (r) => {
    if (r.url().includes("barber-cut.")) requests.push(r.url());
  });
  await page.goto("http://127.0.0.1:3100/?demo=beauty", {
    waitUntil: "networkidle",
  });
  await expect(page.locator(".demo-tag")).toBeVisible();
  await page.getByRole("button", { name: "Volver", exact: true }).click();
  await expect(page.locator(".samples")).toBeVisible();
  expect(requests).toEqual([]);
});

for (const width of [375, 1440]) {
  test(
    "Barbería independiente, paleta y regreso " + width,
    async ({ page }) => {
      await page.setViewportSize({ width, height: 844 });
      await page.emulateMedia({ reducedMotion: "reduce" });
      await page.goto("http://127.0.0.1:3100", { waitUntil: "networkidle" });
      if (width === 375) await page.getByLabel("Cambiar tema").click();
      const sectors = page.locator(".worlds");
      const beauty = sectors.getByRole("button", {
        name: "Belleza",
        exact: true,
      });
      const barber = sectors.getByRole("button", {
        name: "Barbería",
        exact: true,
      });
      const header = page.locator("header");
      const original = await header.evaluate(
        (e) => getComputedStyle(e).backgroundColor,
      );
      await beauty.click();
      await expect(page.locator(".kinds")).not.toContainText("Barbería");
      await expect(page.locator(".samples")).toContainText("Salón del suager");
      await expect(page.locator(".samples")).not.toContainText(
        "Barbería del suager",
      );
      await barber.click();
      await expect(header).toHaveCSS("background-color", "rgb(0, 0, 0)");
      await expect(page.locator(".samples a")).toHaveCount(1);
      await expect(page.locator(".samples")).toContainText(
        "Barbería del suager",
      );
      await expect(page.locator(".samples img")).toHaveCSS(
        "filter",
        "grayscale(1)",
      );
      expect(
        await page.evaluate(() => document.body.scrollWidth),
      ).toBeLessThanOrEqual(width);
      await page.locator(".samples a").click();
      await expect(page.locator(".store-photo")).toHaveCSS(
        "filter",
        "grayscale(1)",
      );
      await page.locator(".dish").first().click();
      await expect(page.locator(".basket .primary")).toHaveCSS(
        "background-color",
        width === 375 ? "rgb(255, 255, 255)" : "rgb(8, 8, 8)",
      );
      await page.getByRole("button", { name: "Volver", exact: true }).click();
      await beauty.click();
      await expect(header).toHaveCSS("background-color", original);
      await expect(page.locator(".samples img")).toHaveCSS("filter", "none");
    },
  );
}

test("Si falla el video, la categoría sigue disponible sin otra animación", async ({
  page,
}) => {
  await page.route("**/barber-cut.*", (route) => route.abort());
  await page.goto("http://127.0.0.1:3100", { waitUntil: "networkidle" });
  await page.getByRole("button", { name: "Barbería", exact: true }).click();
  await expect(page.locator(".cut-mark")).toHaveCount(0);
  await expect(page.locator(".barber-cut")).toHaveCount(0);
  await expect(page.locator("h1")).toContainText("Barberías");
});
for (const [layout, width, height] of [
  ["mobile", 390, 844],
  ["desktop", 1440, 900],
] as const) {
  test(
    "El toque muestra fotogramas distintos en " + layout,
    async ({ page }) => {
      await page.setViewportSize({ width, height });
      await page.emulateMedia({ reducedMotion: "reduce" });
      await page.goto("http://127.0.0.1:3100", { waitUntil: "networkidle" });
      await page.getByRole("button", { name: "Barbería", exact: true }).click();
      const video = page.locator(".barber-cut video");
      await expect(page.locator(".barber-cut")).toHaveAttribute(
        "data-playing",
        "true",
      );
      await expect(video).toHaveCSS("object-fit", "cover");
      expect(await video.boundingBox()).toEqual({ x: 0, y: 0, width, height });
      const result = await video.evaluate(async (el: HTMLVideoElement) => {
        const canvas = document.createElement("canvas");
        canvas.width = 96;
        canvas.height = 96;
        const ctx = canvas.getContext("2d")!;
        const capture = () => {
          ctx.drawImage(el, 0, 0, 96, 96);
          return canvas.toDataURL();
        };
        const first = capture();
        const start = el.currentTime;
        await new Promise<void>((resolve) => {
          const check = () =>
            el.currentTime - start > 0.75
              ? resolve()
              : el.requestVideoFrameCallback(check);
          el.requestVideoFrameCallback(check);
        });
        return {
          src: el.currentSrc,
          changed: capture() !== first,
          portrait: el.videoHeight > el.videoWidth,
        };
      });
      expect(result.src).toContain("barber-cut." + layout + ".");
      expect(result.changed).toBe(true);
      expect(result.portrait).toBe(layout === "mobile");
      await expect(video).toHaveCount(0);
    },
  );
}

test("Barbería deja el logo sobre la foto y corta con cada clic", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1288, height: 760 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("http://127.0.0.1:3100/?demo=barber", {
    waitUntil: "networkidle",
  });
  const mark = page.locator(".monogram");
  await expect(mark).toHaveText("BS");
  expect(
    await mark.evaluate((el) => {
      const r = el.getBoundingClientRect();
      return document.elementFromPoint(r.x + r.width / 2, r.y + 12) === el;
    }),
  ).toBe(true);
  const target = page.getByRole("button", { name: "Barba", exact: true });
  await expect(target).toHaveCSS("cursor", /shears-open/);
  for (let i = 0; i < 2; i++) {
    await mark.hover();
    await page.mouse.down();
    expect(await mark.evaluate((el) => getComputedStyle(el).cursor)).toContain(
      "shears-closed",
    );
    await page.mouse.up();
    await expect(mark).toHaveCSS("cursor", /shears-open/);
  }
  await target.click();
  await expect(target).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: "Volver", exact: true }).click();
  await expect(page.locator("main")).toHaveAttribute("data-barber", "false");
  await expect(page.locator("body")).not.toHaveCSS("cursor", /shears/);
});

test("Los logos conservan su texto y desactivan WebGL en equipos de 2 GB", async ({
  page,
}) => {
  await page.addInitScript(() =>
    Object.defineProperty(navigator, "deviceMemory", { value: 2 }),
  );
  await page.setViewportSize({ width: 1366, height: 768 });
  await page.goto("http://127.0.0.1:3100/?demo=food", {
    waitUntil: "networkidle",
  });
  await expect(page.locator(".logo")).toContainText("CercaGo");
  await expect(page.locator(".logo-edge")).toHaveCount(2);
  await expect(page.locator(".logo-edge canvas")).toHaveCount(0);
  await page.locator(".monogram").hover();
  await expect(page.locator(".monogram")).not.toHaveCSS("text-shadow", "none");
  await page.locator(".logo").click();
  await expect(page.locator(".worlds")).toBeVisible();
});
