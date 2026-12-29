import { test, expect } from "@playwright/test";
test("partida, rotación y recuperación", async ({ page }) => {
  page.on("pageerror", (err) => console.log(err.message));
  page.on("console", (m) => {
    if (m.type() === "error") console.log(m.text());
  });
  await page.goto("/");
  const click = (name: string) =>
    page
      .getByRole("button", { name, exact: true })
      .first()
      .click({ timeout: 5000 });
  const shot = async (name: string) => {
    await page.waitForTimeout(500);
    await page.screenshot({ path: "/tmp/huerto" + name + ".png" });
  };
  await page.waitForSelector(".logo");
  await shot("home");
  await page.setViewportSize({ width: 390, height: 844 });
  await shot("phone");
  await click("Campaña");
  await shot("worlds");
  await page.locator(".scene").first().click();
  await click("1");
  await shot("prep");
  await click("Jugar");
  await page.waitForSelector("canvas", { timeout: 8000 });
  await shot("play");
  await page.keyboard.press("1");
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Space");
  await expect(page.locator("header b")).toContainText("150");
  await page.setViewportSize({ width: 1180, height: 760 });
  await shot("land");
  await expect(page.locator("header b")).toContainText("150");
  await page.setViewportSize({ width: 844, height: 390 });
  await shot("small");
  await click("Pausa");
  await click("Reanudar");
  await page.waitForTimeout(4400);
  await page.reload();
  await click("Continuar");
  await expect(page.locator("header b")).toContainText("150");
});
test("PWA sin red y controles táctiles", async ({ browser }) => {
  const context = await browser.newContext({
    hasTouch: true,
    viewport: { width: 820, height: 1180 },
  });
  const page = await context.newPage();
  await page.goto("/");
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await context.setOffline(true);
  await page.reload();
  await page.getByText("Campaña", { exact: true }).tap();
  await page.locator(".scene").first().tap();
  await page.locator(".levels button").first().tap();
  await page.getByText("Jugar").tap();
  const canvas = page.locator("canvas");
  await expect(canvas).toBeVisible();
  await page.locator(".tray button").first().tap();
  const rect = (await canvas.boundingBox())!;
  await canvas.tap({ position: { x: rect.width * 0.5, y: rect.height * 0.5 } });
  await expect(page.locator("header b")).toContainText("150");
  await context.close();
});
test("huerto, compra y persistencia de monedas", async ({ page }) => {
  await page.goto("/");
  const click = (name: string) =>
    page.getByRole("button", { name, exact: true }).first().click();
  await click("Huerto");
  for (let i = 0; i < 30; i++)
    await page.locator(".garden button").first().click();
  await click("Volver");
  await click("Tienda");
  await page.locator(".item button").first().click();
  await expect(page.locator(".item button").first()).toBeDisabled();
  await click("Volver");
  await page.reload();
  await expect(page.locator(".money")).toHaveText("0");
  await click("Tienda");
  await expect(
    page.locator(".item button").first().locator("svg"),
  ).toBeVisible();
});
test("arrastre de ratón, pala, pausa y abandono", async ({ page }) => {
  await page.goto("/");
  const click = (name: string) =>
    page.getByRole("button", { name, exact: true }).first().click();
  await click("Campaña");
  await page.locator(".scene").first().click();
  await click("1");
  await click("Jugar");
  const canvas = page.locator("canvas");
  await expect(canvas).toBeVisible();
  await page.locator(".tray button").first().dragTo(canvas);
  await expect(page.locator("header b")).toContainText("150");
  await click("Pala");
  await canvas.click();
  await page.locator(".tray button").nth(1).click();
  await canvas.click();
  await expect(page.locator("header b")).toContainText("100");
  await click("Pausa");
  await click("Abandonar");
  await click("Confirmar");
  await expect(page.locator(".logo")).toBeVisible();
});
test("Gamepad API, cruceta y selección", async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "getGamepads", {
      value: () => [
        {
          buttons: Array.from({ length: 16 }, (_, i) => ({
            pressed: String(i) === document.body?.dataset.button,
          })),
        },
      ],
    });
  });
  await page.goto("/");
  const press = async (n: number) => {
    await page.evaluate((n) => (document.body.dataset.button = String(n)), n);
    await page.waitForTimeout(140);
    await page.evaluate(() => delete document.body.dataset.button);
    await page.waitForTimeout(140);
  };
  await page.locator(".logo").waitFor();
  await press(15);
  await expect(page.locator(".money")).toBeFocused();
  await page.getByText("Campaña", { exact: true }).click();
  await page.locator(".scene").first().click();
  await page.locator(".levels button").first().click();
  await page.getByText("Jugar").click();
  await expect(page.locator("canvas")).toBeVisible();
  await press(5);
  await press(15);
  await press(0);
  await expect(page.locator("header b")).toContainText("150");
  await press(9);
  await expect(page.locator(".dialog")).toBeVisible();
});
