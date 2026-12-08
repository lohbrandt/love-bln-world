// Tests für fisch3d.js (Punktwolke mit Licht, Streifen, Flossen, Auge). Aufruf: node --test ipad/riff-web/
const test = require("node:test");
const assert = require("node:assert/strict");
const R3 = Object.assign({}, require("./raum.js"), require("./raster.js"), require("./fisch3d.js"));

const SP = 142, ZE = 59;
// Weltlage, in der die Fischmitte bei 142×59 in der Bildmitte liegt (Ursprung bei Zeile 0.75·59, 24.8 Zellen/Einheit).
const MITTE_Y = (0.75 * ZE - ZE / 2) / (0.42 * ZE);

function bild(fisch, t = 0, sp = SP, ze = ZE) {
  const raster = new R3.Raster(sp, ze), kamera = new R3.Kamera(sp, ze);
  fisch.zeichne(raster, kamera, t);
  return raster;
}

function neuerFisch(lage = {}, schwimm = {}) {
  const f = new R3.Fisch3D(1, 7);
  Object.assign(f.lage, { x: 0, y: MITTE_Y, z: 0, yaw: 0, pitch: 0 }, lage);
  Object.assign(f.schwimm, schwimm);
  return f;
}

const imBand = (name, f) => f >= R3.FARBEN[name][0] && f < R3.FARBEN[name][0] + R3.FARBEN[name][1];
const STRICHE = new Set(["-", "|", "/", "\\"].map((c) => R3.GLYPHEN.indexOf(c)));

// Spalten- und Zeilenschwerpunkt aller Zellen, für die `wahl(i)` gilt.
function schwerpunkt(r, wahl) {
  let n = 0, sx = 0, sy = 0;
  for (let i = 0; i < r.art.length; i++) if (wahl(i)) { n++; sx += i % r.spalten; sy += (i / r.spalten) | 0; }
  return { n, x: sx / n, y: sy / n };
}

test("SCHWIMM_RUHE und Grundfelder", () => {
  assert.deepEqual(R3.SCHWIMM_RUHE, { effort: 0.5, hz: 0.9, phase: 0, turn: 0, brake: 0, bauch: 0, shimmy: 0, pochen: 0, seufzer: 0 });
  const f = new R3.Fisch3D(1, 1);
  assert.deepEqual(f.schwimm, R3.SCHWIMM_RUHE);
  assert.notEqual(f.schwimm, R3.SCHWIMM_RUHE);              // eigene Kopie, Task 5 schreibt hinein
  for (const k of ["x", "y", "z", "yaw", "pitch"]) assert.equal(typeof f.lage[k], "number");
  assert.ok(f.glanz >= 0 && f.glanz <= 1);
  assert.ok(f.radius() > 0);
  assert.ok(new R3.Fisch3D(2, 1).radius() > 1.9 * f.radius());
});

test("Fisch erscheint orange-weiß, mit Saum, Flossenstrichen und Auge", () => {
  const r = bild(neuerFisch());
  let orange = 0, weiss = 0, saum = 0, striche = 0, auge = 0;
  for (let i = 0; i < r.art.length; i++) {
    const f = r.farbe[i];
    if (r.art[i] === R3.ART_FISCH) {
      if (imBand("orange", f)) orange++;
      else if (imBand("weiss", f)) weiss++;
      else if (imBand("saum", f)) saum++;
      else if (imBand("auge", f)) auge++;
    } else if (r.art[i] === R3.ART_FLOSSE && STRICHE.has(r.zeichen[i])) striche++;
  }
  // Ruling: Schwellen auf den echten Maßstab (Fisch 1 Einheit lang = 41 Spalten × ~10 Zeilen) umgerechnet.
  assert.ok(orange > 150, `orange ${orange}`);
  assert.ok(weiss > 60, `weiss ${weiss}`);
  assert.ok(saum > 15, `saum ${saum}`);
  assert.ok(striche > 40, `striche ${striche}`);
  assert.ok(auge >= 1, `auge ${auge}`);
});

