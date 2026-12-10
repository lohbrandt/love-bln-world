// Tests für die Antwortlogik des Service Workers (sw.js), mit Attrappen für Vorrat und Netz.
const test = require("node:test");
const assert = require("node:assert/strict");
const { antworte } = require("./sw.js");

function vorrat(eintraege) {
  const daten = new Map(Object.entries(eintraege));
  return {
    daten,
    match: async (req, opt) => daten.get(opt && opt.ignoreSearch ? req.url.split("?")[0] : req.url),
    put: async (req, antwort) => { daten.set(req.url.split("?")[0], antwort); },
  };
}
const antwort = (text) => ({ ok: true, text, clone() { return this; } });
const req = (url) => ({ url });

test("Server erreichbar: frische Fassung, nicht der alte Vorrat (sonst gemischte Stände)", async () => {
  const c = vorrat({ "http://localhost:8000/maler.js": antwort("alt") });
  const a = await antworte(req("http://localhost:8000/maler.js"), c, async () => antwort("neu"), 1500);
  assert.equal(a.text, "neu");
  assert.equal(c.daten.get("http://localhost:8000/maler.js").text, "neu");
});

test("iSH eingefroren (Netz hängt): nach der Frist kommt der Vorrat", async () => {
  const c = vorrat({ "http://localhost:8000/maler.js": antwort("alt") });
  const t0 = Date.now();
  const a = await antworte(req("http://localhost:8000/maler.js"), c, () => new Promise(() => {}), 50);
  assert.equal(a.text, "alt");
  assert.ok(Date.now() - t0 < 500);
});

test("offline mit ?messen: Vorrat der Seite ohne Parameter", async () => {
  const c = vorrat({ "http://localhost:8000/": antwort("seite") });
  const a = await antworte(req("http://localhost:8000/?messen"), c, async () => { throw new TypeError("offline"); }, 50);
  assert.equal(a.text, "seite");
});

test("Nachwuchs wird ausgeliefert: brut.js im Vorrat, in beiden Seiten vor szene3d.js", () => {
  const fs = require("node:fs"), pfad = require("node:path");
  const lies = (n) => fs.readFileSync(pfad.join(__dirname, n), "utf8");
  const sw = lies("sw.js");
  assert.ok(/DATEIEN = \[[^\]]*"brut\.js"/.test(sw));
  for (const seite of ["index.html", "panorama.html"]) {
    const s = lies(seite), b = s.indexOf('<script src="brut.js">');
    assert.ok(b > s.indexOf('<script src="bewegung.js">') && b > s.indexOf('<script src="fisch3d.js">') && b < s.indexOf('<script src="szene3d.js">'), seite);
  }
});

test("Fisch-Börse wird ausgeliefert: jedes Skript der Seite liegt im Vorrat, Stand riff-3d-24", () => {
  const fs = require("node:fs"), pfad = require("node:path");
  const lies = (n) => fs.readFileSync(pfad.join(__dirname, n), "utf8");
  const sw = lies("sw.js"), vorrat = JSON.parse(/const DATEIEN = (\[[^\]]*\]);/.exec(sw)[1]);
  assert.ok(/const STAND = "riff-3d-24";/.test(sw));
  const skripte = [...lies("index.html").matchAll(/<script src="([^"]+)"/g)].map((m) => m[1]);
  assert.ok(skripte.length > 20);
  for (const s of skripte) assert.ok(vorrat.includes(s), s + " fehlt im Vorrat");
  for (const s of ["leben.js", "boerse.js", "jagd.js", "register.js", "kescher.js"]) assert.ok(skripte.includes(s), s);
  for (const d of vorrat) if (d !== "./") assert.ok(fs.existsSync(pfad.join(__dirname, d)), d + " gibt es nicht");
  for (const seite of ["index.html", "panorama.html"]) {
    const t = lies(seite), ort = (n) => t.indexOf('<script src="' + n + '">');
    for (const n of ["leben.js", "boerse.js", "jagd.js"]) assert.ok(ort(n) > 0 && ort(n) < ort("szene3d.js"), seite + " " + n);
    assert.ok(ort("register.js") > ort("szene3d.js") && ort("kescher.js") > ort("szene3d.js"), seite);
  }
});

test("Börsenordner geht nie durch den Vorrat: nur GET außerhalb von /boerse/ wird vorgehalten", () => {
  const { zustaendig } = require("./sw.js");
  assert.equal(zustaendig("GET", "http://localhost:8010/index.html?demo"), true);
  assert.equal(zustaendig("GET", "http://localhost:8010/boerse/stand"), false);
  assert.equal(zustaendig("POST", "http://localhost:8010/boerse/fang"), false);
  assert.equal(zustaendig("POST", "http://localhost:8010/index.html"), false);
  assert.equal(zustaendig("GET", "http://localhost:8010/riff-web/boerse.js"), true);
  assert.equal(zustaendig("GET", "kein url"), true);
  assert.equal(zustaendig("GET", "http://localhost:8010/zuhause/fisch"), false);
});
