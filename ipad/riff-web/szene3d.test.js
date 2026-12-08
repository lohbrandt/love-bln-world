// Tests für szene3d.js (Zusammenbau, Umgebung, Leistungsbudget). Aufruf: node --test ipad/riff-web/*.test.js
const test0 = require("node:test");
const assert = require("node:assert/strict");
const R3 = Object.assign({}, require("./raum.js"), require("./raster.js"));
const S = require("./szene3d.js");
const { Dynamik, demoSpektrum, baender } = require("./klang.js");
const { festerZufall } = require("./testzufall.js");
// Yuka würfelt mit Math.random: jeder Test bekommt einen eigenen, festen Zufall (unabhängig von der Reihenfolge)
const test = (name, fn) => test0(name, (...a) => { festerZufall(7); return fn(...a); });

function klang(werte = {}) {
  return Object.assign({ pegel: 0.6, bass: 0.5, mitte: 0.4, hoehe: 0.3, schlag: 0, knall: false, bpm: 120, stille: 0 }, werte);
}
const zaehle = (r, pruefe) => { let n = 0; for (let i = 0; i < r.zeichen.length; i++) if (pruefe(i)) n++; return n; };
const orange = (r) => zaehle(r, (i) => r.art[i] === R3.ART_FISCH && r.farbe[i] >= R3.FARBEN.orange[0] && r.farbe[i] < R3.FARBEN.orange[0] + R3.FARBEN.orange[1]);
const anemone = (r) => zaehle(r, (i) => r.art[i] === R3.ART_ANEMONE);
const zeile = (r, y) => { let s = ""; for (let x = 0; x < r.spalten; x++) s += R3.GLYPHEN[r.zeichen[y * r.spalten + x]]; return s; };

function laufe(s, sek, k) { for (let i = 0; i < Math.round(sek * 60); i++) { s.schritt(1 / 60, k); s.bild(); } }

test("Raster hat genau die Größe, für 20×8 bis 200×80", () => {
  for (const [b, h] of [[20, 8], [38, 59], [142, 59], [200, 80], [20, 80], [200, 8]]) {
    const s = new S.Szene3D(b, h);
    laufe(s, 1, klang());
    const r = s.bild();
    assert.equal(r.spalten, b);
    assert.equal(r.zeilen, h);
    assert.equal(r.zeichen.length, b * h);
  }
});

test("Fische und Anemone sichtbar bei 142×59 und bei 38×59 (Split View)", () => {
  for (const [b, h] of [[142, 59], [38, 59]]) {
    const s = new S.Szene3D(b, h);
    laufe(s, 3, klang());
    const r = s.bild();
    assert.ok(orange(r) > 0, b + "×" + h + ": keine orange Zellen");
    assert.ok(anemone(r) > 0, b + "×" + h + ": keine Anemonenzellen");
    // 60 s Demo mit allen Tieren: nichts wirft, nichts wird NaN (Review Focus 5)
    assert.doesNotThrow(() => demoSzene(s, 60));
    for (const t of s.seepferde.tiere) for (const w of [t.lage.x, t.lage.y, t.lage.z]) assert.ok(Number.isFinite(w));
  }
});

test("5 Seesterne, auf Sand und zwei Felsen; leuchten beim Demo-Takt", () => {
  const s = new S.Szene3D(142, 59);
  assert.equal(s.seesterne.length, 5);
  let aufFels = 0, hoch = 0;
  demoSzene(s, 20, () => { for (const st of s.seesterne) hoch = Math.max(hoch, st.leuchten); });
  for (const st of s.seesterne) {
    assert.ok(Math.abs(st.lage.y - s.boden(st.lage.x, st.lage.z)) <= 0.02, "schwebt");
    if (st.lage.y > 0.1) aufFels++;
  }
  assert.equal(aufFels, 2, "Seesterne auf Felsen: " + aufFels);
  assert.ok(hoch >= 0.55, "leuchten nie: " + hoch);
});

test("Zwei Seepferdchen-Paare an verschiedenen Korallen", () => {
  const s = new S.Szene3D(142, 59);
  assert.equal(s.seepferdPaare.length, 2);
  const [a, b] = s.seepferdPaare.map((p) => p.korallen[p.zuhause]);
  assert.ok(Math.hypot(a.x - b.x, a.z - b.z) > 3, "Paare zu nah beieinander");
});

test("Seepferdchen sichtbar (ART_TIER), wenn die Kamera bei der Zuhause-Koralle ist", () => {
  const s = new S.Szene3D(142, 59);
  laufe(s, 1, klang({ pegel: 0.1, bass: 0.1, bpm: 0 }));
  for (let i = 0; i < 300; i++) s.kamera.folge([-2.3, 0.8, 1.2], 0.1);
  const r = s.bild();
  assert.ok(zaehle(r, (i) => r.art[i] === R3.ART_TIER) > 20, "kaum Seepferdchen");
});

test("Kamera folgt im Tanz der Paarmitte (verhalten.ergebnis.kameraZiel)", () => {
  const s = new S.Szene3D(142, 59);
  let n = 0, nah = 0;
  demoSzene(s, 40, (i) => {
    if (i < 600 || s.verhalten.regler.tanz < 0.9) return;
    const kz = s.verhalten.ergebnis.kameraZiel;
    n++;
    if (Math.abs(s.kamera.kx - kz[0]) < 1.0) nah++;
  });
  assert.ok(n > 60, "kaum Tanz: " + n);
  assert.ok(nah / n >= 0.8, `Kamera nah am Ziel nur ${(100 * nah / n).toFixed(0)} %`);
});

test("20×8: läuft ohne Ausnahme, Fisch und Anemone bleiben im Bild", () => {
  const s = new S.Szene3D(20, 8);
  // Ruling Riff lebendig: nach 2 s prüfen – danach darf der Fisch auf einen weiten Ausflug (Anemone dann außer Sicht)
  assert.doesNotThrow(() => laufe(s, 2, klang({ schlag: 1, bass: 0.9 })));
  const r = s.bild();
  assert.ok(orange(r) > 0 || zaehle(r, (i) => r.art[i] === R3.ART_FISCH) > 0, "kein Fisch");
  assert.ok(anemone(r) > 0, "keine Anemone");
  assert.doesNotThrow(() => laufe(s, 4, klang({ schlag: 1, bass: 0.9 })));
  assert.doesNotThrow(() => demoSzene(s, 60));   // alle Tiere, Review Focus 5
});

test("dt 5 s: nichts wird NaN, Bild wird gebaut", () => {
  const s = new S.Szene3D(142, 59);
  laufe(s, 1, klang());
  s.schritt(5, klang({ knall: true }));
  const r = s.bild();
  for (const f of s.fische) for (const w of [f.lage.x, f.lage.y, f.lage.z, f.lage.yaw, f.lage.pitch]) assert.ok(Number.isFinite(w));
  assert.ok(Number.isFinite(s.licht) && Number.isFinite(s.glut));
  assert.ok(s.kamera.kx === s.kamera.kx && Number.isFinite(s.kamera.ky));
  assert.ok(orange(r) > 0 && anemone(r) > 0);
  for (const t of s.seepferde.tiere) for (const w of [t.lage.x, t.lage.y, t.lage.z, t.lage.yaw, t.lage.pitch]) assert.ok(Number.isFinite(w), "Seepferd NaN");
  for (const st of s.seesterne) for (const w of [st.lage.x, st.lage.y, st.lage.z, st.leuchten, st.einrollen]) assert.ok(Number.isFinite(w), "Seestern NaN");
});