test("3D-Schattierung: Rücken heller als Bauch", () => {
  const r = bild(neuerFisch());
  const istRumpf = (i) => r.art[i] === R3.ART_FISCH && r.zeichen[i] >= 1 && r.zeichen[i] <= R3.RAMPE.length;
  const m = schwerpunkt(r, istRumpf);
  let oben = 0, nOben = 0, unten = 0, nUnten = 0;
  for (let i = 0; i < r.art.length; i++) {
    if (!istRumpf(i)) continue;
    const dichte = R3.RAMPE.length + 1 - r.zeichen[i];      // '@' = 23, '.' = 1
    if (((i / r.spalten) | 0) < m.y) { oben += dichte; nOben++; } else { unten += dichte; nUnten++; }
  }
  assert.ok(nOben > 50 && nUnten > 50);
  assert.ok(oben / nOben > unten / nUnten + 2, `oben ${oben / nOben} unten ${unten / nUnten}`);
});

test("yaw 0 schaut nach rechts; Drehung um 180° spiegelt: Auge wechselt die Seite", () => {
  for (const [yaw, rechts] of [[0, true], [Math.PI, false]]) {
    const r = bild(neuerFisch({ yaw }));
    const koerper = schwerpunkt(r, (i) => r.art[i] === R3.ART_FISCH);
    const auge = schwerpunkt(r, (i) => imBand("auge", r.farbe[i]));
    assert.ok(auge.n >= 1, `yaw ${yaw}: kein Auge`);
    if (rechts) assert.ok(auge.x > koerper.x + 10, `yaw 0: Auge ${auge.x} Körper ${koerper.x}`);
    else assert.ok(auge.x < koerper.x - 10, `yaw π: Auge ${auge.x} Körper ${koerper.x}`);
  }
});

test("Schwanzschlag bewegt den Schwanz, nicht den Kopf", () => {
  // Schräg von hinten oben gesehen, damit die Seitenwelle (lokales z) im Bild sichtbar wird.
  const lage = { yaw: 0.7 };
  const a = bild(neuerFisch(lage, { effort: 1, phase: 0 }));
  const b = bild(neuerFisch(lage, { effort: 1, phase: Math.PI }));
  // Spaltenbereich des Fisches aus beiden Bildern
  let lo = SP, hi = 0;
  for (const r of [a, b]) for (let i = 0; i < r.art.length; i++) if (r.art[i]) { const x = i % SP; if (x < lo) lo = x; if (x > hi) hi = x; }
  const breite = hi - lo + 1;
  let kopfGleich = 0, kopf = 0, schwanzVerschieden = 0;
  for (let i = 0; i < a.art.length; i++) {
    if (!a.art[i] && !b.art[i]) continue;
    // Ruling: verglichen wird die Belegung (art), nicht Zeichen/Farbe. Die Welle der Vorgabe hat am Kopf
    // 0.014·effort Ausschlag; die mitgekippte Normale ändert dort die Schattierung um eine Rampenstufe.
    const x = i % SP, gleich = a.art[i] === b.art[i];
    if (x > hi - breite / 5) { kopf++; if (gleich) kopfGleich++; }                 // vorderes Fünftel (Kopf rechts)
    else if (x < lo + breite * 0.3 && !gleich) schwanzVerschieden++;             // hinteres Drittel
  }
  assert.ok(kopf > 20);
  assert.ok(kopfGleich / kopf >= 0.9, `Kopf gleich ${kopfGleich}/${kopf}`);
  assert.ok(schwanzVerschieden > 25, `Schwanz verschieden ${schwanzVerschieden}`);
});

test("Brustflossen: brake öffnet sie weiter", () => {
  const zu = new R3.Fisch3D(1, 3), auf = new R3.Fisch3D(1, 3);
  auf.schwimm.brake = 1;
  assert.ok(auf.brustwinkel(0) > zu.brustwinkel(0) + 0.3);
  assert.notEqual(zu.brustwinkel(0), zu.brustwinkel(0.2));   // rudern über die Zeit
});

test("dichte 0.5 hat höchstens ein Drittel der Punkte", () => {
  const voll = new R3.Fisch3D(1, 1, 1), halb = new R3.Fisch3D(1, 1, 0.5);
  assert.ok(voll.punktzahl > 5000);
  assert.ok(halb.punktzahl <= voll.punktzahl / 3, `${halb.punktzahl} / ${voll.punktzahl}`);
});

