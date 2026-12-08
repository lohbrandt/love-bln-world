// Tests für raum.js und raster.js (Projektion, Tiefenpuffer, Zeichen, Palette). Aufruf: node --test ipad/riff-web/
const test = require("node:test");
const assert = require("node:assert/strict");
const R3 = Object.assign({}, require("./raum.js"), require("./raster.js"));

function proj(kam, x, y, z) {
  const p = new Float32Array([x, y, z]), sx = new Float32Array(1), sy = new Float32Array(1), t = new Float32Array(1);
  kam.projiziere(p, 1, sx, sy, t);
  return { sx: sx[0], sy: sy[0], t: t[0] };
}

test("Projektion: näher ist größer, Ursprung in Bildmitte unten", () => {
  const k = new R3.Kamera(142, 59);
  const o = proj(k, 0, 0, 0);
  assert.ok(Math.abs(o.sx - 71) < 0.5);
  assert.ok(o.sy > 59 * 0.6 && o.sy < 59 * 0.9);          // unteres Viertel
  const fern = proj(k, 1, 0, -1), nah = proj(k, 1, 0, 1);  // z kleiner = näher am Betrachter
  assert.ok(fern.sx > nah.sx);
  assert.ok(fern.t < nah.t);                               // kleinere Tiefe = näher
  assert.ok(proj(k, 0, 1, 0).sy < o.sy);                   // y oben = kleinere Zeile
  // Ruling Nachbesserung: Kamera ist geneigt, darum Höhe eines senkrechten Stabs je Tiefe vergleichen
  const stab = (z) => proj(k, 0, 0, z).sy - proj(k, 0, 1, z).sy;
  assert.ok(stab(-1) > stab(1));
});

test("Kamera: Maßstab 0.42·Zeilen je Welteinheit, horizontal ×1.67", () => {
  const k = new R3.Kamera(142, 59);
  k.pitch = 0;                                             // Ruling Nachbesserung: Maßstab ohne Neigung messen
  const a = proj(k, 0, 0, 0), b = proj(k, 0, 1, 0), c = proj(k, 1, 0, 0);
  const f = R3.CAM_D / R3.CAM_D;
  assert.ok(Math.abs((a.sy - b.sy) - 0.42 * 59 * f) < 0.05);
  assert.ok(Math.abs((c.sx - a.sx) / (a.sy - b.sy) - 1.67) < 0.01);
});

test("Kamera: folgt gedämpft, Schwenk begrenzt, bleibt endlich", () => {
  const k = new R3.Kamera(142, 59);
  const vorher = proj(k, 0, 0, 0).sx;
  k.folge([2, 0.5, 0], 0.1);
  const mitte = proj(k, 0, 0, 0).sx;
  for (let i = 0; i < 200; i++) k.folge([100, 50, 0], 0.1);
  const ende = proj(k, 0, 0, 0);
  assert.notEqual(mitte, vorher);
  assert.ok(Number.isFinite(ende.sx) && Number.isFinite(ende.sy));
  assert.ok(Math.abs(k.yaw) <= 0.5 + 1e-9);             // Ruling Nachbesserung: Orbit bis ±0.5
});

test("Kamera: folgt voll mit Vorhalt, Dämpfung 0.8 s, Höhe zur Hälfte", () => {
  const k = new R3.Kamera(142, 59);
  const x0 = k.kx;
  k.folge([4, 2, 0], 0.05, 1, 0);
  for (let i = 1; i < 16; i++) k.folge([4, 2, 0], 0.05, 1, 0);          // 0.8 s
  assert.ok(Math.abs(k.kx - (x0 + (4 - x0) * (1 - Math.exp(-1)))) < 0.05, "Dämpfung: kx " + k.kx);
  for (let i = 0; i < 400; i++) k.folge([3, 1.6, 0], 0.05, 1, 2);
  assert.ok(Math.abs(k.kx - (3 + 0.15 * 2)) < 0.01, "kx " + k.kx);
  assert.ok(Math.abs(k.ky - 0.8) < 0.01, "ky " + k.ky);
  assert.ok(Math.abs(k.yaw - 0.12 * k.kx) < 0.01, "yaw " + k.yaw);
  for (let i = 0; i < 400; i++) k.folge([-50, 1, 0], 0.05);
  assert.ok(Math.abs(k.yaw + 0.5) < 1e-9, "Orbit begrenzt: " + k.yaw);
});