test("Infozeile zeigt Quelle, Zustand und BPM, nur ASCII", () => {
  const s = new S.Szene3D(142, 59);
  assert.equal(s.quelle, "Demo");
  s.quelle = "Mikrofon";
  laufe(s, 1, klang({ bpm: 128, bass: 0.07, mitte: 0.5, hoehe: 0.99 }));
  assert.match(s.info, /^Mikrofon {2}\S+ {2}\* 128 {2}B07 M50 H99 {2}T[1-4-]$/);
  assert.ok(s.info.includes(s.verhalten.zustand));
  const r = s.bild();
  assert.equal(zeile(r, 58).slice(0, s.info.length), s.info);
  laufe(s, 0.2, klang({ bpm: 0 }));
  assert.ok(s.info.includes("* -"));
  for (const c of s.info) assert.ok(c.charCodeAt(0) < 128);
});

test("Höhen-Sprung → Blasen steigen und vergehen", () => {
  const s = new S.Szene3D(142, 59);
  laufe(s, 2, klang({ hoehe: 0.1, schlag: 0 }));
  assert.equal(s.blasenAnzahl, 0);
  laufe(s, 0.2, klang({ hoehe: 0.6 }));
  assert.ok(s.blasenAnzahl >= 2 && s.blasenAnzahl <= 6, "Blasen: " + s.blasenAnzahl);
  const r = s.bild();
  const p = [s.fische[0].lage.x, s.fische[0].lage.y, s.fische[0].lage.z], sx = new Float32Array(1), sy = new Float32Array(1), tz = new Float32Array(1);
  s.kamera.projiziere(p, 1, sx, sy, tz);
  const o = R3.GLYPHEN.indexOf("o"), gO = R3.GLYPHEN.indexOf("O");
  let n = 0;
  for (let y = 0; y <= Math.round(sy[0]) + 1 && y < r.zeilen; y++) for (let x = 0; x < r.spalten; x++) {
    const i = y * r.spalten + x;
    if ((r.zeichen[i] === o || r.zeichen[i] === gO) && r.art[i] === R3.ART_LEER) n++;
  }
  assert.ok(n > 0, "kein o über dem Fisch");
  laufe(s, 3.5, klang({ hoehe: 0.6 }));
  assert.equal(s.blasenAnzahl, 0);
});

test("Blasen-Ring läuft nicht über", () => {
  const s = new S.Szene3D(142, 59);
  let max = 0;
  for (let i = 0; i < 30 * 60; i++) {
    s.schritt(1 / 60, klang({ hoehe: Math.floor(i / 15) % 2 ? 0.8 : 0.1 }));
    s.bild();
    max = Math.max(max, s.blasenAnzahl);
    assert.ok(Number.isFinite(s.blasenAnzahl));
  }
  assert.ok(max <= 48);
  for (const a of [s.bx, s.by, s.bz]) for (let i = 0; i < a.length; i++) assert.ok(Number.isFinite(a[i]));
});

test("Fischgrößen 1.5 und 0.9; licht und glut kommen aus Verhalten", () => {
  const s = new S.Szene3D(142, 59);
  assert.equal(s.fische[0].groesse, 1.5);
  assert.equal(s.fische[1].groesse, 0.9);
  laufe(s, 1, klang({ pegel: 1 }));
  assert.ok(Math.abs(s.licht - 1) < 0.05 && Math.abs(s.glut - 1) < 0.05, s.licht + " " + s.glut);
});

test("Sand füllt das untere Viertel, mit Perspektive nach hinten; Wasserstriche dahinter", () => {
  // Ruling Nachbesserung: Kamera geneigt, es gibt keine Horizontlinie mehr bei kamera.mitteY
  const s = new S.Szene3D(142, 59);
  s.fische[0].lage.x = -3.5;   // Kamera abseits der Anemone, die sonst die Mitte des Sandes verdeckt
  laufe(s, 3, klang({ pegel: 0.3, bass: 0.1 }));
  const r = s.bild();
  const sand = (i) => r.farbe[i] >= R3.FARBEN.sand[0] && r.farbe[i] < R3.FARBEN.sand[0] + R3.FARBEN.sand[1] && r.art[i] === R3.ART_LEER;
  const wasser = (i) => r.farbe[i] >= R3.FARBEN.wasser[0] && r.farbe[i] < R3.FARBEN.wasser[0] + R3.FARBEN.wasser[1];
  const jeZeile = new Array(59).fill(0);
  let wasserN = 0;
  for (let i = 0; i < r.zeichen.length; i++) {
    if (sand(i)) jeZeile[Math.floor(i / r.spalten)]++;
    if (wasser(i) && r.art[i] === R3.ART_HINTEN) wasserN++;
  }
  for (let y = 0; y < 0.4 * 59; y++) assert.equal(jeZeile[y], 0, "Sand zu weit oben in Zeile " + y);
  let voll = 0, unten = 0;
  for (let y = Math.ceil(0.75 * 59); y < 58; y++) { unten++; if (jeZeile[y] >= 10) voll++; }
  assert.ok(voll >= 0.8 * unten, "unteres Viertel nicht mit Sand gefüllt: " + jeZeile.slice(44).join(","));
  assert.ok(wasserN > 10, "zu wenig Wasserstriche: " + wasserN);
});

test("dichte-Setter legt Fische neu an und behält Lage, Schwimmen, Glanz", () => {
  const s = new S.Szene3D(142, 59);
  laufe(s, 2, klang());
  const alt = s.fische[0], x = alt.lage.x, ph = alt.schwimm.phase;
  alt.glanz = 0.77;
  const n = alt.punktzahl;
  s.dichte = 0.5;
  assert.equal(s.dichte, 0.5);
  assert.notEqual(s.fische[0], alt);
  assert.ok(s.fische[0].punktzahl < n * 0.7);
  assert.equal(s.fische[0].lage.x, x);
  assert.equal(s.fische[0].schwimm.phase, ph);
  assert.equal(s.fische[0].glanz, 0.77);
  assert.equal(s.fische[0].groesse, 1.5);
  s.dichte = 5; assert.equal(s.dichte, 1);
  s.dichte = 0.5;
  assert.doesNotThrow(() => laufe(s, 0.5, klang()));
});

test("Leistung: schritt+bild unter 6 ms bei 142×59", () => {
  const s = new S.Szene3D(142, 59), k = klang({ pegel: 0.6, bpm: 120 });
  for (let i = 0; i < 30; i++) { s.schritt(1 / 60, k); s.bild(); }
  const t0 = performance.now();
  for (let i = 0; i < 120; i++) { s.schritt(1 / 60, k); s.bild(); }
  const ms = (performance.now() - t0) / 120;
  console.log("ms je Bild (dichte 1): " + ms.toFixed(3));
  assert.ok(ms < 6, ms + " ms");
});