test("zeichne legt keine neuen Arrays an", () => {
  const f = neuerFisch();
  const raster = new R3.Raster(SP, ZE), kamera = new R3.Kamera(SP, ZE);
  f.zeichne(raster, kamera, 0);
  const n = f.punktzahl;
  const puffer = Object.entries(f).filter(([, v]) => ArrayBuffer.isView(v));
  assert.ok(puffer.length >= 5);
  const p = f.p;
  f.schwimm.phase = 1.3;
  f.zeichne(raster, kamera, 0.5);
  assert.equal(f.punktzahl, n);
  assert.equal(f.p, p);
  for (const [k, v] of puffer) assert.equal(f[k], v, `Puffer ${k} ersetzt`);
});

test("zeichne bleibt endlich bei wilden Werten und kleinem Raster", () => {
  const f = neuerFisch({}, { effort: 3, turn: 2, brake: 1, phase: 1e6 });
  const r = bild(f, 1e5, 20, 8);
  for (let i = 0; i < r.tiefe.length; i++) assert.ok(r.tiefe[i] === Infinity || Number.isFinite(r.tiefe[i]));
});

function welleVon(schwimm) {
  const f = neuerFisch({}, schwimm);
  bild(f);
  return f.welle;
}
const imS = (w, s) => w[Math.round(s / R3.S_MAX * (w.length - 1))];

test("Bauchwelle: Bauch schwingt, Kopf kaum", () => {
  const ph = Math.PI / 2;
  const ohne = welleVon({ effort: 1, phase: ph, bauch: 0, shimmy: 0 });
  const mit = welleVon({ effort: 1, phase: ph, bauch: 1, shimmy: 1 });
  assert.ok(Math.abs(imS(mit, 0.5)) >= 2 * Math.abs(imS(ohne, 0.5)), `Bauch ${imS(mit, 0.5)} vs ${imS(ohne, 0.5)}`);
  assert.ok(Math.abs(imS(mit, 0.02) - imS(ohne, 0.02)) < 0.003, "Kopf unverändert");
  // Reihenfolge der Amplituden (Hüllkurve): Maximum über mehrere Phasen, da sin(phase − 3.4·s) bei einer Phase klein sein kann
  const hue = (s) => { let m = 0; for (let k = 0; k < 8; k++) m = Math.max(m, Math.abs(imS(welleVon({ effort: 1, phase: k * Math.PI / 4, bauch: 1, shimmy: 1 }), s))); return m; };
  assert.ok(hue(0.05) < hue(0.5), "Kopf < Bauch");
  assert.ok(hue(0.5) < hue(1.2), "Bauch < Schwanz");
});

test("Ohne bauch/shimmy unverändert", () => {
  const phase = 1.1, eff = 0.7;
  const w = welleVon({ effort: eff, phase, bauch: 0, shimmy: 0 });
  for (const s of [0.1, 0.4, 0.7, 1.0, 1.3]) {
    const fi = Math.round(s / R3.S_MAX * (w.length - 1)), sf = fi / (w.length - 1) * R3.S_MAX;
    const alt = eff * (0.014 + 0.105 * sf * sf) * Math.sin(phase - 3.4 * sf);
    assert.ok(Math.abs(w[fi] - alt) < 1e-6, `s=${sf}: ${w[fi]} vs ${alt}`);
  }
});

// Körperpunkte (Typ 0) aus f.p nach zeichne; Fach f gehört zu s = f/279·1.4
function koerperPunkte(f) {
  const n = f.punktzahl, aus = [];
  for (let i = 0; i < n; i++) if (f.typ[i] === 0) aus.push(i);
  return aus;
}

test("Pochen wölbt den Bauch nach unten und zur Seite, Kopf bleibt", () => {
  const a = neuerFisch({}, { effort: 0 }), b = neuerFisch({}, { effort: 0, pochen: 1 });
  bild(a); bild(b);
  let tiefA = Infinity, tiefB = Infinity, kopfMax = 0, breitA = 0, breitB = 0, hoch = 0, tief = 0;
  for (const i of koerperPunkte(a)) {
    const s = a.fach[i] / 279 * 1.4, k = 3 * i;
    if (s < 0.15) for (let d = 0; d < 3; d++) kopfMax = Math.max(kopfMax, Math.abs(a.p[k + d] - b.p[k + d]));
    if (a.fach[i] >= 97 && a.fach[i] <= 103) {
      tiefA = Math.min(tiefA, a.p[k + 1]); tiefB = Math.min(tiefB, b.p[k + 1]);
      breitA = Math.max(breitA, Math.abs(a.p[k + 2])); breitB = Math.max(breitB, Math.abs(b.p[k + 2]));
      hoch = Math.max(hoch, a.p[k + 1]);
    }
  }
  const halbhoehe = hoch - MITTE_Y;
  assert.ok(tiefA - tiefB >= 0.1 * halbhoehe, `tiefer um ${tiefA - tiefB}, Halbhöhe ${halbhoehe}`);
  assert.ok(breitB > breitA * 1.05, `Breite ${breitA} -> ${breitB}`);
  assert.ok(kopfMax < 1e-6, `Kopf bewegt um ${kopfMax}`);
});

