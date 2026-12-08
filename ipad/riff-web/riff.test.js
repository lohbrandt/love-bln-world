// Tests für riff.js (Logik der Web-Fassung). Aufruf: node --test ipad/riff-web/
const test = require("node:test");
const assert = require("node:assert/strict");
const R = require("./riff.js");

function laufen(s, n, pegel) { for (let i = 0; i < n; i++) s.schritt(0.1, pegel); }

test("Stille ist 0, Vollaussteuerung 1, -30 dB die Hälfte", () => {
  assert.equal(R.pegelAusSamples(new Float32Array(512)), 0);
  const voll = new Float32Array(512).map((_, i) => (i % 2 ? 1 : -1));
  assert.ok(Math.abs(R.pegelAusSamples(voll) - 1) < 0.01);
  const a = Math.pow(10, -30 / 20);
  const halb = new Float32Array(512).map((_, i) => (i % 2 ? a : -a));
  assert.ok(Math.abs(R.pegelAusSamples(halb) - 0.5) < 0.02);
});

test("Empfindlichkeit hebt leise Töne an", () => {
  const a = Math.pow(10, -45 / 20);
  const leise = new Float32Array(512).map((_, i) => (i % 2 ? a : -a));
  assert.ok(R.pegelAusSamples(leise, 2) > R.pegelAusSamples(leise, 1));
});

test("schnell lauter, langsam leiser", () => {
  assert.ok(R.glaetten(0, 1) > 1 - R.glaetten(1, 0));
});

test("Raster hat genau die Größe", () => {
  for (const [b, h] of [[40, 12], [132, 46], [20, 6]]) {
    const { zeichen, farben } = new R.Szene(b, h).bild();
    assert.equal(zeichen.length, h);
    assert.ok(zeichen.every((z) => z.length === b));
    assert.ok(farben.every((z) => z.length === b));
  }
});

test("schwarzer Hintergrund, große orange-weiße Clownfische, rot/orange Anemonen", () => {
  const s = new R.Szene(132, 46);
  assert.ok(s.fische[0].breite >= 0.45 * 132);
  const { zeichen, farben } = s.bild();
  const benutzt = new Set();
  zeichen.forEach((z, y) => z.forEach((c, x) => { if (c !== " ") benutzt.add(farben[y][x]); }));
  assert.ok(R.ORANGE_STUFEN.some((f) => benutzt.has(f)));
  assert.ok(R.WEISS_STUFEN.some((f) => benutzt.has(f)));
  assert.ok([124, 160, 196].some((f) => benutzt.has(f)));
  assert.ok([202, 208, 214].some((f) => benutzt.has(f)));
});

test("Fisch nach links ist das Spiegelbild", () => {
  const s = new R.Szene(132, 46);
  const f = s.fische[0];
  const rechts = R.spriteAlsText(f.sprites[1][0], f.breite);
  const links = R.spriteAlsText(f.sprites[-1][0], f.breite);
  const tausch = { "/": "\\", "\\": "/", "(": ")", ")": "(", "<": ">", ">": "<" };
  const gespiegelt = rechts.map((z) => [...z].reverse().map((c) => tausch[c] || c).join(""));
  assert.deepEqual(links, gespiegelt);
});

test("Schwanz schlägt: mehrere verschiedene Posen", () => {
  const f = new R.Szene(132, 46).fische[0];
  const posen = new Set(f.sprites[1].map((p) => R.spriteAlsText(p, f.breite).join("\n")));
  assert.ok(posen.size >= 3);
});

test("Anemonen schwingen stärker bei Lärm", () => {
  function wedeln(p) {
    const s = new R.Szene(80, 24);
    const verlauf = [];
    for (let i = 0; i < 80; i++) { s.schritt(0.1, p); verlauf.push(s.tentakelSpitzen().map((t) => t[0])); }
    let summe = 0;
    for (let k = 0; k < verlauf[0].length; k++) {
      const xs = verlauf.map((v) => v[k]);
      summe += Math.max(...xs) - Math.min(...xs);
    }
    return summe;
  }
  assert.ok(wedeln(1) > wedeln(0));
});

test("Fische bleiben im Bild", () => {
  const s = new R.Szene(70, 24);
  for (let i = 0; i < 600; i++) {
    s.schritt(0.1, R.demoPegel(i * 0.37));
    for (const f of s.fische) {
      assert.ok(f.x >= 0 && f.x <= 70 - f.breite);
      assert.ok(f.y >= 0 && f.y <= s.boden - f.hoehe);
    }
  }
});

function tempo(s, sek, p) {
  let summe = 0, n = 0;
  for (let i = 0; i < sek * 10; i++) { s.schritt(0.1, p); for (const f of s.fische) { summe += Math.abs(f.vx); n++; } }
  return summe / n;
}

test("lauter ist schneller", () => {
  assert.ok(tempo(new R.Szene(132, 46), 20, 0.8) > 1.5 * tempo(new R.Szene(132, 46), 20, 0.2));
});

test("plötzlicher Knall wird erkannt und lässt die Fische lossausen", () => {
  const s = new R.Szene(132, 46);
  laufen(s, 80, 0.3);
  assert.ok(s.schlag < 0.1);
  const gleich = tempo(s, 2, 0.3);
  s.schritt(0.1, 1.0);
  assert.ok(s.schlag > 0.5);
  assert.ok(tempo(s, 1, 0.3) > 1.5 * gleich);
});

test("Fische erkunden: kommen über jede Anemone", () => {
  const s = new R.Szene(132, 46);
  const f = s.fische[0];
  const besucht = new Set();
  for (let i = 0; i < 900; i++) {
    s.schritt(0.1, 0.5);
    s.anemonen.forEach((a, n) => { if (f.x + 0.2 * f.breite <= a.x && a.x <= f.x + 0.8 * f.breite) besucht.add(n); });
  }
  assert.equal(besucht.size, s.anemonen.length);
});

test("Läufe: gleiche Farben nebeneinander werden ein Stück Text", () => {
  const laeufe = R.zeileInLaeufe(["a", "b", "c", "d"], [1, 1, 2, 2]);
  assert.deepEqual(laeufe, [[0, "ab", 1], [2, "cd", 2]]);
  assert.deepEqual(R.zeileInLaeufe([" ", " ", "x"], [5, 5, 3]), [[2, "x", 3]], "Leerzeichen werden nicht gezeichnet");
});

test("xterm-Farbe in CSS", () => {
  assert.equal(R.cssFarbe(16), "rgb(0,0,0)");
  assert.equal(R.cssFarbe(208), "rgb(255,135,0)");
  assert.equal(R.cssFarbe(231), "rgb(255,255,255)");
});