test("dichte 0.5 ist mindestens 35 % schneller", () => {
  const messe = (d) => {
    const s = new S.Szene3D(142, 59), k = klang();
    s.dichte = d;
    for (let i = 0; i < 30; i++) { s.schritt(1 / 60, k); s.bild(); }
    let best = Infinity;
    for (let m = 0; m < 5; m++) {
      const t0 = performance.now();
      for (let i = 0; i < 60; i++) { s.schritt(1 / 60, k); s.bild(); }
      best = Math.min(best, (performance.now() - t0) / 60);
    }
    return best;
  };
  const voll = messe(1), halb = messe(0.5);
  console.log("ms je Bild: dichte 1 " + voll.toFixed(3) + ", dichte 0.5 " + halb.toFixed(3));
  assert.ok(halb <= voll * 0.65, "dichte 0.5: " + halb + " ms, dichte 1: " + voll + " ms");
});

test("Demo-Klang über Dynamik: Szene läuft 6 s ohne NaN", () => {
  const dyn = new Dynamik(), spek = new Uint8Array(512), s = new S.Szene3D(142, 59);
  for (let i = 0; i < 360; i++) {
    demoSpektrum(i / 60, spek, 44100, 1024);
    const b = baender(spek, 44100, 1024);
    s.schritt(1 / 60, dyn.schritt(1 / 60, b)); s.bild();
  }
  assert.ok(orange(s.bild()) > 0);
});

// --- Nachbesserung: breite Welt, Kamera folgt, Felsen und Korallen, Deckung, Demo ---
const art = (r, a) => zaehle(r, (i) => r.art[i] === a);
const band = (r, name) => zaehle(r, (i) => r.zeichen[i] && r.farbe[i] >= R3.FARBEN[name][0] && r.farbe[i] < R3.FARBEN[name][0] + R3.FARBEN[name][1]);
function blickAuf(s, x, y = 1.5, z = 0.3) { for (let i = 0; i < 400; i++) s.kamera.folge([x, y, z], 1 / 60); }

test("Kamera folgt: die Anemone verlässt das Bild, wenn der Fisch bei x = 5 ist", () => {
  const s = new S.Szene3D(142, 59);
  blickAuf(s, 0);
  assert.ok(art(s.bild(), R3.ART_ANEMONE) > 100, "Anemone bei x = 0 nicht sichtbar");
  for (const x of [5, -5]) {
    blickAuf(s, x);
    assert.equal(art(s.bild(), R3.ART_ANEMONE), 0, "Anemone bei Fisch x = " + x + " noch im Bild");
  }
  blickAuf(s, 1.0);
  const r = s.bild();
  let summe = 0, n = 0;
  for (let i = 0; i < r.art.length; i++) if (r.art[i] === R3.ART_ANEMONE) { summe += i % 142; n++; }
  assert.ok(n > 0 && summe / n < 60, "Anemone wandert nicht zur Seite: Spalte " + summe / n);
});

test("Anemone ist ×0.65 (16 Arme) und sitzt im unteren Bilddrittel", () => {
  const s = new S.Szene3D(142, 59);
  assert.equal(s.anemone.arme, 16);
  assert.equal(s.anemone.skala, 0.65);
  blickAuf(s, 0, 1.5);
  const r = s.bild();
  let oben = 59;
  for (let i = 0; i < r.art.length; i++) if (r.art[i] === R3.ART_ANEMONE) oben = Math.min(oben, Math.floor(i / 142));
  assert.ok(oben >= 59 * 0.5, "Anemone reicht bis Zeile " + oben);
});

test("Felsen und Korallen stehen fest in der Welt und ziehen vorbei", () => {
  const s = new S.Szene3D(142, 59);
  assert.ok(s.felsen.length >= 3 && s.felsen.length <= 4, "Felsen " + s.felsen.length);
  assert.ok(s.korallen.length >= 4 && s.korallen.length <= 6, "Korallen " + s.korallen.length);
  assert.ok(s.felsen.some((f) => Math.abs(f.x) >= 3) && s.korallen.some((k) => Math.abs(k.x) >= 3));
  const spalte = (x) => {
    blickAuf(s, x);
    const r = s.bild();
    let summe = 0, n = 0;
    for (let i = 0; i < r.art.length; i++) if (r.art[i] === R3.ART_HINTEN && r.farbe[i] >= R3.FARBEN.koralle[0] && r.farbe[i] < R3.FARBEN.koralle[0] + R3.FARBEN.koralle[1]) { summe += i % 142; n++; }
    return { n, mitte: summe / n };
  };
  let gesehen = 0;
  for (const x of [-5, -3, 0, 3, 5]) if (spalte(x).n > 20) gesehen++;
  assert.ok(gesehen >= 4, "Korallen nur an " + gesehen + " von 5 Blickpunkten");
  const a = spalte(3.2), b = spalte(3.6);
  assert.ok(a.n > 0 && b.n > 0 && b.mitte < a.mitte - 5, "Korallen ziehen nicht vorbei: " + a.mitte + " → " + b.mitte);
  blickAuf(s, 3);
  const r = s.bild();
  const fels = zaehle(r, (i) => r.art[i] === R3.ART_HINTEN && r.farbe[i] >= R3.FARBEN.sand[0] && r.farbe[i] < R3.FARBEN.sand[0] + R3.FARBEN.sand[1]);
  assert.ok(fels > 100, "kaum Felsen bei x = 3: " + fels);
});

// Demo über dieselbe Kette wie die Seite: demoSpektrum → baender → Dynamik → Szene
function demoLauf(sek, jeBild) {
  const dyn = new Dynamik(), spek = new Uint8Array(1024), s = new S.Szene3D(142, 59);
  for (let i = 0; i < Math.round(sek * 60); i++) {
    demoSpektrum(i / 60, spek, 48000, 2048);
    const k = dyn.schritt(1 / 60, baender(spek, 48000, 2048));
    s.schritt(1 / 60, k);
    jeBild(s, k, i);
  }
  return s;
}

test("Demo 60 s: zwischen 2 und 4 Knalle, Zustand tanzen mindestens 30 % der Zeit", () => {
  let knalle = 0, tanzen = 0, n = 0;
  const zeit = {};
  demoLauf(60, (s, k) => {
    if (k.knall) knalle++;
    n++;
    if (s.verhalten.zustand === "tanzen") tanzen++;
    zeit[s.verhalten.zustand] = (zeit[s.verhalten.zustand] || 0) + 1 / 60;
  });
  console.log("Demo 60 s: " + knalle + " Knalle, Zeiten " + JSON.stringify(zeit, (k, v) => (typeof v === "number" ? Math.round(v * 10) / 10 : v)));
  assert.ok(knalle >= 2 && knalle <= 4, "Knalle " + knalle);
  assert.ok(tanzen / n >= 0.3, "tanzen nur " + Math.round(100 * tanzen / n) + " %");
});

