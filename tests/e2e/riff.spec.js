// Browser-Tests: die Seiten laden ohne Fehler, die Zuhause-Ansicht zeigt den Fisch vom Stick.
const { test, expect } = require("@playwright/test");

const ZUHAUSE = "http://127.0.0.1:8131", LEER = "http://127.0.0.1:8132", PANORAMA = "http://127.0.0.1:8133";

// Sammelt Skriptfehler der Seite; am Ende darf keiner aufgetreten sein.
function fehlerSammler(page) {
  const fehler = [];
  page.on("pageerror", (e) => fehler.push(e.message));
  // Ausnahme: Chromium meldet, dass die mitgelieferte Bibliothek broadcast-channel.min.js ein "unload"-Ereignis
  // anmeldet. Das ist ein Hinweis des Browsers, kein Fehler des Riffs (die Bibliothek läuft weiter).
  page.on("console", (m) => { if (m.type() === "error" && !/unload is not allowed/.test(m.text())) fehler.push(m.text()); });
  return fehler;
}

// Hat die Leinwand nicht nur schwarze Pixel? (das Riff wird gemalt)
const gemalt = (page) => page.evaluate(() => {
  const c = document.getElementById("bild"), g = c.getContext("2d");
  const d = g.getImageData(0, 0, c.width, c.height).data;
  let hell = 0;
  for (let i = 0; i < d.length; i += 4 * 97) if (d[i] + d[i + 1] + d[i + 2] > 60) hell++;
  return hell;
});

test("Zuhause: Fisch vom Stick mit Name, Demo-Start, das Riff wird gemalt", async ({ page }) => {
  const fehler = fehlerSammler(page);
  await page.goto(ZUHAUSE + "/zuhause.html");
  await expect(page.locator("#name")).toContainText(/Ayo|Mika/);
  await expect(page.locator("#name")).toContainText(/Ayo.*Mika|Mika.*Ayo/);
  await page.locator("#demo").click();
  await expect(page.locator("#start")).toBeHidden();
  await expect.poll(() => gemalt(page), { timeout: 10000 }).toBeGreaterThan(50);
  expect(fehler).toEqual([]);
});

test("Zuhause: Texte in der Sprache des Browsers (Französisch)", async ({ browser }) => {
  const ctx = await browser.newContext({ locale: "fr-FR" });
  const page = await ctx.newPage();
  await page.goto(ZUHAUSE + "/zuhause.html");
  await expect(page.locator("#los")).toHaveText("Touchez pour démarrer");
  await expect(page.locator("html")).toHaveAttribute("lang", "fr");
  await ctx.close();
});

test("Zuhause: leerer Stick zeigt eine Meldung statt eines Fischs", async ({ page }) => {
  const fehler = fehlerSammler(page);
  await page.goto(LEER + "/zuhause.html");
  await expect(page.locator("#meldung")).toContainText(/kein Fisch|no fish/);
  await expect(page.locator("#los")).toBeDisabled();
  expect(fehler.filter((f) => !/404/.test(f))).toEqual([]);
});

test("Zuhause: zweiter Start behält denselben Fisch", async ({ request }) => {
  const a = await (await request.get(ZUHAUSE + "/zuhause/fisch")).json();
  const b = await (await request.get(ZUHAUSE + "/zuhause/fisch")).json();
  expect(b.datei).toBe(a.datei);
  expect(b.grund).toBe("bleibt");
});

test("Panorama: Seite lädt ohne Fehler, Börse antwortet", async ({ page, request }) => {
  const fehler = fehlerSammler(page);
  await page.goto(PANORAMA + "/panorama.html");
  await page.waitForTimeout(1500);
  const stand = await request.get(PANORAMA + "/boerse/stand");
  expect(stand.status()).toBe(200);
  expect(await stand.json()).toMatchObject({ zurueck: 0 });
  expect(fehler).toEqual([]);
});

test("Einzelbild (iPad-Seite index.html): lädt, Demo startet, das Riff wird gemalt", async ({ page }) => {
  const fehler = fehlerSammler(page);
  await page.goto(PANORAMA + "/index.html");
  await page.locator("#demo").click();
  await expect(page.locator("#start")).toBeHidden();
  await expect.poll(() => gemalt(page), { timeout: 10000 }).toBeGreaterThan(50);
  expect(fehler).toEqual([]);
});