test("Kamera: der verfolgte Punkt steht mittig, die Neigung zeigt den Boden nach hinten", () => {
  const k = new R3.Kamera(142, 59);
  for (let i = 0; i < 400; i++) k.folge([2.5, 1.5, 0.4], 0.05);
  const p = proj(k, k.kx, 2 * k.ky, 0.4);                  // Kamera folgt y zur Hälfte, x voll
  assert.ok(Math.abs(p.sx - 71) < 1.5, "nicht mittig: " + p.sx);
  assert.ok(Math.abs(k.pitch - 0.25) < 1e-9);
  const vorn = proj(k, 2.5, 0, -1), hinten = proj(k, 2.5, 0, 2);
  assert.ok(hinten.sy < vorn.sy - 8, "Boden nicht geneigt: vorn " + vorn.sy + " hinten " + hinten.sy);
  assert.ok(vorn.sy > 59 * 0.75, "Boden vorn nicht im unteren Viertel: " + vorn.sy);
});

test("Kamera: kleines Raster (38×59) skaliert den Maßstab herunter", () => {
  const k = new R3.Kamera(38, 59);
  const a = proj(k, 0, 0, 0), c = proj(k, 1, 0, 0);
  assert.ok(c.sx - a.sx < 14);
});

test("Tiefenpuffer: der nähere Punkt gewinnt, egal in welcher Reihenfolge", () => {
  const r = new R3.Raster(10, 5);
  r.setze(3, 2, 2.0, 5, 7, 1); r.setze(3, 2, 1.0, 6, 8, 1); r.setze(3, 2, 3.0, 9, 9, 1);
  assert.equal(r.zeichen[2 * 10 + 3], 6);
  assert.equal(r.farbe[2 * 10 + 3], 8);
  assert.equal(r.art[2 * 10 + 3], 1);
  assert.equal(r.setze(3, 2, 5, 1, 1, 1), false);
  assert.equal(r.setze(3, 2, 0.5, 1, 1, 1), true);
});

test("außerhalb des Rasters wird nichts gesetzt und nichts wirft", () => {
  const r = new R3.Raster(10, 5);
  assert.equal(r.setze(-1, 0, 1, 1, 1, 1), false);
  assert.equal(r.setze(0, -0.5, 1, 1, 1, 1), false);
  assert.equal(r.setze(10, 4, 1, 1, 1, 1), false);
  assert.equal(r.setze(9, 5, 1, 1, 1, 1), false);
  assert.equal(r.setze(NaN, 1, 1, 1, 1, 1), false);
  assert.equal(r.setze(1, 1, NaN, 1, 1, 1), false);
  assert.equal(r.setze(Infinity, 1, 1, 1, 1, 1), false);
  assert.ok(r.zeichen.every((z) => z === 0));
  assert.equal(r.setze(9.4, 4.9, 1, 1, 1, 1), true);
});

test("leeren setzt alles zurück", () => {
  const r = new R3.Raster(4, 3);
  r.setze(1, 1, 1, 5, 5, 1); r.leeren();
  assert.equal(r.zeichen[5], 0); assert.equal(r.art[5], 0);
  assert.equal(r.setze(1, 1, 99, 5, 5, 1), true);
});

test("Rampe: hell ist dicht, dunkel ist dünn", () => {
  assert.equal(R3.GLYPHEN[0], " ");
  assert.equal(R3.GLYPHEN[R3.rampenzeichen(1)], "@");
  assert.equal(R3.GLYPHEN[R3.rampenzeichen(0)], ".");
  assert.equal(R3.GLYPHEN[R3.rampenzeichen(7)], "@");
  assert.equal(R3.GLYPHEN[R3.rampenzeichen(-3)], ".");
  assert.equal(R3.GLYPHEN[R3.rampenzeichen(NaN)], ".");
  for (const c of R3.RAMPE) assert.ok(R3.GLYPHEN.includes(c));
  let letzt = 0;
  for (let h = 0; h <= 1.0001; h += 0.05) {
    const i = R3.rampenzeichen(1 - h);
    assert.ok(i >= letzt); letzt = i;
  }
});

test("GLYPHEN enthält alle druckbaren ASCII-Zeichen genau einmal", () => {
  for (let c = 32; c <= 126; c++) {
    const ch = String.fromCharCode(c);
    assert.equal(R3.GLYPHEN.split(ch).length - 1, 1, `Zeichen ${ch}`);
  }
  assert.equal(R3.GLYPHEN.length, 95);
});