test("Deckung: über 60 s Demo höchstens 15 % der Fischzellen von der Anemone belegt", () => {
  const rf = new R3.Raster(142, 59), ra = new R3.Raster(142, 59);
  let summe = 0, proben = 0, alle = 0, alleProben = 0, weit = 0;
  demoLauf(60, (s, k, i) => {
    weit = Math.max(weit, Math.abs(s.fische[0].lage.x));
    if (i % 6) return;
    rf.leeren(); ra.leeren();
    for (const f of s.fische) f.zeichne(rf, s.kamera, s.zeit);
    s.anemone.zeichne(ra, s.kamera, 0.5);
    let fisch = 0, beide = 0;
    for (let c = 0; c < rf.art.length; c++) {
      if (rf.art[c] === R3.ART_FISCH || rf.art[c] === R3.ART_FLOSSE) { fisch++; if (ra.art[c] === R3.ART_ANEMONE) beide++; }
    }
    if (!fisch) return;
    alle += beide / fisch; alleProben++;
    if (s.verhalten.zustand === "flucht" || s.verhalten.zustand === "ruhen") return;   // dort ist Verstecken gewollt
    summe += beide / fisch; proben++;
  });
  const anteil = summe / proben;
  console.log("Deckung Fisch/Anemone: " + (100 * anteil).toFixed(1) + " % (mit flucht/ruhen " + (100 * alle / alleProben).toFixed(1) + " %), Fisch bis |x| " + weit.toFixed(1));
  assert.ok(anteil <= 0.15, "Deckung " + (100 * anteil).toFixed(1) + " %");
  assert.ok(weit > 3, "großer Fisch bleibt in der Mitte: |x| ≤ " + weit);
});

test("Seufzer: eine große Blase (O) steigt über dem Fisch auf", () => {
  const s = new S.Szene3D(142, 59);
  laufe(s, 2, klang({ hoehe: 0.1, schlag: 0 }));
  laufe(s, 0.2, klang({ hoehe: 0.6 }));
  laufe(s, 0.2, klang({ hoehe: 0.6 }));
  const r = s.bild();
  const O = R3.GLYPHEN.indexOf("O");
  assert.ok(O >= 0, "Glyphe O fehlt");
  const sx = new Float32Array(1), sy = new Float32Array(1), tz = new Float32Array(1);
  let n = 0;
  for (let f = 0; f < 2; f++) {
    const l = s.fische[f].lage;
    s.kamera.projiziere([l.x, l.y, l.z], 1, sx, sy, tz);
    for (let y = 0; y <= Math.round(sy[0]) + 1 && y < r.zeilen; y++) for (let x = 0; x < r.spalten; x++) {
      const i = y * r.spalten + x;
      if (r.zeichen[i] === O && r.art[i] === R3.ART_LEER) n++;
    }
  }
  assert.ok(n > 0, "kein O über den Fischen");
  laufe(s, 3.3, klang({ hoehe: 0.6 }));
  assert.equal(s.blasenAnzahl, 0);
});

const hoechste = (a) => { const sp = a.spitzen(); let h = 0; for (let i = 1; i < sp.length; i += 3) h = Math.max(h, sp[i]); return h; };

test("5 Schmuck-Anemonen, vier Paletten, abseits der Mitte, niedrig", () => {
  const s = new S.Szene3D(142, 59);
  assert.equal(s.schmuck.length, 5);
  assert.equal(new Set(s.schmuck.map((a) => a.palette)).size, 4);
  for (const a of s.schmuck) assert.ok(Math.abs(a.ox) >= 3.5 || a.oz >= 1.8, "Lage " + a.ox + "," + a.oz);
  const { Dynamik: D, demoSpektrum: ds, baender: bd } = require("./klang.js");
  const dyn = new D(), spek = new Uint8Array(1024);
  let max = 0;
  for (let i = 0; i < 120; i++) {
    ds(i / 60, spek, 48000, 2048);
    s.schritt(1 / 60, dyn.schritt(1 / 60, bd(spek, 48000, 2048)));
    for (const a of s.schmuck) max = Math.max(max, hoechste(a));
  }
  assert.ok(max < 0.55, "höchste Spitze " + max);
});

test("Schmuck sichtbar als ART_SCHMUCK", () => {
  const s = new S.Szene3D(142, 59);
  laufe(s, 2, klang());
  blickAuf(s, 0);
  assert.ok(art(s.bild(), R3.ART_SCHMUCK) >= 20, "ART_SCHMUCK-Zellen: " + art(s.bild(), R3.ART_SCHMUCK));
});

test("Knall: alle ziehen sich zusammen", () => {
  const s = new S.Szene3D(142, 59), ruhig = klang({ pegel: 0.1, bass: 0, mitte: 0.1, hoehe: 0.1, bpm: 0 });   // ohne Wiegen: Spitzen stehen aufrecht
  laufe(s, 3, ruhig);
  const alle = [s.anemone, ...s.schmuck];
  const vor = alle.map(hoechste), tief = vor.slice();
  s.schritt(1 / 60, klang({ knall: true }));
  for (let i = 0; i < 30; i++) {
    s.schritt(1 / 60, ruhig);
    alle.forEach((a, j) => { tief[j] = Math.min(tief[j], hoechste(a)); });
  }
  alle.forEach((a, j) => assert.ok(tief[j] <= vor[j] * 0.85, "Anemone " + j + ": " + vor[j].toFixed(3) + " → " + tief[j].toFixed(3)));
});

test("Fisch in einer Schmuck-Anemone: kein Armpunkt in der Fischkugel", () => {
  const s = new S.Szene3D(142, 59);
  const ziel = s.schmuck[1], c = s.antrieb.fisch[0];
  let drin = 0;
  for (let i = 0; i < 60; i++) {
    const l = s.fische[0].lage;
    l.x = ziel.ox; l.y = 0.4; l.z = ziel.oz;
    s.schritt(1 / 60, klang());
    const p = ziel.punkte(), n = p.length / 3, glieder = n / ziel.arme;
    for (let q = 0; q < n; q++) {
      if (q % glieder === 0) continue;                  // feste Wurzel
      const dx = p[q * 3] - c.x, dy = p[q * 3 + 1] - c.y, dz = p[q * 3 + 2] - c.z;
      if (dx * dx + dy * dy + dz * dz < c.r * c.r * 0.999) drin++;
    }
  }
  assert.equal(drin, 0);
});

// Wiege-Phase mit echtem Verhalten: Schläge wie Dynamik (schlag springt auf 1, klingt mit exp(−4·dt) ab).
// Abweichung = wiegPhase − π·Schläge(t), über die Zeit nach dem Einrasten: kein Ruck je Schlag.
const wiegAbweichung = (bpm, dt = 1 / 60, sek = 14, ab = 6) => {
  const s = new S.Szene3D(142, 59), k = klang({ bpm }), jeSchlag = 60 / bpm;
  let letzter = -1;
  const d = [];
  for (let i = 0; i < Math.round(sek / dt); i++) {
    const t = i * dt, nr = Math.floor(t / jeSchlag + 1e-9);
    if (nr !== letzter) { letzter = nr; k.schlag = 1; } else k.schlag *= Math.exp(-dt * 4);
    s.schritt(dt, k);
    if (t >= ab) d.push(s.anemone.wiegPhase - Math.PI * (t + dt) / jeSchlag);
  }
  let c = 0, sn = 0;
  for (const w of d) { c += Math.cos(w); sn += Math.sin(w); }
  const m = Math.atan2(sn, c);
  let lo = Infinity, hi = -Infinity;
  for (const w of d) { let x = (w - m) % (2 * Math.PI); x = x > Math.PI ? x - 2 * Math.PI : x < -Math.PI ? x + 2 * Math.PI : x; lo = Math.min(lo, x); hi = Math.max(hi, x); }
  return { spanne: hi - lo, taktAn: s.verhalten.taktAn };
};

