// Tests für kescher.js (Fisch-Börse: mit der Maus fangen, in den Börsenordner legen, einen zurückbringen).
// Aufruf: node --test ipad/riff-web/*.test.js
const test0 = require("node:test");
const assert = require("node:assert/strict");
const K = require("./kescher.js");
const L = require("./leben.js");
const S = require("./szene3d.js");
const { festerZufall } = require("./testzufall.js");
const test = (name, fn) => test0(name, (...a) => { festerZufall(7); return fn(...a); });

const ort = (spalte, zeile, tiefe = 5) => ({ spalte, zeile, tiefe });

test("naechster: der nahe Fisch, bei gleichem Abstand der vordere; Zeilen zählen doppelt", () => {
  const orte = new Map([[1, ort(10, 10)], [2, ort(30, 10)], [3, ort(30, 10, 2)], [4, ort(50, 13)]]);
  assert.equal(K.naechster(orte, 11, 10), 1);
  assert.equal(K.naechster(orte, 29, 11), 3);
  assert.equal(K.naechster(orte, 50, 10), 4);          // 3 Zeilen = 6 Zellen weit: gerade noch
  assert.equal(K.naechster(orte, 50, 9.5), null);
  assert.equal(K.naechster(orte, 20, 10), null);
  assert.equal(K.naechster(orte, 17, 10, 8), 1);
  assert.equal(K.naechster(new Map(), 1, 1), null);
  assert.equal(K.naechster(null, 1, 1), null);
  assert.equal(K.naechster(orte, NaN, 1), null);
});

test("zelleAusKlick: Bildpunkt → Zelle im ganzen Panorama", () => {
  const r = { left: 100, top: 50, width: 800, height: 400 };
  assert.deepEqual(K.zelleAusKlick(100, 50, r, 80, 40, null), { spalte: 0, zeile: 0 });
  assert.deepEqual(K.zelleAusKlick(500, 250, r, 80, 40, null), { spalte: 40, zeile: 20 });
  assert.deepEqual(K.zelleAusKlick(500, 250, r, 80, 40, { spalte0: 160, zeile0: 3 }), { spalte: 200, zeile: 23 });
  assert.equal(K.zelleAusKlick(500, 250, { left: 0, top: 0, width: 0, height: 0 }, 80, 40, null), null);
});

// Szene mit Börse, deren Orte berechnet sind; netz zählt die Aufrufe.
function buehne(antwortFang, antwortRueck) {
  const s = new S.Szene3D(80, 34, 7, { boerse: true, boerseSchnell: true });
  s.dichte = 0.5;
  const k = { pegel: 0.3, bass: 0.3, mitte: 0.3, hoehe: 0.3, schlag: 0, knall: false, bpm: 0, stille: 0 };
  for (let i = 0; i < 60; i++) s.schritt(1 / 60, k);
  s.bild();
  const rufe = { fang: [], rueck: 0, danach: 0 };
  const netz = {
    fang: async (datei) => { rufe.fang.push(datei); if (antwortFang instanceof Error) throw antwortFang; return antwortFang || { ok: true }; },
    rueck: async () => { rufe.rueck++; if (antwortRueck instanceof Error) throw antwortRueck; return antwortRueck || { ok: false, art: "leer" }; },
  };
  const kescher = new K.Kescher(netz, s, () => { rufe.danach++; });
  const single = s.leben.erwachsene.find((w) => !s.fische.includes(s.koerper.get(w.nr)));
  return { s, kescher, rufe, single, bei: s.orte.get(single.nr) };
}

test("fange: der Fisch am Zeiger geht in den Ordner und verlässt das Riff", async () => {
  const { s, kescher, rufe, single, bei } = buehne();
  const text = await kescher.fange(bei.spalte + 1, bei.zeile);
  assert.equal(single.ende, "mitgenommen");
  assert.equal(s.koerper.has(single.nr), false);
  assert.equal(rufe.fang.length, 1);
  assert.equal(rufe.fang[0].art, "riff-fisch");
  assert.equal(rufe.fang[0].name, single.name);
  assert.ok(text.includes(single.name), text);
  assert.equal(rufe.danach, 1);
});

