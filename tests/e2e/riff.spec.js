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

// Pflege (Tamagotchi, pflege.js): Zustand nur im Browser (localStorage "riff-pflege"), nur ganze Tage.
// Die Uhr der Seite steht fest, damit die Tage stimmen; vorher wird der Speicher mit einem Zustand belegt.
async function mitPflege(page, heute, eintrag) {
  const { datei } = await (await page.request.get(ZUHAUSE + "/zuhause/fisch")).json();
  await page.clock.setFixedTime(new Date(heute + "T12:00:00"));
  if (eintrag) await page.addInitScript(([d, e]) => localStorage.setItem("riff-pflege", JSON.stringify({ [d]: e })), [datei, eintrag]);
  await page.goto(ZUHAUSE + "/zuhause.html");
  await page.locator("#demo").click();
  return datei;
}

test.describe("Pflege und Sehnsucht (deutsch)", () => {
  test.use({ locale: "de-DE" });

  test("Pflege: ein neuer Fisch ist satt; Füttern sagt ruhig, dass er für heute schon satt ist", async ({ page }) => {
    const fehler = fehlerSammler(page);
    const datei = await mitPflege(page, "2026-12-16", null);
    const meldung = page.locator("#pflege-meldung");
    await expect(meldung).toHaveAttribute("role", "status");
    await expect(meldung).toContainText(/ist satt und hat frisches Wasser/);
    await page.locator("#futter").click();
    await expect(meldung).toContainText(/für heute schon satt/);
    await expect(page.locator("#tanzen")).toBeHidden();
    const gespeichert = await page.evaluate(() => JSON.parse(localStorage.getItem("riff-pflege")));
    const { begleiter_datei: begleiter } = await (await page.request.get(ZUHAUSE + "/zuhause/fisch")).json();
    const frisch = { seit: "2026-12-16", futter: "2026-12-16", wasser: "2026-12-16" };
    expect(gespeichert).toEqual({ [datei]: frisch, [begleiter]: frisch });   // der Begleiter zählt ab heute mit
    expect(fehler).toEqual([]);
  });

  test("Pflege: hungrig und durstig, dann füttern und Wasser wechseln", async ({ page }) => {
    await mitPflege(page, "2026-12-16", { seit: "2026-12-14", futter: "2026-12-15", wasser: "2026-12-15" });
    const meldung = page.locator("#pflege-meldung");
    await expect(meldung).toContainText(/Hunger und braucht frisches Wasser/);
    await page.locator("#futter").click();
    await expect(meldung).toContainText(/braucht frisches Wasser/);
    await page.locator("#wasser").click();
    await expect(meldung).toContainText(/ist satt und hat frisches Wasser/);
  });

  test("Sehnsucht: nach 10 Tagen ohne Club sehnt er sich; Link zum RA-Guide ohne Spur", async ({ page }) => {
    await mitPflege(page, "2026-12-16", { seit: "2026-12-06", futter: "2026-12-16", wasser: "2026-12-16" });
    await expect(page.locator("#sehnsucht")).toContainText(/sehnt sich nach dem Club: 10 Tage/);
    const link = page.locator("#tanzen");
    await expect(link).toBeVisible();
    await expect(link).toHaveAttribute("href", "https://ra.co/events/de/berlin");
    await expect(link).toHaveAttribute("rel", "noopener noreferrer");
    await expect(link).toHaveAttribute("referrerpolicy", "no-referrer");
  });

  test("Sehnsucht am Wochenende: wie der Aufkleber", async ({ page }) => {
    await mitPflege(page, "2026-12-19", { seit: "2026-12-06", futter: "2026-12-19", wasser: "2026-12-19" });
    await expect(page.locator("#sehnsucht")).toContainText(/Endlich Wochenende, ich will tanzen!/);
  });

  test("Sterben: nach einem Jahr ohne Club ist der Fisch tot, die Knöpfe verschwinden, der Stick bleibt", async ({ page }) => {
    const datei = await mitPflege(page, "2026-12-16", { seit: "2025-12-01", futter: "2026-12-16", wasser: "2026-12-16" });
    await expect(page.locator("#pflege-meldung")).toContainText(/gestorben.*Jahr.*Club/);
    await expect(page.locator("#futter")).toBeHidden();
    await expect(page.locator("#wasser")).toBeHidden();
    await expect(page.locator("#tanzen")).toBeVisible();
    const wahl = await (await page.request.get(ZUHAUSE + "/zuhause/fisch")).json();
    expect(wahl.datei).toBe(datei);
  });
});