test("Wiege-Phase folgt dem echten Takt ohne Ruck je Schlag (120 BPM)", () => {
  const { spanne, taktAn } = wiegAbweichung(120);
  console.log("Wiege-Phase 120 BPM, Spitze-zu-Spitze: " + spanne.toFixed(3) + " rad");
  assert.ok(taktAn, "Raster nicht eingerastet");
  assert.ok(spanne < 0.05, "Wiege-Phase ruckt: " + spanne.toFixed(3) + " rad");
});

// Vorlauf mit echter Kette: mittlere Spitzen-x der Hauptanemone gegen die 2-Schlag-Welle cos(π·Schläge),
// Höhepunkt in beide Richtungen (welcher Schlag „gerade“ ist, legt das Einrasten fest).
const kettenVorlauf = (bpm, dt = 1 / 60) => {
  const s = new S.Szene3D(142, 59), k = klang({ bpm }), jeSchlag = 60 / bpm, start = 6, ende = start + 16 * jeSchlag;
  let letzter = -1;
  const X = [], B = [];
  for (let i = 0; i < Math.round(ende / dt); i++) {
    const t = i * dt, nr = Math.floor(t / jeSchlag + 1e-9);
    if (nr !== letzter) { letzter = nr; k.schlag = 1; } else k.schlag *= Math.exp(-dt * 4);
    k.bass = 0.5 + 0.2 * Math.sin(0.9 * t);
    s.schritt(dt, k);
    if (t + dt < start) continue;
    const sp = s.anemone.spitzen();
    let x = 0;
    for (let j = 0; j < sp.length; j += 3) x += sp[j];
    X.push(x / (sp.length / 3)); B.push((t + dt) / jeSchlag);
  }
  const m = X.reduce((a, b) => a + b, 0) / X.length;
  let c = 0, sn = 0;
  for (let i = 0; i < X.length; i++) { c += (X[i] - m) * Math.cos(Math.PI * B[i]); sn += (X[i] - m) * Math.sin(Math.PI * B[i]); }
  let psi = ((Math.atan2(-sn, c) % Math.PI) + Math.PI) % Math.PI;
  if (psi > Math.PI / 2) psi -= Math.PI;
  return psi / Math.PI * jeSchlag;
};

test("Vortänzerin mit echtem Verhalten: 60–120 ms vor dem Schlag bei 60, 120, 180 BPM", () => {
  for (const bpm of [60, 120, 180]) {
    const v = kettenVorlauf(bpm);
    console.log("Vorlauf echte Kette " + bpm + " BPM: " + (v * 1000).toFixed(0) + " ms");
    assert.ok(v >= 0.06 && v <= 0.12, bpm + " BPM: Vorlauf " + v + " s");
  }
});

// --- Fisch und Anemone intim: Umarmen, frontale Kamera, Qualle ---
function demoSzene(s, sek, bei) {
  const dyn = new Dynamik(), spek = new Uint8Array(512);
  for (let i = 0; i < Math.round(sek * 60); i++) {
    demoSpektrum(i / 60, spek, 44100, 1024);
    s.schritt(1 / 60, dyn.schritt(1 / 60, baender(spek, 44100, 1024)));
    s.bild();
    if (bei) bei(i);
  }
}

test("Qualle erscheint und ist sichtbar", () => {
  const s = new S.Szene3D(142, 59);
  assert.ok(s.qualle, "szene.qualle fehlt");
  s.qualle.warten = 0.1;
  let meist = 0;
  demoSzene(s, 8, () => { meist = Math.max(meist, art(s.raster, R3.ART_QUALLE)); });
  assert.ok(meist >= 20, "ART_QUALLE-Zellen: " + meist);
});

// Leise Musik, bis Fisch 0 eingeschmiegt liegt
function bisHeim(s, max = 90) {
  const k = klang({ pegel: 0.3, bass: 0.2, mitte: 0.4, hoehe: 0.1, bpm: 0 });
  for (let i = 0; i < max * 60; i++) {
    s.schritt(1 / 60, k); s.bild();
    if (s.verhalten.schmiegt[0] && s.verhalten.ergebnis.umarmen[0] >= 0.9) return k;
  }
  return null;
}

test("Umarmen erreicht die Hauptanemone", () => {
  const s = new S.Szene3D(142, 59);
  const k = bisHeim(s);
  assert.ok(k, "nie eingeschmiegt");
  assert.ok(s.antrieb.fisch[0].umarmen > 0.5, "Antrieb umarmen: " + s.antrieb.fisch[0].umarmen);
  assert.equal(s.antrieb.fisch[1].umarmen, s.verhalten.ergebnis.umarmen[1]);
  for (let i = 0; i < 120; i++) { s.schritt(1 / 60, k); s.bild(); }
  const f = s.fische[0].lage, sp = s.anemone.spitzen();
  let nah = 0;
  for (let a = 0; a < sp.length; a += 3) if (Math.hypot(sp[a] - f.x, sp[a + 1] - f.y, sp[a + 2] - f.z) < 0.9) nah++;
  assert.ok(nah >= 3, "Spitzen nahe Fisch 0: " + nah);
});

test("Schmuck-Anemonen bekommen kein Umarmen", () => {
  const s = new S.Szene3D(142, 59);
  const k = bisHeim(s);
  assert.ok(k);
  assert.equal(s.schmuckAntrieb.fisch[0].umarmen, 0);
  assert.equal(s.schmuckAntrieb.fisch[1].umarmen, 0);
});

test("Großer Fisch bleibt im Bild (60 s Demo)", () => {
  const s = new S.Szene3D(142, 59), p = new Float32Array(3), sx = new Float32Array(1), sy = new Float32Array(1), tz = new Float32Array(1);
  let aus = 0;
  demoSzene(s, 60, (i) => {
    const l = s.fische[0].lage;
    p[0] = l.x; p[1] = l.y; p[2] = l.z;
    s.kamera.projiziere(p, 1, sx, sy, tz);
    if (!(sx[0] >= 0 && sx[0] < s.spalten && sy[0] >= 0 && sy[0] < s.zeilen)) { aus++; }
  });
  assert.equal(aus, 0, "Bilder mit Fischmitte außerhalb: " + aus);
});

test("Infozeile zeigt heim beim Einschmiegen", () => {
  const s = new S.Szene3D(142, 59);
  const k = bisHeim(s);
  assert.ok(k);
  s.schritt(1 / 60, k);
  assert.ok(s.verhalten.schmiegt[0], "schmiegt");
  assert.ok(/ heim /.test(s.info), s.info);
  assert.ok(!/erkunden/.test(s.info), s.info);
});

test("Leistung mit aktiver Qualle: schritt+bild unter 6 ms bei 142×59", () => {
  const s = new S.Szene3D(142, 59), k = klang({ pegel: 0.6, bpm: 120 });
  s.qualle.warten = 0.01;
  // 120 BPM: Schlag alle 30 Bilder, damit Verhalten Musik erkennt
  const bild = (i) => { k.schlag = i % 30 === 0 ? 1 : 0; s.schritt(1 / 60, k); s.bild(); };
  for (let i = 0; i < 480; i++) bild(i);
  assert.notEqual(s.qualle.phase, "weg");
  let t = 0, n = 0;
  for (let i = 0; i < 120; i++) {
    const t0 = performance.now(); bild(i); t += performance.now() - t0; n++;
  }
  assert.notEqual(s.qualle.phase, "weg");
  const ms = t / n;
  console.log("ms je Bild mit Qualle: " + ms.toFixed(3));
  assert.ok(ms < 6, ms + " ms");
});

