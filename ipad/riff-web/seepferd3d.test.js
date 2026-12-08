// Tests für seepferd3d.js (Seepferdchen als Punktwolke: aufrecht, Ringelschwanz, Balzfarbe).
// Aufruf: node --test ipad/riff-web/*.test.js
const test = require("node:test");
const assert = require("node:assert/strict");
const R3 = Object.assign({}, require("./raum.js"), require("./raster.js"));
const { Seepferd3D } = require("./seepferd3d.js");

const SP = 142, ZE = 59;

function buehne(groesse = 0.5) {
  const raster = new R3.Raster(SP, ZE), kamera = new R3.Kamera(SP, ZE);
  for (let i = 0; i < 300; i++) kamera.folge([0, 1.2, 0], 0.1);
  const s = new Seepferd3D(3, 1, { groesse });
  Object.assign(s.lage, { x: 0, y: 1.2, z: 0, yaw: 0, pitch: 0 });
  return { raster, kamera, s };
}

function ausdehnung(r) {
  let x0 = Infinity, x1 = -1, y0 = Infinity, y1 = -1, n = 0;
  for (let i = 0; i < r.zeichen.length; i++) {
    if (r.art[i] !== R3.ART_TIER) continue;
    const x = i % r.spalten, y = Math.floor(i / r.spalten);
    n++; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
  }
  return { n, breit: x1 - x0 + 1, hoch: y1 - y0 + 1 };
}

test("ART_TIER ist eine eigene Art", () => {
  assert.equal(typeof R3.ART_TIER, "number");
  for (const a of [R3.ART_LEER, R3.ART_FISCH, R3.ART_FLOSSE, R3.ART_ANEMONE, R3.ART_HINTEN, R3.ART_SCHMUCK, R3.ART_QUALLE])
    assert.notEqual(R3.ART_TIER, a);
});

test("zeichnet bei 142×59 sichtbare ART_TIER-Zellen, aufrecht (Höhe in Zellen·2 > Breite)", () => {
  const { raster, kamera, s } = buehne();
  s.zeichne(raster, kamera);
  const a = ausdehnung(raster);
  assert.ok(a.n > 40, "zu wenige Zellen: " + a.n);
  assert.ok(2 * a.hoch > a.breit, `hoch ${a.hoch}, breit ${a.breit}`);
});

test("schwanzRoll 1 macht die Schwanzspitze höher als bei 0", () => {
  const { raster, kamera, s } = buehne();
  const spitzeY = (roll) => {
    s.form.schwanzRoll = roll;
    s.zeichne(raster, kamera);
    return s.p[3 * s.schwanzSpitze + 1];
  };
  const locker = spitzeY(0), eingerollt = spitzeY(1);
  assert.ok(eingerollt > locker + 0.05, `locker ${locker}, eingerollt ${eingerollt}`);
});

test("balz 0 → nur palette[0], balz 1 → nur palette[1] (außer Auge)", () => {
  const im = (f, name) => f >= R3.FARBEN[name][0] && f < R3.FARBEN[name][0] + R3.FARBEN[name][1];
  for (const [balz, soll, nicht] of [[0, "anemone_orange", "koralle"], [1, "koralle", "anemone_orange"]]) {
    const { raster, kamera, s } = buehne();
    s.form.balz = balz;
    s.zeichne(raster, kamera);
    let gesehen = 0;
    for (let i = 0; i < raster.zeichen.length; i++) {
      if (raster.art[i] !== R3.ART_TIER || im(raster.farbe[i], "auge") || im(raster.farbe[i], "saum")) continue;
      assert.ok(!im(raster.farbe[i], nicht), `balz ${balz}: Farbe aus ${nicht}`);
      if (im(raster.farbe[i], soll)) gesehen++;
    }
    assert.ok(gesehen > 20, `balz ${balz}: ${soll} kaum zu sehen (${gesehen})`);
  }
});

test("Palette bleibt ≤ 128 Farben", () => {
  assert.ok(R3.PALETTE.length <= 128);
});