test("fange: daneben geklickt fängt nichts und fragt den Ordner nicht", async () => {
  const { s, kescher, rufe } = buehne();
  assert.equal(await kescher.fange(-500, -500), "Kein Fisch im Kescher");
  assert.equal(rufe.fang.length, 0);
  assert.equal(s.leben.erwachsene.length, 5);
});

test("fange: voller Stick, fehlender Ordner oder Netzfehler – der Fisch bleibt im Riff", async () => {
  for (const [antwort, erwartet] of [
    [{ ok: false, art: "voll" }, "Dein Stick ist voll: höchstens zwei Fische"],
    [{ ok: false, art: "ordner_fehlt" }, "Kein Börsenordner gefunden"],
    [new Error("Netz"), "Kein Börsenordner gefunden"],
    [{ ok: false, art: "ungueltig" }, "Das hat nicht geklappt"],
  ]) {
    const { s, kescher, single, bei, rufe } = buehne(antwort);
    assert.equal(await kescher.fange(bei.spalte, bei.zeile), erwartet);
    assert.equal(single.ende, null);
    assert.ok(s.koerper.has(single.nr));
    assert.equal(rufe.danach, 0);
    assert.equal(await kescher.fange(bei.spalte, bei.zeile), erwartet);   // danach geht es wieder
  }
});

test("fange: ein zweiter Klick, während der erste noch läuft, tut nichts", async () => {
  const { s, kescher, rufe, bei } = buehne();
  const a = kescher.fange(bei.spalte, bei.zeile), b = kescher.fange(bei.spalte, bei.zeile);
  assert.equal(await b, "");
  await a;
  assert.equal(rufe.fang.length, 1);
  assert.equal(s.leben.erwachsene.length, 4);
});

test("fange: die letzten zwei bleiben im Riff, ohne den Ordner zu fragen", async () => {
  const { s, kescher, rufe } = buehne();
  for (const w of s.leben.erwachsene.slice()) s.nimm(w.nr);
  s.bild();
  const w = s.leben.erwachsene[0], o = s.orte.get(w.nr);
  assert.equal(await kescher.fange(o.spalte, o.zeile), "Die letzten zwei bleiben im Riff");
  assert.equal(rufe.fang.length, 0);
});

test("bringe: ein Fisch aus dem Ordner kommt mit seinem Namen zurück", async () => {
  const datei = { art: "riff-fisch", version: 1, name: "Zuri", generation: 3, erbgut: { laenge: 1.1, farbe: 0.9 }, alter: 50, paarungen: 2 };
  const { s, kescher, rufe } = buehne(null, { ok: true, daten: datei });
  assert.equal(await kescher.bringe(), "Zuri ist zurück im Riff");
  const w = s.leben.erwachsene.find((x) => x.name === "Zuri");
  assert.ok(w && w.zurueck && w.generation === 3 && s.koerper.has(w.nr));
  assert.equal(rufe.danach, 1);
});

test("bringe: Meldungen des Ordners in Worten", async () => {
  for (const [antwort, erwartet] of [
    [{ ok: false, art: "schon_zurueck" }, "Du hast schon einen Fisch zurückgebracht"],
    [{ ok: false, art: "leer" }, "Auf deinem Stick ist kein Fisch"],
    [{ ok: false, art: "ungueltig" }, "Diese Fischdatei ist nicht lesbar"],
    [{ ok: false, art: "ordner_fehlt" }, "Kein Börsenordner gefunden"],
    [new Error("Netz"), "Kein Börsenordner gefunden"],
    [{ ok: true, daten: { art: "riff-fisch", version: 7 } }, "Diese Fischdatei ist nicht lesbar"],
    [{ ok: true, daten: "<script>" }, "Diese Fischdatei ist nicht lesbar"],
  ]) {
    const { s, kescher } = buehne(null, antwort);
    assert.equal(await kescher.bringe(), erwartet);
    assert.equal(s.leben.erwachsene.length, 5);
  }
});