// --- Nachbesserung Gesamtprüfung: Qualle im Blick der Kamera, nicht in Flucht/Stille ---
test("Qualle bleibt im Bild: im Demo zeigen ≥ 80 % der Tanz-Bilder ART_QUALLE", () => {
  // Das Demo knallt alle 20 s und beendet damit jeden Tanz: Besuche erzwingen, sobald sie weg ist.
  const s = new S.Szene3D(142, 59);
  let tanz = 0, sichtbar = 0;
  demoSzene(s, 60, () => {
    if (s.qualle.phase === "weg" && s.qualle.warten > 0.1) s.qualle.warten = 0.1;
    if (s.qualle.phase === "tanzen") { tanz++; if (art(s.raster, R3.ART_QUALLE) > 0) sichtbar++; }
  });
  console.log("Qualle sichtbar in " + sichtbar + " von " + tanz + " Tanz-Bildern (" + (100 * sichtbar / tanz).toFixed(1) + " %)");
  assert.ok(tanz >= 15 * 60, "zu kurz getanzt: " + tanz);
  assert.ok(sichtbar >= 0.8 * tanz, `sichtbar ${sichtbar} von ${tanz}`);
});

test("Qualle kommt nicht in Flucht und Ruhen nach einem Knall", () => {
  const s = new S.Szene3D(142, 59), k = klang({ pegel: 0.6, bpm: 120 });
  const bild = (i) => { k.schlag = i % 30 === 0 ? 1 : 0; s.schritt(1 / 60, k); s.bild(); };
  let i = 0;
  for (; i < 480; i++) bild(i);
  assert.ok(s.verhalten.musik, "Musik nicht erkannt");
  assert.equal(s.qualle.phase, "weg");
  k.knall = true; bild(i++); k.knall = false;
  s.qualle.warten = 0.05;
  let still = 0, kam = -1;
  for (let j = 0; j < 20 * 60; j++, i++) {
    bild(i);
    const z = s.verhalten.zustand;
    if (z === "flucht" || z === "ruhen") { still++; assert.equal(s.qualle.phase, "weg", "Qualle kommt in " + z); }
    else if (kam < 0 && s.qualle.phase !== "weg") kam = j;
  }
  assert.ok(still > 3 * 60, "flucht/ruhen zu kurz: " + still);
  assert.ok(kam >= 0, "Qualle kommt danach nicht");
});

// --- Panorama: stehende Kamera, Welt so breit wie das Raster ---
test("Panorama 777×103: Kamera steht, Raster hat die volle Größe, jedes Drittel ist bewohnt", () => {
  const s = new S.Szene3D(777, 103, 7, { panorama: true });
  assert.equal(s.welt.panorama, true);
  assert.ok(Math.abs(s.welt.X_MAX - 777 / 41.75 / 2) < 1e-9);
  const k = klang();
  for (let i = 0; i < 30 * 60; i++) {
    k.schlag = i % 30 === 0 ? 1 : k.schlag * Math.exp(-4 / 60);
    s.schritt(1 / 60, k);
    assert.equal(s.kamera.kx, 0);
  }
  const r = s.bild();
  assert.equal(r.spalten, 777); assert.equal(r.zeilen, 103);
  for (let d = 0; d < 3; d++) {
    const von = d * 259, bis = von + 259;
    const n = zaehle(r, (i) => { const x = i % 777; return x >= von && x < bis && r.art[i] !== R3.ART_LEER && r.art[i] !== R3.ART_HINTEN; });
    assert.ok(n > 0, "Drittel " + d + " ist leer");
  }
  for (const f of s.fische) assert.ok(Math.abs(f.lage.x) <= s.welt.X_MAX);
});

test("Panorama: Eingabe für die Gruppen steht bereit (ein ganzer Monitor als Vorgabe)", () => {
  const s = new S.Szene3D(777, 103, 7, { panorama: true });
  s.schritt(1 / 60, klang());
  assert.ok(Array.isArray(s.gruppen));
  assert.equal(s.ein.regie, s.regie.z);   // seit Task 9 führt die Szene im Panorama eine Regie
  assert.deepEqual(s.ein.monitore, [{ x0: -s.welt.X_MAX, x1: s.welt.X_MAX }]);
  const eigene = [{ x0: -9, x1: 0 }, { x0: 0, x1: 9 }];
  assert.equal(new S.Szene3D(777, 103, 7, { panorama: true, monitore: eigene }).ein.monitore, eigene);
});

test("Einzelbild bleibt Einzelbild: Welt ±6, keine Gruppen, Kamera folgt", () => {
  const s = new S.Szene3D(142, 59);
  assert.equal(s.welt.panorama, false); assert.equal(s.welt.X_MAX, 6);
  assert.equal(s.gruppen.length, 0);
  s.fische[0].lage.x = 4;
  laufe(s, 3, klang());
  assert.ok(s.kamera.kx > 1, "Kamera folgt nicht: " + s.kamera.kx);
});

test("Panorama: die Infozeile steht nicht im gemeinsamen Bild (der Leiter malt sie in sein Fenster)", () => {
  const s = new S.Szene3D(300, 60, 7, { panorama: true });
  laufe(s, 1, klang());
  assert.match(s.info, /^Demo {2}\S+ {2}\* 120/);
  assert.ok(!zeile(s.bild(), 59).includes("Demo"), "Infozeile im Panorama-Bild: " + zeile(s.bild(), 59).slice(0, 40));
});

// --- Panorama: die Regie in der Szene ---
function festivalSzene(s, bis, jeBild) {
  const d = new Dynamik(), roh = new Uint8Array(1024), K2 = require("./klang.js");
  for (let i = 0; i < Math.round(bis * 60); i++) {
    const t = i / 60;
    s.schritt(1 / 60, d.schritt(1 / 60, baender(K2.demoFestival(t, roh, 48000, 2048), 48000, 2048)));
    if (jeBild) jeBild(t);
  }
}

test("Panorama: die Szene führt eine Regie und reicht sie an alle weiter; bei der Rückkehr blitzt das Licht", () => {
  const s = new S.Szene3D(400, 80, 7, { panorama: true });
  assert.ok(s.regie, "szene.regie fehlt");
  let licht399 = 0, licht4005 = 0, aufbau = false;
  festivalSzene(s, 40.2, (t) => {
    assert.equal(s.ein.regie, s.regie.z);
    if (s.regie.z.abschnitt === "aufbau") aufbau = true;
    if (Math.abs(t - 39.9) < 1 / 120) licht399 = s.licht;
    if (Math.abs(t - 40.05) < 1 / 120) licht4005 = s.licht;
    assert.ok(s.licht <= 1 + 1e-9);
  });
  assert.ok(aufbau, "nie Aufbau");
  assert.ok(licht4005 >= licht399 + 0.3, `Licht ${licht399.toFixed(2)} → ${licht4005.toFixed(2)}`);
});

test("Einzelbild: keine Regie", () => {
  const s = new S.Szene3D(142, 59);
  laufe(s, 1, klang());
  assert.equal(s.regie, null); assert.equal(s.ein.regie, null);
});