test("strichzeichen: Richtung wie richtungszeichen in riff.js", () => {
  assert.equal(R3.GLYPHEN[R3.strichzeichen(5, 1)], "-");
  assert.equal(R3.GLYPHEN[R3.strichzeichen(1, 5)], "|");
  assert.equal(R3.GLYPHEN[R3.strichzeichen(1, 1)], "/");
  assert.equal(R3.GLYPHEN[R3.strichzeichen(1, -1)], "\\");
  assert.equal(R3.GLYPHEN[R3.strichzeichen(-2.2, 1)], "\\");   // Schwelle 2.2 ist exklusiv
});

test("Palette: Orange hell ist heller als Orange dunkel; ≤ 128 Farben", () => {
  assert.ok(R3.PALETTE.length <= 128);
  const lum = (i) => R3.PALETTE[i][0] + R3.PALETTE[i][1] + R3.PALETTE[i][2];
  assert.ok(lum(R3.farbe("orange", 1)) > lum(R3.farbe("orange", 0)));
  assert.deepEqual(R3.PALETTE[R3.farbe("orange", 0)], [0x5a, 0x1e, 0x00]);
  assert.deepEqual(R3.PALETTE[R3.farbe("orange", 1)], [0xff, 0x9a, 0x2e]);
  assert.deepEqual(R3.PALETTE[R3.farbe("weiss", 1)], [255, 255, 255]);
  assert.deepEqual(R3.PALETTE[R3.farbe("text", 0.5)], [0x8a, 0x8a, 0x8a]);
  assert.equal(R3.farbe("orange", 5), R3.farbe("orange", 1));
  assert.equal(R3.farbe("orange", -5), R3.farbe("orange", 0));
  for (const name of ["orange", "weiss", "saum", "flosse", "auge", "anemone", "spitze", "wasser", "sand", "plankton", "text"]) {
    const [s, n] = R3.FARBEN[name];
    assert.equal(n, name === "text" ? 1 : 8, name);
    assert.ok(s + n <= R3.PALETTE.length);
  }
});

test("dunkler: bleibt im Farbband und wird dunkler", () => {
  const f = R3.farbe("orange", 1), d = R3.dunkler(f);
  assert.ok(d < f && d >= R3.FARBEN.orange[0]);
  assert.equal(R3.dunkler(R3.farbe("orange", 0)), R3.farbe("orange", 0));
});

function fleck(r, x0, y0, b, h, art) {
  for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + b; x++) r.setze(x, y, 1, R3.rampenzeichen(0.5), R3.farbe("orange", 0.6), art);
}

test("Umriss: Fischfleck bekommt Ränder, Wasser bleibt leer", () => {
  const r = new R3.Raster(20, 10);
  fleck(r, 7, 3, 6, 4, 1);
  r.umriss(1, R3.dunkler, () => 0.5);
  for (let y = 0; y < 10; y++) for (let x = 0; x < 20; x++) {
    const i = y * 20 + x, innen = x >= 7 && x < 13 && y >= 3 && y < 7;
    if (!innen) assert.equal(r.zeichen[i], 0, `außen ${x},${y}`);
    else assert.equal(r.art[i], 1);
  }
  const g = (x, y) => R3.GLYPHEN[r.zeichen[y * 20 + x]];
  assert.equal(g(9, 3), "-");
  assert.equal(g(9, 6), "_");
  assert.equal(g(7, 5), "(");
  assert.equal(g(12, 5), ")");
  assert.equal(g(7, 3), "/");
  assert.equal(g(12, 3), "\\");
  assert.equal(g(9, 4), R3.GLYPHEN[R3.rampenzeichen(0.5)]);      // Innenzelle bleibt
  assert.ok(r.farbe[3 * 20 + 9] < R3.farbe("orange", 0.6));      // dunklere Farbe
});

test("Umriss: 12 % der Randzellen bleiben ohne Strich, nach zufall", () => {
  const a = new R3.Raster(20, 10), b = new R3.Raster(20, 10);
  fleck(a, 7, 3, 6, 4, 1); fleck(b, 7, 3, 6, 4, 1);
  a.umriss(1, R3.dunkler, () => 0.05);                            // immer unter 0.12
  const innen = R3.GLYPHEN[R3.rampenzeichen(0.5)];
  assert.ok(a.zeichen.every((z) => z === 0 || R3.GLYPHEN[z] === innen));
  let n = 0;
  b.umriss(1, R3.dunkler, () => (n++ % 8 === 0 ? 0.05 : 0.5));   // jede 8. (12.5 %) ausgelassen
  const randzellen = 6 * 4 - 4 * 2;
  let strich = 0;
  for (const z of b.zeichen) if (z !== 0 && R3.GLYPHEN[z] !== innen) strich++;
  assert.ok(strich < randzellen && strich > randzellen * 0.7, `strich ${strich}`);
});