test("Seufzer bläht den Körper 6…10 % auf", () => {
  const a = neuerFisch({}, { effort: 0 }), b = neuerFisch({}, { effort: 0, seufzer: 1 });
  bild(a); bild(b);
  const hoehe = (f) => {
    let lo = Infinity, hi = -Infinity;
    for (const i of koerperPunkte(f)) { lo = Math.min(lo, f.p[3 * i + 1] - MITTE_Y); hi = Math.max(hi, f.p[3 * i + 1] - MITTE_Y); }
    return hi - lo;
  };
  const q = hoehe(b) / hoehe(a);
  assert.ok(q > 1.06 && q < 1.10, `Faktor ${q}`);
});

test("Ohne pochen/seufzer unverändert", () => {
  const a = neuerFisch(), b = neuerFisch({}, { pochen: 0, seufzer: 0 });
  bild(a, 0.3); bild(b, 0.3);
  for (let k = 0; k < 3 * a.punktzahl; k++) assert.equal(a.p[k], b.p[k]);
});

test("palette: ein Fisch in anderem Farbband malt keine Clownfisch-Farbe, ohne Angabe bleibt er orange", () => {
  const [o0, on] = R3.FARBEN.orange, [p0, pn] = R3.FARBEN.plankton;
  const zaehle = (r, a, n) => { let z = 0; for (let i = 0; i < r.farbe.length; i++) if (r.art[i] !== R3.ART_LEER && r.farbe[i] >= a && r.farbe[i] < a + n) z++; return z; };
  const f = new R3.Fisch3D(0.6, 3, 1, { palette: "plankton" });
  f.lage.y = MITTE_Y;
  const r = bild(f);
  assert.equal(zaehle(r, o0, on), 0);
  assert.ok(zaehle(r, p0, pn) > 30, "plankton-Zellen: " + zaehle(r, p0, pn));
  const c = new R3.Fisch3D(0.6, 3, 1);
  c.lage.y = MITTE_Y;
  assert.ok(zaehle(bild(c), o0, on) > 30);
});

// ---------- Erbgut (Fisch-Börse) ----------

const ERB = (e = {}) => Object.assign({ laenge: 1, dicke: 1, streifen: 3, streifenBreite: 1, farbe: 0.5, flosse: 1 }, e);
const mitErbgut = (e, lage = {}) => {
  const f = new R3.Fisch3D(1, 7, 1, { erbgut: ERB(e) });
  Object.assign(f.lage, { x: 0, y: MITTE_Y, z: 0, yaw: 0, pitch: 0 }, lage);
  return f;
};
const pruefsumme = (a) => { let s = 0; for (let i = 0; i < a.length; i++) s += a[i] * ((i % 7) + 1); return s; };
const zaehle = (r, wahl) => { let n = 0; for (let i = 0; i < r.art.length; i++) if (wahl(i)) n++; return n; };
const ausdehnung = (r, art) => {
  let x0 = 1e9, x1 = -1, y0 = 1e9, y1 = -1;
  for (let i = 0; i < r.art.length; i++) if (r.art[i] === art) {
    const x = i % r.spalten, y = (i / r.spalten) | 0;
    x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
  }
  return { breit: x1 - x0 + 1, hoch: y1 - y0 + 1, x0, x1 };
};

test("ohne Erbgut ist der Fisch Punkt für Punkt der alte (Prüfsumme vor der Börse)", () => {
  const f = new R3.Fisch3D(1.5, 8, 1);
  assert.equal(f.punktzahl, 10364);
  assert.equal(pruefsumme(f.basis), -1278.2700362342875);
  assert.equal(pruefsumme(f.basisN), 7444.2825827776105);
  assert.equal(pruefsumme(f.band), 50793);
  assert.equal(pruefsumme(f.brust), 2404.9235171424225);
  assert.equal(f.skala, 1);
  assert.equal(f.palette, null);
});