test("bringe: ist das Riff voll, wird der Ordner gar nicht erst gefragt", async () => {
  const { s, kescher, rufe } = buehne(null, { ok: true, daten: {} });
  while (s.leben.erwachsene.length < 8) s.setzeEin(L.ausDatei(L.alsDatei(s.leben.erwachsene[0])));
  assert.equal(await kescher.bringe(), "Das Riff ist voll, komm gleich wieder");
  assert.equal(rufe.rueck, 0);
});

test("browserNetz spricht mit dem Börsenordner des Servers", async () => {
  const rufe = [];
  const abruf = (antworten) => async (weg, opt) => {
    rufe.push([weg, opt && opt.method, opt && opt.headers && opt.headers["Content-Type"], opt && opt.body]);
    const [status, inhalt] = antworten.shift();
    return { status, json: async () => inhalt };
  };
  let netz = K.browserNetz(abruf([[201, { datei: "fisch-1.json" }], [409, { art: "voll" }], [200, { art: "riff-fisch" }], [404, { art: "leer" }], [200, {}], [404, {}]]));
  assert.deepEqual(await netz.fang({ art: "riff-fisch" }), { ok: true, art: null });
  assert.deepEqual(await netz.fang({ art: "riff-fisch" }), { ok: false, art: "voll" });
  assert.deepEqual(await netz.rueck(), { ok: true, daten: { art: "riff-fisch" }, art: null });
  assert.deepEqual(await netz.rueck(), { ok: false, daten: null, art: "leer" });
  assert.equal(await netz.da(), true);
  assert.equal(await netz.da(), false);
  assert.deepEqual(rufe[0], ["/boerse/fang", "POST", "application/json", '{"art":"riff-fisch"}']);
  assert.deepEqual(rufe[2].slice(0, 3), ["/boerse/rueck", "POST", "application/json"]);
  assert.equal(rufe[4][0], "/boerse/stand");
  netz = K.browserNetz(async () => { throw new Error("kein Netz"); });
  assert.equal(await netz.da(), false);
  await assert.rejects(netz.fang({}));
});

test("fange: ein Fisch mitten im Date geht mit; das Date endet, die Plätze sind wieder besetzt", async () => {
  const { s, kescher, rufe } = buehne();
  const f = s.fische[0], w = s.leben.erwachsene.find((x) => s.koerper.get(x.nr) === f), o = s.orte.get(w.nr);
  // genau auf ihn zielen: kein anderer darf näher liegen
  for (const [nr, p] of s.orte) if (nr !== w.nr && Math.hypot(p.spalte - o.spalte, 2 * (p.zeile - o.zeile)) < 1) return;
  const text = await kescher.fange(o.spalte, o.zeile);
  assert.ok(text.includes(w.name), text);
  assert.equal(w.ende, "mitgenommen");
  assert.equal(rufe.fang.length, 1);
  assert.ok(s.fische[0] && s.fische[1] && s.fische[0] !== s.fische[1] && s.fische[0] !== f);
  assert.equal(s.leben.erwachsene.length, 4);
});

test("fange: kann ein Fisch gerade nicht weg, wird nichts auf den Stick gelegt", async () => {
  const { s, kescher, rufe } = buehne();
  while (s.leben.erwachsene.length < 8) s.setzeEin(L.ausDatei(L.alsDatei(s.leben.erwachsene[0])));
  s.boerse.ersatz = () => null;                       // kein Single kann den Platz übernehmen, und das Riff ist voll
  s.bild();
  const w = s.leben.erwachsene.find((x) => s.koerper.get(x.nr) === s.fische[0]), o = s.orte.get(w.nr);
  for (const [nr, p] of s.orte) if (nr !== w.nr) { p.spalte = -999; }
  assert.equal(await kescher.fange(o.spalte, o.zeile), w.name + " kann gerade nicht weg");
  assert.equal(rufe.fang.length, 0);
  assert.equal(w.ende, null);
});

test("fange: entwischt der Fisch nach dem Ablegen doch noch, sagt die Meldung das", async () => {
  const { s, kescher, single, bei, rufe } = buehne();
  s.nimm = () => null;
  const text = await kescher.fange(bei.spalte, bei.zeile);
  assert.equal(text, single.name + " ist entwischt – auf deinem Stick liegt ein Zwilling");
  assert.equal(rufe.danach, 0);
});