test("Panorama: die Fischschwärme aus der Besetzung schwimmen als Gruppen mit und sind zu sehen", () => {
  const s = new S.Szene3D(777, 103, 7, { panorama: true });
  const { Schwarm } = require("./schwarm.js");
  const schwaerme = s.gruppen.filter((g) => g instanceof Schwarm);
  assert.equal(schwaerme.length, s.besetzung.schwaerme.length);
  assert.ok(schwaerme.length >= 2);
  laufe(s, 3, klang());
  const r = s.bild();
  const farbe = (name) => zaehle(r, (i) => r.art[i] === R3.ART_FISCH && r.farbe[i] >= R3.FARBEN[name][0] && r.farbe[i] < R3.FARBEN[name][0] + R3.FARBEN[name][1]);
  for (const sw of s.besetzung.schwaerme) assert.ok(farbe(sw.palette) > 20, "Schwarm " + sw.palette + " nicht zu sehen");
  const vorher = schwaerme[0].fische[0], x = vorher.lage.x;
  s.dichte = 0.5;
  const nachher = schwaerme[0].fische[0];
  assert.notEqual(nachher, vorher, "dichte legt die Schwarmfische nicht neu an");
  assert.equal(nachher.lage.x, x);
});

test("Einzelbild: keine Schwärme", () => {
  assert.equal(new S.Szene3D(142, 59).gruppen.length, 0);
});

test("Panorama: ein Quallenzug aus der Besetzung; nach 30 s Demo ist eine Qualle zu sehen", () => {
  const s = new S.Szene3D(777, 103, 7, { panorama: true });
  const { Quallenzug } = require("./quallenzug.js");
  const zug = s.gruppen.find((g) => g instanceof Quallenzug);
  assert.ok(zug, "kein Quallenzug");
  assert.equal(zug.quallen.length, s.besetzung.quallen);
  festivalSzene(s, 22);
  assert.ok(art(s.bild(), R3.ART_QUALLE) > 20, "keine Qualle zu sehen");
});

test("Panorama: die Krebse aus der Besetzung laufen am Boden und sind zu sehen", () => {
  const s = new S.Szene3D(777, 103, 7, { panorama: true });
  const { Krebse } = require("./krebse.js");
  const kr = s.gruppen.find((g) => g instanceof Krebse);
  assert.ok(kr, "keine Krebse");
  assert.equal(kr.tiere.length, s.besetzung.krebse.length);
  laufe(s, 2, klang());
  const [b0, bn] = R3.FARBEN.koralle, r = s.bild();
  assert.ok(zaehle(r, (i) => r.art[i] === R3.ART_TIER && r.farbe[i] >= b0 && r.farbe[i] < b0 + bn) > 30, "keine Krebse zu sehen");
});

test("Panorama: Schildkröten aus der Besetzung ziehen mit", () => {
  const s = new S.Szene3D(777, 103, 7, { panorama: true });
  const { Schildkroeten } = require("./schildkroeten.js");
  const sk = s.gruppen.find((g) => g instanceof Schildkroeten);
  assert.ok(sk, "keine Schildkröten");
  assert.equal(sk.tiere.length, s.besetzung.schildkroeten);
});

test("Panorama mit Musik: Clownfisch und Schwarmfische im selben Takt (mittleres |Δphase| < 0.15)", () => {
  const s = new S.Szene3D(777, 103, 7, { panorama: true });
  const { Schwarm } = require("./schwarm.js");
  const schwarmFische = s.gruppen.filter((g) => g instanceof Schwarm).flatMap((g) => g.fische);
  const wd = (a) => Math.abs(Math.atan2(Math.sin(a), Math.cos(a)));
  let summe = 0, n = 0;
  festivalSzene(s, 23, (t) => {
    if (t < 20) return;
    for (const f of schwarmFische) { summe += wd(f.schwimm.phase - s.fische[0].schwimm.phase); n++; }
  });
  assert.equal(s.ein.taktAn, true, "kein Takt im Demo-Groove");
  assert.ok(summe / n < 0.15, "Phasenabstand " + (summe / n).toFixed(2));
});

// ---------- Nachwuchs (brut.js) ----------

const leise = () => klang({ pegel: 0.3, mitte: 0.3, bpm: 0 });

test("Nachwuchs: mit laichenSchnell läuft Laichen → Gelege → Junge → leer durch; Blasen beim Schlüpfen", () => {
  const s = new S.Szene3D(142, 59, 7, { laichenSchnell: 20 }), k = leise();
  const folge = ["leer"];
  let laichte = false, blasen = 0, maxJunge = 0;
  for (let i = 0; i < 150 * 60 && !(folge.length >= 4); i++) {
    s.schritt(1 / 60, k);
    if (i % 10 === 0) s.bild();
    if (s.verhalten.zustand === "laichen") laichte = true;
    if (folge[folge.length - 1] !== s.brut.zustand) folge.push(s.brut.zustand);
    for (let j = 0; j < 6; j++) if (s.brut.geschluepft[j]) blasen++;
    maxJunge = Math.max(maxJunge, s.brut.junge);
  }
  assert.ok(laichte, "das Paar hat gelaicht");
  assert.deepEqual(folge, ["leer", "gelege", "jung", "leer"]);
  assert.equal(blasen, 6);
  assert.equal(maxJunge, 6);
});

test("Nachwuchs: Schlüpfen legt Blasen in den Ringpuffer", () => {
  const s = new S.Szene3D(142, 59, 7, { laichenSchnell: 20 }), k = leise();
  let neu = 0;
  for (let i = 0; i < 150 * 60 && s.brut.zustand !== "jung"; i++) {
    const vor = s.bNaechste;
    s.schritt(1 / 60, k);
    let g = 0;
    for (let j = 0; j < 6; j++) g += s.brut.geschluepft[j];
    if (g > 0) { assert.ok(s.bNaechste !== vor, "keine Blase"); neu += g; }
  }
  assert.equal(neu, 6);
});

test("Nachwuchs: Knall im Legen vertreibt das Paar nicht, das Gelege wird voll", () => {
  const s = new S.Szene3D(142, 59, 7, { laichenSchnell: 20 }), k = leise();
  let geknallt = false;
  for (let i = 0; i < 60 * 60 && s.brut.zustand === "leer"; i++) {
    k.knall = false;
    if (!geknallt && s.verhalten.ergebnis.gelegt > 0.3 && s.verhalten.zustand === "laichen") { k.knall = true; geknallt = true; }
    s.schritt(1 / 60, k);
  }
  assert.ok(geknallt);
  assert.equal(s.brut.zustand, "gelege");
  assert.equal(s.brut.eierSichtbar, 40);
});

test("Nachwuchs: auch wenn es alle paar Sekunden knallt (Mikrofon im Zimmer), kommt ein volles Gelege", () => {
  for (const pano of [false, true]) {
    const s = new S.Szene3D(pano ? 456 : 142, pano ? 77 : 59, 7, pano ? { panorama: true } : {}), k = leise();
    let naechst = 5, knalle = 0;
    for (let i = 0; i < 180 * 60 && s.brut.zustand === "leer"; i++) {
      const t = i / 60;
      k.knall = t >= naechst;
      if (k.knall) { naechst = t + 5 + (knalle % 3) * 2; knalle++; }
      s.schritt(1 / 60, k);
    }
    assert.ok(knalle > 5, "Knalle " + knalle);
    assert.equal(s.brut.zustand, "gelege", pano ? "Panorama" : "Einzelbild");
    assert.equal(s.brut.eierSichtbar, 40);
  }
});