test("Umriss: kein Strich an Rändern zur Flosse", () => {
  const r = new R3.Raster(20, 10);
  fleck(r, 7, 3, 6, 4, 1);
  fleck(r, 13, 3, 3, 4, 2);                                       // Flosse rechts daneben
  r.umriss(1, R3.dunkler, () => 0.5);
  const innen = R3.GLYPHEN[R3.rampenzeichen(0.5)];
  for (let y = 4; y < 6; y++) assert.equal(R3.GLYPHEN[r.zeichen[y * 20 + 12]], innen);
  assert.equal(R3.GLYPHEN[r.zeichen[3 * 20 + 9]], "-");
  // Flossenzellen selbst bleiben unverändert
  assert.equal(R3.GLYPHEN[r.zeichen[4 * 20 + 14]], innen);
});

test("Umriss: Fisch am Rasterrand wirft nicht", () => {
  const r = new R3.Raster(8, 4);
  fleck(r, 0, 0, 8, 4, 1);
  assert.doesNotThrow(() => r.umriss(1, R3.dunkler, Math.random));
});

test("text: schreibt Zeichen, unbekannte Zeichen werden Leerzeichen, wird beschnitten", () => {
  const r = new R3.Raster(12, 3);
  const f = R3.farbe("text", 0);
  r.text(1, 2, "Ab 9 ♪~", f);
  const z = (x) => R3.GLYPHEN[r.zeichen[2 * 12 + x]];
  assert.equal(z(1), "A"); assert.equal(z(2), "b"); assert.equal(z(4), "9");
  assert.equal(z(6), " "); assert.equal(z(7), "~");
  assert.equal(r.farbe[2 * 12 + 1], f);
  r.text(9, 2, "xyzzy", f);
  assert.equal(z(11), "z");
  r.text(-2, 0, "abc", f); assert.equal(R3.GLYPHEN[r.zeichen[0]], "c");
  assert.doesNotThrow(() => r.text(0, 9, "x", f));
});

test("stellung: yaw 90° dreht x nach -z", () => {
  const p = new Float32Array([1, 0, 0]), aus = new Float32Array(3);
  R3.stellung(p, 1, aus, { x: 0, y: 0, z: 0, yaw: Math.PI / 2, pitch: 0 });
  assert.ok(Math.abs(aus[0]) < 1e-6 && Math.abs(aus[1]) < 1e-6 && Math.abs(aus[2] + 1) < 1e-6);
});

test("stellung: pitch dreht um z, danach yaw, dann Verschiebung; aus darf p sein", () => {
  const p = new Float32Array([1, 0, 0]);
  R3.stellung(p, 1, p, { x: 10, y: 20, z: 30, yaw: 0, pitch: Math.PI / 2 });
  assert.ok(Math.abs(p[0] - 10) < 1e-5 && Math.abs(p[1] - 21) < 1e-5 && Math.abs(p[2] - 30) < 1e-5);
  const q = new Float32Array([1, 0, 0]);
  R3.stellung(q, 1, q, { x: 0, y: 0, z: 0, yaw: Math.PI / 2, pitch: Math.PI / 2 }); // erst pitch (1,0,0)→(0,1,0), yaw lässt y
  assert.ok(Math.abs(q[0]) < 1e-5 && Math.abs(q[1] - 1) < 1e-5 && Math.abs(q[2]) < 1e-5);
});

test("drehe: wie stellung ohne Verschiebung", () => {
  const n = new Float32Array([1, 0, 0, 0, 1, 0]);
  R3.drehe(n, 2, n, Math.PI / 2, 0);
  assert.ok(Math.abs(n[2] + 1) < 1e-6 && Math.abs(n[3]) < 1e-6 && Math.abs(n[4] - 1) < 1e-6);
});