test("Erbgut mit den Vorgabewerten ergibt denselben Körper wie ohne", () => {
  const a = new R3.Fisch3D(1, 7), b = new R3.Fisch3D(1, 7, 1, { erbgut: ERB() });
  assert.deepEqual(b.basis, a.basis); assert.deepEqual(b.band, a.band);
  assert.equal(b.palette, "orange");
});

test("dicke macht den Körper höher", () => {
  const maxY = (f) => { let m = 0; for (let i = 0; i < f.punktzahl; i++) if (f.typ[i] === 0) m = Math.max(m, Math.abs(f.basis[3 * i + 1])); return m; };
  const v = maxY(mitErbgut({ dicke: 1.25 })) / maxY(mitErbgut({ dicke: 0.8 }));
  assert.ok(v > 1.5 && v < 1.6, "Verhältnis " + v);
});

test("streifen 0 hat kein Weiß, 3 mehr als 1; die Breite zählt", () => {
  const weiss = (e) => { const r = bild(mitErbgut(e)); return zaehle(r, (i) => r.art[i] === R3.ART_FISCH && imBand("weiss", r.farbe[i])); };
  const w0 = weiss({ streifen: 0 }), w1 = weiss({ streifen: 1 }), w2 = weiss({ streifen: 2 }), w3 = weiss({ streifen: 3 });
  assert.ok(w0 <= 4, "nur der Glanz im Auge ist weiß: " + w0);
  assert.ok(w1 > 20 && w2 > w1 + 10 && w3 > w2, [w1, w2, w3].join(" "));
  assert.ok(weiss({ streifenBreite: 1.6 }) > 1.3 * w3);
  assert.ok(weiss({ streifenBreite: 0.6 }) < 0.8 * w3);
});

test("flosse verlängert die Flossen: der Fisch reicht weiter nach hinten und wird höher", () => {
  const kurz = ausdehnung(bild(mitErbgut({ flosse: 0.8 })), R3.ART_FLOSSE), lang = ausdehnung(bild(mitErbgut({ flosse: 1.4 })), R3.ART_FLOSSE);
  assert.ok(lang.x0 < kurz.x0 - 2, lang.x0 + " " + kurz.x0);
  assert.ok(lang.hoch > kurz.hoch);
});

test("farbe wählt eines von fünf Farbbändern", () => {
  const baender = [0.05, 0.25, 0.5, 0.75, 0.95].map((farbe) => mitErbgut({ farbe }).palette);
  assert.equal(new Set(baender).size, 5);
  assert.equal(baender[2], "orange");
  for (const b of baender) assert.ok(R3.FARBEN[b], b);
  const r = bild(mitErbgut({ farbe: 0.95 }));
  assert.equal(zaehle(r, (i) => r.art[i] === R3.ART_FISCH && imBand("orange", r.farbe[i])), 0);
  assert.ok(zaehle(r, (i) => r.art[i] === R3.ART_FISCH && imBand(baender[4], r.farbe[i])) > 150);
  assert.equal(new R3.Fisch3D(1, 7, 1, { palette: "wasser", erbgut: ERB({ farbe: 0.95 }) }).palette, "wasser");
});

test("skala verkleinert den gezeichneten Fisch, ohne neue Puffer", () => {
  const f = mitErbgut({}), voll = ausdehnung(bild(f), R3.ART_FISCH), puffer = f.p;
  f.skala = 0.5;
  const halb = ausdehnung(bild(f), R3.ART_FISCH);
  assert.ok(Math.abs(halb.breit - voll.breit / 2) <= 1.5, halb.breit + " " + voll.breit);
  assert.ok(Math.abs(halb.hoch - voll.hoch / 2) <= 1.5);
  assert.equal(f.p, puffer);
});

test("fremde Werte im Erbgut machen keinen kaputten Fisch", () => {
  const f = new R3.Fisch3D(1, 7, 1, { erbgut: { dicke: NaN, streifen: 99, streifenBreite: -4, farbe: "rot", flosse: Infinity } });
  for (let i = 0; i < f.basis.length; i++) assert.ok(Number.isFinite(f.basis[i]));
  assert.ok(R3.FARBEN[f.palette]);
  bild(f);
});