test("Nachwuchs: das Gelege ist im Bild, solange die Eltern am Platz laichen", () => {
  const s = new S.Szene3D(142, 59, 7, { laichenSchnell: 20 }), k = leise();
  let gesehen = 0, bilder = 0;
  for (let i = 0; i < 60 * 60 && s.brut.zustand === "leer"; i++) {
    s.schritt(1 / 60, k);
    if (s.brut.eierSichtbar >= 10) {
      const r = s.bild(), n = s.brut.eierSichtbar;
      bilder++;
      let drin = 0;
      for (let j = 0; j < n; j++) if (s.brut.eiSx[j] >= 0 && s.brut.eiSx[j] < 142 && s.brut.eiSy[j] >= 0 && s.brut.eiSy[j] < 59) drin++;
      if (drin >= 0.8 * n) gesehen++;
      assert.ok(r);
    }
  }
  assert.ok(bilder > 30, "Bilder " + bilder);
  assert.ok(gesehen / bilder > 0.9, "Gelege im Bild: " + gesehen + "/" + bilder);
});

test("Nachwuchs: läuft auch im Panorama und nach einem Dichtewechsel", () => {
  const s = new S.Szene3D(400, 59, 7, { panorama: true, laichenSchnell: 20 }), k = leise();
  const folge = ["leer"];
  for (let i = 0; i < 200 * 60 && folge.length < 4; i++) {
    s.schritt(1 / 60, k);
    if (i % 30 === 0) s.bild();
    if (folge[folge.length - 1] !== s.brut.zustand) { folge.push(s.brut.zustand); if (s.brut.zustand === "jung") s.dichte = 0.5; }
  }
  assert.deepEqual(folge, ["leer", "gelege", "jung", "leer"]);
});

test("Nachwuchs: die Brut verbraucht weder Math.random noch die Quelle der Szene", () => {
  const lauf = (schnell) => {
    festerZufall(7);
    const s = new S.Szene3D(142, 59, 7, { laichenSchnell: schnell }), k = leise();
    // Eltern laichen nie (Uhr nie fällig bzw. sofort gesperrt): nur die Brut selbst unterscheidet die Läufe
    s.brut.uhr = 1e9;
    for (let i = 0; i < 600; i++) { s.schritt(1 / 60, k); s.bild(); }
    return [Math.random(), s.zufall(), s.fische[0].lage.x, s.fische[1].lage.x];
  };
  assert.deepEqual(lauf(1), lauf(20));
});

test("Leistung mit Gelege und 6 Jungfischen: schritt+bild unter 6 ms bei 142×59", () => {
  const s = new S.Szene3D(142, 59, 7, { laichenSchnell: 20 }), k = klang({ pegel: 0.6, bpm: 120 }), ruhig = leise();
  for (let i = 0; i < 150 * 60 && s.brut.zustand !== "jung"; i++) s.schritt(1 / 60, ruhig);
  assert.equal(s.brut.junge, 6);
  for (let i = 0; i < 30; i++) { s.schritt(1 / 60, k); s.bild(); }
  const t0 = performance.now();
  for (let i = 0; i < 120; i++) { s.schritt(1 / 60, k); s.bild(); }
  const ms = (performance.now() - t0) / 120;
  console.log("ms je Bild mit Jungfischen: " + ms.toFixed(3));
  assert.equal(s.brut.junge, 6, "Messung mit allen Jungen");
  assert.ok(ms < 6, ms + " ms");
});

test("Nachwuchs: auch bei durchgehender Tanzmusik wird gelaicht (dringend nach 45 s Warten)", () => {
  const s = new S.Szene3D(142, 59, 7, {}), k = klang({ pegel: 0.6, bpm: 120 });
  let letzter = -1, tanz = 0, laichAb = -1;
  for (let i = 0; i < 240 * 60 && s.brut.zustand === "leer"; i++) {
    const t = i / 60, nr = Math.floor(t / 0.5 + 1e-9);
    if (nr !== letzter) { letzter = nr; k.schlag = 1; } else k.schlag *= Math.exp(-4 / 60);
    s.schritt(1 / 60, k);
    if (s.verhalten.zustand === "tanzen") tanz++;
    if (laichAb < 0 && s.verhalten.zustand === "laichen") laichAb = t;
  }
  assert.ok(tanz > 60 * 60, "es wurde getanzt");
  assert.ok(laichAb > 20 + 45 - 1 && laichAb < 30 + 45 + 20, "Laichen ab " + laichAb);
  assert.equal(s.brut.zustand, "gelege");
  assert.equal(s.brut.eierSichtbar, 40);
});

test("Nachwuchs: das Gelege liegt im Panorama und im Einzelbild im Bild, frei von der Anemone", () => {
  for (const [spalten, opt] of [[400, { panorama: true, laichenSchnell: 20 }], [142, { laichenSchnell: 20 }]]) {
    const s = new S.Szene3D(spalten, 59, 7, opt), k = leise();
    for (let i = 0; i < 150 * 60 && s.brut.zustand !== "gelege"; i++) s.schritt(1 / 60, k);
    assert.equal(s.brut.zustand, "gelege");
    let bilder = 0, gut = 0;
    for (let i = 0; i < 4 * 60; i++) {
      s.schritt(1 / 60, k);
      if (s.brut.zustand !== "gelege") break;
      const r = s.bild(), n = s.brut.eierSichtbar;
      let drin = 0, eigene = 0;
      for (let j = 0; j < n; j++) {
        const x = s.brut.eiSx[j], y = s.brut.eiSy[j];
        if (x >= 0 && x < spalten && y >= 0 && y < 58) drin++;
      }
      for (let q = 0; q < r.zeichen.length; q++) if (r.art[q] === R3.ART_HINTEN && R3.GLYPHEN[r.zeichen[q]] === "o" && r.farbe[q] >= R3.FARBEN.anemone_orange[0] && r.farbe[q] < R3.FARBEN.anemone_orange[0] + R3.FARBEN.anemone_orange[1]) eigene++;
      bilder++;
      if (drin === n && eigene >= 6) gut++;
    }
    assert.ok(bilder > 30 && gut / bilder > 0.8, (opt.panorama ? "Panorama" : "Einzelbild") + ": Gelege sichtbar in " + gut + "/" + bilder);
  }
});

test("Fisch-Börse Stufe 2: Raubfisch und Angler jagen, der Bestand bleibt zwischen 2 und 8", () => {
  const s = new S.Szene3D(80, 34, 7, { boerse: true, boerseSchnell: true });
  s.dichte = 0.5;
  const k = { pegel: 0.3, bass: 0.3, mitte: 0.3, hoehe: 0.3, schlag: 0, knall: false, bpm: 0, stille: 0 };
  let min = 99, max = 0;
  for (let i = 0; i < 6000; i++) {
    s.schritt(0.1, k);
    if (i % 50 === 0) s.bild();
    const n = s.leben.erwachsene.length;
    if (n < min) min = n; if (n > max) max = n;
    assert.equal(s.koerper.size, n);
  }
  assert.ok(min >= 2 && max <= 8, min + "…" + max);
  const enden = s.leben.register.eintraege.map((w) => w.ende);
  assert.ok(enden.includes("raubfisch"), "Enden: " + [...new Set(enden)].join(","));
  assert.equal(new S.Szene3D(80, 34, 7).jagd, null);
});