test("LICHT ist normiert, CAM_D ist 7", () => {
  const l = R3.LICHT;
  assert.ok(Math.abs(Math.hypot(l[0], l[1], l[2]) - 1) < 1e-6);
  assert.ok(l[0] < 0 && l[1] > 0 && l[2] < 0);
  assert.equal(R3.CAM_D, 7);
});

test("projiziere: schnell genug für 4000 Punkte", () => {
  const n = 4000, p = new Float32Array(n * 3).map((_, i) => ((i * 7919) % 100) / 50 - 1);
  const sx = new Float32Array(n), sy = new Float32Array(n), t = new Float32Array(n), k = new R3.Kamera(142, 59);
  for (let i = 0; i < 50; i++) k.projiziere(p, n, sx, sy, t);
  const t0 = performance.now();
  for (let i = 0; i < 200; i++) k.projiziere(p, n, sx, sy, t);
  assert.ok((performance.now() - t0) / 200 < 0.5);
});

test("vier Anemonen-Paletten liefern verschiedene, gültige Farben", () => {
  const namen = ["anemone_rosa", "anemone_orange", "anemone_violett", "anemone_gruen"];
  const spitzen = new Set([R3.farbe("anemone", 1)]);
  for (const n of namen) {
    const dunkel = R3.farbe(n, 0.1), hell = R3.farbe(n, 0.9);
    assert.ok(dunkel > 0 && hell > 0 && dunkel !== hell, n);
    assert.ok(hell < R3.PALETTE.length);
    spitzen.add(R3.farbe(n, 1));
  }
  assert.equal(spitzen.size, 5);
  assert.ok(R3.PALETTE.length <= 128);
});

test("ART_SCHMUCK ist eigene Art", () => {
  for (const k of ["ART_LEER", "ART_FISCH", "ART_FLOSSE", "ART_ANEMONE", "ART_HINTEN"]) assert.notEqual(R3.ART_SCHMUCK, R3[k]);
  assert.ok(Number.isInteger(R3.ART_SCHMUCK));
  const r = new R3.Raster(4, 4);
  r.setze(1, 1, 1, 5, 7, R3.ART_SCHMUCK);
  assert.equal(r.art[1 * 4 + 1], R3.ART_SCHMUCK);
});

test("Palette qualle: tiefes Blau → Blau → fast Weiß, heller werdend; ≤ 128 Farben", () => {
  assert.ok(R3.PALETTE.length <= 128);
  const [s, n] = R3.FARBEN.qualle;
  assert.ok(n >= 5, "zu wenig Stufen: " + n);
  assert.ok(s + n <= R3.PALETTE.length);
  assert.deepEqual(R3.PALETTE[R3.farbe("qualle", 0)], [0x06, 0x12, 0x4a]);
  assert.deepEqual(R3.PALETTE[R3.farbe("qualle", 1)], [0xe8, 0xf6, 0xff]);
  const lum = (c) => c[0] + c[1] + c[2];
  for (let i = 1; i < n; i++) assert.ok(lum(R3.PALETTE[s + i]) > lum(R3.PALETTE[s + i - 1]), "Stufe " + i);
  // Mitte geht durch das kräftige Blau #3a8cff: Blau überwiegt deutlich
  const mitte = R3.PALETTE[s + Math.floor(n / 2)];
  assert.ok(mitte[2] > 200 && mitte[2] > mitte[0] + 100, "Mitte nicht blau: " + mitte);
  // die Bänder davor bleiben, wo sie waren
  assert.deepEqual(R3.PALETTE[R3.farbe("orange", 1)], [0xff, 0x9a, 0x2e]);
  assert.deepEqual(R3.PALETTE[R3.farbe("text", 0.5)], [0x8a, 0x8a, 0x8a]);
  assert.equal(R3.dunkler(R3.farbe("qualle", 0)), R3.farbe("qualle", 0));
  assert.ok(R3.dunkler(R3.farbe("qualle", 1)) >= s);
});

test("ART_QUALLE ist eigene Art", () => {
  for (const k of ["ART_LEER", "ART_FISCH", "ART_FLOSSE", "ART_ANEMONE", "ART_HINTEN", "ART_SCHMUCK"]) assert.notEqual(R3.ART_QUALLE, R3[k]);
  assert.ok(Number.isInteger(R3.ART_QUALLE));
  const r = new R3.Raster(4, 4);
  r.setze(2, 1, 1, 5, 7, R3.ART_QUALLE);
  assert.equal(r.art[1 * 4 + 2], R3.ART_QUALLE);
});