test("radius() = 0.6·groesse", () => {
  assert.ok(Math.abs(new Seepferd3D(1, 1, { groesse: 0.5 }).radius() - 0.3) < 1e-12);
});

test("zeichne legt nichts an und braucht bei dichte 1 < 0.3 ms", () => {
  const { raster, kamera, s } = buehne();
  const puffer = { p: s.p, sx: s.sx, sy: s.sy, tz: s.tz };
  for (let i = 0; i < 200; i++) { s.form.flosse += 0.2; s.zeichne(raster, kamera); }
  for (const [k, v] of Object.entries(puffer)) assert.equal(s[k], v, k);
  const t0 = process.hrtime.bigint();
  for (let i = 0; i < 2000; i++) { s.form.flosse += 0.2; s.form.schwanzRoll = (i % 100) / 100; s.zeichne(raster, kamera); }
  const ms = Number(process.hrtime.bigint() - t0) / 1e6 / 2000;
  assert.ok(ms < 0.3, ms + " ms");
});

// --- Zucken und Kopf (Plan Tanzen, Task 2) ---
function punkte(form) {
  const { raster, kamera, s } = buehne(1);
  Object.assign(s.lage, { x: 0, y: 0, z: 0 });
  Object.assign(s.form, form);
  s.zeichne(raster, kamera);
  return { s, p: Float64Array.from(s.p) };
}
const mittelX = (s, a, b, wahl) => {
  let sum = 0, n = 0;
  for (let i = 0; i < s.punktzahl; i++) if (s.typ[i] === 0 && wahl(s.par[i])) { sum += b[3 * i] - a[3 * i]; n++; }
  return sum / n;
};

test("Zucken: die Welle läuft von den Schultern zur Schwanzspitze", () => {
  const A = punkte({ zuckStaerke: 0, zucken: 0 }), B = punkte({ zuckStaerke: 1, zucken: 0 }), C = punkte({ zuckStaerke: 1, zucken: 0.25 });
  const s = A.s, H = s.groesse, oben = (t) => t < 0.2, unten = (t) => t > 0.7;
  assert.ok(mittelX(s, A.p, B.p, oben) >= 0.04 * H, "Schultern zucken nicht: " + mittelX(s, A.p, B.p, oben));
  assert.ok(mittelX(s, A.p, C.p, oben) < 0.01 * H, "Schultern zucken noch");
  assert.ok(mittelX(s, A.p, B.p, unten) < 0.01 * H, "unten zuckt schon");
  assert.ok(mittelX(s, A.p, C.p, unten) >= 0.03 * H, "Welle kommt unten nicht an: " + mittelX(s, A.p, C.p, unten));
});

test("Kopf: kopf +0.3 gegen −0.3 bewegt die Schnauzenspitze in z um ≥ 0.05·H in Gegenrichtung", () => {
  const P = punkte({ kopf: 0.3 }), M = punkte({ kopf: -0.3 }), s = P.s;
  let spitze = -1;
  for (let i = 0; i < s.punktzahl; i++) if (s.typ[i] === 2 && (spitze < 0 || s.par[i] > s.par[spitze])) spitze = i;
  const zP = P.p[3 * spitze + 2], zM = M.p[3 * spitze + 2];
  assert.ok(zP - zM >= 0.05 * s.groesse, `z ${zM.toFixed(3)} → ${zP.toFixed(3)}`);
});

test("Vorgabe zucken/zuckStaerke/kopf 0: gleiche Punkte wie ohne die Werte", () => {
  const A = punkte({}), B = punkte({ zucken: 0.4, zuckStaerke: 0, kopf: 0 });
  for (let i = 0; i < A.s.schwanzStart; i++) assert.ok(Math.abs(A.p[i] - B.p[i]) < 1e-9);
  assert.equal(A.s.form.zucken, 0); assert.equal(A.s.form.zuckStaerke, 0); assert.equal(A.s.form.kopf, 0);
});
