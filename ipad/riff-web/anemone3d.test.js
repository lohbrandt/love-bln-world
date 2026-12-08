// Tests für anemone3d.js (Federketten, Strömung, Fischkontakt, Zeichnen). Aufruf: node --test ipad/riff-web/
const test = require("node:test");
const assert = require("node:assert/strict");
const R3 = Object.assign({}, require("./raum.js"), require("./raster.js"));
const { Anemone3D, vorlauf: vorlaufFn } = require("./anemone3d.js");

const KEIN_FISCH = [];
const ant = (stroemung = 0, schlag = 0, zusammenziehen = 0, fisch = KEIN_FISCH) => ({ stroemung, schlag, zusammenziehen, fisch });
const lauf = (a, sek, antrieb) => { for (let i = 0; i < Math.round(sek * 60); i++) a.schritt(1 / 60, antrieb); };
const mittelY = (a) => { const s = a.spitzen(); let m = 0; for (let i = 1; i < s.length; i += 3) m += s[i]; return m / (s.length / 3); };

test("Ruhe: Arme stehen, Spitzen über dem Hügel", () => {
  const a = new Anemone3D(7);
  lauf(a, 2, ant(0));
  const s = a.spitzen();
  assert.equal(s.length, 40 * 3);
  for (let i = 0; i < s.length; i += 3) {
    assert.ok(Number.isFinite(s[i]) && Number.isFinite(s[i + 1]) && Number.isFinite(s[i + 2]));
    assert.ok(s[i + 1] > 0.5, "Spitze " + i / 3 + " zu tief: " + s[i + 1]);
    assert.ok(Math.hypot(s[i] / 1.1, s[i + 2] / 0.8) < 2.0, "Spitze liegt weit neben dem Hügel");
  }
  assert.ok(a.hoehe > 0.9 && a.hoehe < 1.6, "hoehe " + a.hoehe);
  assert.equal(a.beruehrungen, 0);
});

test("gleicher seed gibt gleiche Anemone, anderer seed eine andere", () => {
  const a = new Anemone3D(3), b = new Anemone3D(3), c = new Anemone3D(4);
  assert.deepEqual(Array.from(a.spitzen()), Array.from(b.spitzen()));
  assert.notDeepEqual(Array.from(a.spitzen()), Array.from(c.spitzen()));
});

test("mehr Strömung = größere Spitzenbewegung", () => {
  const weg = (st) => {
    const a = new Anemone3D(5), antrieb = ant(st);
    lauf(a, 1, antrieb);
    const vor = Float32Array.from(a.spitzen());
    let summe = 0;
    for (let i = 0; i < 180; i++) {
      a.schritt(1 / 60, antrieb);
      const s = a.spitzen();
      for (let k = 0; k < s.length; k += 3) summe += Math.hypot(s[k] - vor[k], s[k + 1] - vor[k + 1], s[k + 2] - vor[k + 2]);
      vor.set(s);
    }
    return summe;
  };
  const stark = weg(1), schwach = weg(0.2);
  assert.ok(stark > 2 * schwach, `stark ${stark} schwach ${schwach}`);
});

test("Fisch drückt Arme weg und wird gezählt", () => {
  const a = new Anemone3D(9);
  const fisch = [{ x: 0, y: 0.75, z: 0, r: 0.3 }];
  lauf(a, 1, ant(0.3, 0, 0, fisch));
  assert.ok(a.beruehrungen > 0, "keine Berührung gezählt");
  const p = a.punkte();               // alle Gliedpunkte, xyz hintereinander
  let innen = 0;
  for (let i = 0; i < p.length; i += 3) {
    if (Math.hypot(p[i] - 0, p[i + 1] - 0.75, p[i + 2] - 0) < 0.3 - 1e-3 && i % (13 * 3) !== 0) innen++;
  }
  assert.equal(innen, 0, innen + " Glieder stecken im Fisch");
});

test("zusammenziehen macht die Anemone niedriger", () => {
  const hoch = new Anemone3D(2), tief = new Anemone3D(2);
  lauf(hoch, 2, ant(0.3, 0, 0));
  lauf(tief, 2, ant(0.3, 0, 1));
  assert.ok(mittelY(tief) < mittelY(hoch) - 0.2, `tief ${mittelY(tief)} hoch ${mittelY(hoch)}`);
});

test("dt 5 s bleibt endlich, auch mit Fisch und Schlag", () => {
  const a = new Anemone3D(1);
  const fisch = [{ x: 0.2, y: 0.6, z: -0.1, r: 0.4 }, { x: -0.5, y: 0.5, z: 0.2, r: 0.2 }];
  a.schritt(5, ant(1, 1, 1, fisch));
  a.schritt(5, ant(1, 1, 0, fisch));
  a.schritt(NaN, ant(NaN, NaN, NaN, fisch));
  const s = a.spitzen();
  for (let i = 0; i < s.length; i++) assert.ok(Number.isFinite(s[i]), "Spitze " + i + " nicht endlich");
  const g = a.punkte();
  for (let i = 0; i < g.length; i++) assert.ok(Math.abs(g[i]) < 5);
});

test("Zeichnen: rote Anemonenzellen und helle Spitzen", () => {
  const a = new Anemone3D(7), kam = new R3.Kamera(142, 59), r = new R3.Raster(142, 59);
  lauf(a, 1, ant(0.5));
  const farbeVon = (g) => { r.leeren(); a.zeichne(r, kam, g); let m = -1, n = 0, arten = 0; const sp = R3.FARBEN.spitze; for (let i = 0; i < r.farbe.length; i++) { if (r.zeichen[i] && r.farbe[i] >= sp[0] && r.farbe[i] < sp[0] + sp[1]) { n++; m = Math.max(m, r.farbe[i]); } if (r.art[i] === R3.ART_ANEMONE) arten++; } return { n, m, arten }; };
  const dunkel = farbeVon(0), hell = farbeVon(1);
  const an = R3.FARBEN.anemone;
  let rot = 0;
  for (let i = 0; i < r.farbe.length; i++) if (r.zeichen[i] && r.farbe[i] >= an[0] && r.farbe[i] < an[0] + an[1]) { rot++; assert.equal(r.art[i], R3.ART_ANEMONE); }
  assert.ok(rot > 300, "zu wenige rote Zellen: " + rot);
  assert.ok(dunkel.n >= 20 && hell.n >= 20, "zu wenige Spitzenzellen");
  assert.ok(hell.m > dunkel.m, "glut 1 muss heller sein als glut 0");
});

test("Zeichnen: Arme weiter hinten sind dunkler", () => {
  const a = new Anemone3D(7), kam = new R3.Kamera(142, 59), r = new R3.Raster(142, 59);
  lauf(a, 1, ant(0));
  r.leeren(); a.zeichne(r, kam, 0.5);
  const an = R3.FARBEN.anemone, z = [];
  for (let i = 0; i < r.farbe.length; i++) if (r.zeichen[i] && r.farbe[i] >= an[0] && r.farbe[i] < an[0] + an[1] && r.tiefe[i] < Infinity) z.push(i);
  z.sort((i, j) => r.tiefe[i] - r.tiefe[j]);
  const h = z.length >> 1;
  const mw = (liste) => liste.reduce((s, i) => s + r.farbe[i], 0) / liste.length;
  assert.ok(mw(z.slice(0, h)) > mw(z.slice(h)) + 0.3, "vorne " + mw(z.slice(0, h)) + " hinten " + mw(z.slice(h)));
});

test("Zeichnen: keine Lücken in den Armen (jede Spalte zwischen Fuß und Spitze belegt)", () => {
  const a = new Anemone3D(7, 1, 12), kam = new R3.Kamera(142, 59), r = new R3.Raster(142, 59);
  lauf(a, 1, ant(1));
  r.leeren(); a.zeichne(r, kam, 0.5);
  // Ein einzelner Arm ist als Kette zusammenhängend: jede Zelle hat einen belegten Nachbarn (8er-Nachbarschaft).
  const z = r.spalten || 142;
  let einsam = 0, belegt = 0;
  for (let y = 1; y < 58; y++) for (let x = 1; x < 141; x++) {
    if (!r.zeichen[y * z + x]) continue;
    belegt++;
    let nb = 0;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if ((dx || dy) && r.zeichen[(y + dy) * z + x + dx]) nb++;
    if (nb === 0) einsam++;
  }
  assert.ok(belegt > 20);
  assert.equal(einsam, 0, einsam + " einzelne Zellen ohne Nachbarn");
});

test("Zeichnen: außerhalb des Rasters wirft nicht (20×8)", () => {
  const a = new Anemone3D(7), kam = new R3.Kamera(20, 8), r = new R3.Raster(20, 8);
  lauf(a, 0.5, ant(1));
  assert.doesNotThrow(() => a.zeichne(r, kam, 1));
});

test("Leistung: schritt + zeichne in 142×59 höchstens 1,5 ms", () => {
  const a = new Anemone3D(7), kam = new R3.Kamera(142, 59), r = new R3.Raster(142, 59);
  const fisch = [{ x: 0.5, y: 0.8, z: -0.2, r: 0.35 }, { x: -0.6, y: 0.7, z: 0.1, r: 0.2 }];
  const antrieb = ant(0.6, 0.2, 0.1, fisch);
  for (let i = 0; i < 200; i++) { a.schritt(1 / 60, antrieb); r.leeren(); a.zeichne(r, kam, 0.6); }
  const n = 600, t0 = process.hrtime.bigint();
  for (let i = 0; i < n; i++) { a.schritt(1 / 60, antrieb); r.leeren(); a.zeichne(r, kam, 0.6); }
  const ms = Number(process.hrtime.bigint() - t0) / 1e6 / n;
  console.log("anemone3d schritt+zeichne: " + ms.toFixed(3) + " ms");
  assert.ok(ms < 1.5, "zu langsam: " + ms + " ms");
});

test("skala 0.65 mit 28 Armen: kleiner, niedriger und dünner", () => {
  const gross = new Anemone3D(7), klein = new Anemone3D(7, 28, 12, 0.65);
  assert.equal(klein.arme, 28);
  assert.equal(klein.skala, 0.65);
  assert.ok(Math.abs(klein.hoehe / gross.hoehe - 0.65) < 0.12, "hoehe " + klein.hoehe + " / " + gross.hoehe);
  assert.ok(klein.hoehe < 0.85, "hoehe " + klein.hoehe);
  const s = klein.spitzen();
  for (let i = 0; i < s.length; i += 3) assert.ok(Math.hypot(s[i], s[i + 2]) < 1.3, "Spitze weit draußen");
  const kam = new R3.Kamera(142, 59), r = new R3.Raster(142, 59);
  const zellen = (a) => { r.leeren(); a.zeichne(r, kam, 0.5); let n = 0; for (let i = 0; i < r.art.length; i++) if (r.art[i] === R3.ART_ANEMONE) n++; return n; };
  assert.ok(zellen(klein) < 0.5 * zellen(gross), "nicht deutlich kleiner: " + zellen(klein) + " / " + zellen(gross));
  assert.equal(klein.huegelHoehe, 0.36 * 0.65);
});

// ---- Einstellungen, Wiegen, dicke Tentakel ----

const HAUPT = { art: "wiegen", dicke: 1 };
const winkel = (d) => { d %= 2 * Math.PI; return d > Math.PI ? d - 2 * Math.PI : d < -Math.PI ? d + 2 * Math.PI : d; };
// Antrieb wie in szene3d: Taktraster (takt, schlaege), Schlagspitze auf jedem Schlag, Strömung mit Schlag-Anteil.
const taktAntrieb = () => ({ stroemung: 0, schlag: 0, zusammenziehen: 0, fisch: KEIN_FISCH, takt: 0, schlaege: 0, taktAn: true, bpm: 120, bass: 0.5 });
const stelle = (e, t, bpm, start = 0) => {
  const b = Math.max(0, (t - start) * bpm / 60 + 1e-9);
  e.bpm = bpm; e.schlaege = Math.floor(b); e.takt = b - e.schlaege;
  e.schlag = t >= start ? Math.exp(-4 * e.takt * 60 / bpm) : 0;   // wie klang.js: 1 auf dem Schlag, dann exp(−4·t)
  e.bass = 0.5 + 0.2 * Math.sin(0.9 * t);
  e.stroemung = 0.2 + 0.8 * e.bass + 0.6 * e.schlag;
};
const mittelX = (a) => { const s = a.spitzen(); let m = 0; for (let i = 0; i < s.length; i += 3) m += s[i]; return m / (s.length / 3); };

test("Versatz: Wurzeln und Spitzen um (x, z) verschoben", () => {
  const a = new Anemone3D(7, 16, 12, 0.65), b = new Anemone3D(7, 16, 12, 0.65, { x: 4, z: 2 });
  const pa = a.punkte(), pb = b.punkte(), N = 13;
  let wx = 0, wz = 0;
  for (let k = 0; k < 16; k++) { wx += pb[k * N * 3]; wz += pb[k * N * 3 + 2]; }
  assert.ok(Math.abs(wx / 16 - 4) < 0.05 + Math.abs(Array.from({ length: 16 }, (_, k) => pa[k * N * 3]).reduce((s, v) => s + v, 0) / 16), "Wurzel-x " + wx / 16);
  for (let i = 0; i < pa.length; i += 3) {
    assert.ok(Math.abs(pb[i] - pa[i] - 4) < 1e-4 && Math.abs(pb[i + 2] - pa[i + 2] - 2) < 1e-4 && Math.abs(pb[i + 1] - pa[i + 1]) < 1e-4);
  }
  const sa = a.spitzen(), sb = b.spitzen();
  for (let i = 0; i < sa.length; i += 3) assert.ok(Math.abs(sb[i] - sa[i] - 4) < 1e-4 && Math.abs(sb[i + 2] - sa[i + 2] - 2) < 1e-4);
  // gleiche Bewegung, nur verschoben (radialer Stoß rechnet relativ zur eigenen Mitte)
  lauf(a, 1, ant(0.5, 1)); lauf(b, 1, ant(0.5, 1));
  for (let i = 0; i < sa.length; i += 3) assert.ok(Math.abs(sb[i] - sa[i] - 4) < 2e-3 && Math.abs(sb[i + 2] - sa[i + 2] - 2) < 2e-3, "Spitze " + i / 3);
  assert.equal(b.hoehe.toFixed(4), a.hoehe.toFixed(4));
});

// Zucken = gemeinsamer Ruck aller Spitzen nach außen auf dem Schlag. Gemessen: mittlere radiale Geschwindigkeit
// der Spitzen (vorzeichenbehaftet, relativ zur Mitte), über die Lage im Schlag (takt) gefaltet; Spitze-zu-Spitze
// dieses Schlagprofils geteilt durch die mittlere Spitzenbewegung je Bild. Seitliches Wiegen hebt sich radial auf
// (links hinaus = rechts hinein), der Stoß nicht. (Das Verhältnis größte/mittlere Bewegung je Bild taugt nicht:
// schon eine reine Sinus-Wiegebewegung hat π/2 ≈ 1.57, und der Stoß kommt bei den weichen Spitzen nur auf ≈ 1.3.)
const schlagPuls = (art, bpm = 120) => {
  const a = new Anemone3D(7, 16, 12, 0.65, { art, dicke: 1 }), e = taktAntrieb();
  const vor = new Float32Array(a.spitzen().length), B = 12, profil = new Float64Array(B), anzahl = new Float64Array(B);
  let weg = 0, bilder = 0;
  for (let i = 0; i < 12 * 60; i++) {
    stelle(e, (i + 1) / 60, bpm);
    a.schritt(1 / 60, e);
    const s = a.spitzen();
    let rad = 0, w = 0;
    for (let k = 0; k < s.length; k += 3) {
      const r = Math.hypot(s[k], s[k + 2]) || 1;
      rad += ((s[k] - vor[k]) * s[k] + (s[k + 2] - vor[k + 2]) * s[k + 2]) / r;
      w += Math.hypot(s[k] - vor[k], s[k + 1] - vor[k + 1], s[k + 2] - vor[k + 2]);
    }
    if (i >= 120) { const b = Math.min(B - 1, Math.floor(e.takt * B)); profil[b] += rad; anzahl[b]++; weg += w; bilder++; }
    vor.set(s);
  }
  const p = Array.from(profil, (v, b) => v / anzahl[b]);
  return (Math.max(...p) - Math.min(...p)) / (weg / bilder);
};

test("Wiegen zuckt nicht beim Schlag", () => {
  for (const bpm of [60, 120, 180]) {
    const wiegen = schlagPuls("wiegen", bpm), stoss = schlagPuls("stoss", bpm);
    console.log(bpm + " BPM Schlagpuls: wiegen " + wiegen.toFixed(2) + ", stoss " + stoss.toFixed(2));
    assert.ok(wiegen <= 0.5, bpm + " BPM wiegen " + wiegen);
    assert.ok(stoss > 2.5 * wiegen, bpm + " BPM stoss " + stoss + " nicht deutlich über wiegen " + wiegen);
  }
});

// Kreuzkorrelation der mittleren Spitzen-x mit der 2-Schlag-Welle cos(π·Schläge) (Höhepunkt + auf geraden
// Schlägen): ψ = Phasenvorsprung, Vorlauf = ψ/π Schläge. Hub = Amplitude dieses Anteils.
const vorlauf = (bpm, phase = 0) => {
  const a = new Anemone3D(7, 16, 12, 0.65, { art: "wiegen", dicke: 1, phase }), e = taktAntrieb();
  const jeSchlag = 60 / bpm, start = 4 * 60, n = start + Math.round(8 * jeSchlag * 60);
  const X = [], B = [];
  for (let i = 0; i < n; i++) { const t = (i + 1) / 60; stelle(e, t, bpm); a.schritt(1 / 60, e); X.push(mittelX(a)); B.push(t / jeSchlag); }
  let m = 0;
  for (let i = start; i < n; i++) m += X[i];
  m /= n - start;
  let c = 0, s = 0;
  for (let i = start; i < n; i++) { c += (X[i] - m) * Math.cos(Math.PI * B[i]); s += (X[i] - m) * Math.sin(Math.PI * B[i]); }
  const psi = Math.atan2(-s, c);
  return { vorlauf: psi / Math.PI * jeSchlag, hub: 2 * Math.hypot(c, s) / (n - start) };
};

test("Vortänzerin: Wiege-Höhepunkt vor dem Schlag", () => {
  const { vorlauf: v, hub } = vorlauf(120);
  console.log("Vorlauf des Wiege-Höhepunkts bei 120 BPM: " + (v * 1000).toFixed(0) + " ms, Hub " + hub.toFixed(3));
  assert.ok(hub > 0.015, "kein gemeinsames Wiegen im Takt (Hub " + hub + ")");
  assert.ok(v >= 0.03 && v <= 0.12, "Vorlauf " + v + " s");
});

test("Raster rastet ein und fällt aus: kein Sprung", () => {
  const a = new Anemone3D(7, 16, 12, 0.65, HAUPT), e = taktAntrieb(), dt = 1 / 60;
  let alt = a.wiegPhase, umWechsel = 0, sonst = 0, zuvor = null;
  const sp = new Float32Array(a.spitzen().length);
  for (let i = 0; i < 9 * 60; i++) {
    const t = (i + 1) * dt;
    stelle(e, t, 120, 3);
    e.taktAn = t >= 3 && t < 6;
    if (!e.taktAn) { e.takt = 0; e.schlaege = 0; }
    a.schritt(dt, e);
    const d = Math.abs(winkel(a.wiegPhase - alt));
    assert.ok(Number.isFinite(a.wiegPhase));
    assert.ok(d <= Math.PI * 120 / 60 * dt + 0.16, "Phasensprung " + d + " bei t = " + t.toFixed(2));
    alt = a.wiegPhase;
    const s = a.spitzen();
    if (zuvor && t > 1.5) {
      let g = 0;
      for (let k = 0; k < s.length; k++) g = Math.max(g, Math.abs(s[k] - sp[k]));
      if (Math.abs(t - 3) < 0.6 || Math.abs(t - 6) < 0.6) umWechsel = Math.max(umWechsel, g); else sonst = Math.max(sonst, g);
    }
    zuvor = true; sp.set(s);
  }
  // Spitzen bewegen sich beim Einrasten und Ausfallen nicht schneller als sonst beim Wiegen
  assert.ok(umWechsel <= 1.15 * sonst, "Spitze springt: " + umWechsel + " (sonst " + sonst + ")");
});

test("60 und 180 BPM: Wiegen im Rahmen", () => {
  for (const bpm of [60, 180]) {
    for (const opt of [{ art: "wiegen", dicke: 1 }, { art: "wiegen", dicke: 0.4, x: -4.5, z: 2, ausschlag: 1.3, phase: 1 }]) {
      const skala = opt.x ? 0.4 : 0.65, a = new Anemone3D(7, 16, 12, skala, opt), e = taktAntrieb();
      assert.equal(typeof a.wiegPhase, "number");
      const ox = opt.x || 0, ruhe = Float32Array.from(a.spitzen());
      let ruheMax = 0;
      for (let i = 0; i < ruhe.length; i += 3) ruheMax = Math.max(ruheMax, Math.abs(ruhe[i] - ox));
      let weg = 0, aussen = 0;
      for (let i = 0; i < 10 * 60; i++) {
        stelle(e, (i + 1) / 60, bpm); e.bass = 1; e.stroemung = 1 + 0.6 * e.schlag;
        a.schritt(1 / 60, e);
        const s = a.spitzen();
        for (let k = 0; k < s.length; k += 3) { weg = Math.max(weg, Math.abs(s[k] - ruhe[k])); aussen = Math.max(aussen, Math.abs(s[k] - ox)); }
      }
      console.log(bpm + " BPM skala " + skala + ": größte seitliche Auslenkung " + weg.toFixed(3) + ", äußerste Spitze " + aussen.toFixed(3));
      assert.ok(aussen <= ruheMax + 0.9 * skala * 1.1 * 0.5, bpm + " BPM: Spitze bei " + aussen + " (Ruhe " + ruheMax + ")");
      assert.ok(weg > 0.03 * skala, bpm + " BPM: kaum Wiegen " + weg);
      const p = a.punkte(), N = 13;
      for (let k = 0; k < 16; k++) for (let i = 1; i < N; i++) {
        const q = (k * N + i) * 3, d = Math.hypot(p[q] - p[q - 3], p[q + 1] - p[q - 2], p[q + 2] - p[q - 1]);
        assert.ok(Math.abs(d / a.laenge[k] - 1) < 0.01, "Glied gedehnt: " + d / a.laenge[k]);
      }
    }
  }
});

// Senkrechter Arm (x = z = Versatz), Hügel aus dem Bild geschoben; Breite der belegten Zellen je Zeile.
const breiten = (dicke) => {
  const a = new Anemone3D(7, 1, 12, 1, { dicke }), kam = new R3.Kamera(60, 40), r = new R3.Raster(60, 40);
  const p = a.punkte();
  for (let i = 0; i < 13; i++) { p[i * 3] = 0; p[i * 3 + 1] = 0.2 + 0.1 * i; p[i * 3 + 2] = 0; }
  a.hp.fill(1e4);
  r.leeren(); a.zeichne(r, kam, 0.5);
  const sx = new Float32Array(13), sy = new Float32Array(13), sz = new Float32Array(13);
  kam.projiziere(p, 13, sx, sy, sz);
  const zeile = (y) => { let n = 0; for (let x = 0; x < 60; x++) if (r.zeichen[(y | 0) * 60 + x]) n++; return n; };
  // Wurzelabschnitt (u < 0.35): zwischen Punkt 1 und 3, Spitze (u ≥ 0.75): zwischen Punkt 10 und 11
  return { wurzel: zeile((sy[1] + sy[2]) / 2), mitte: zeile((sy[6] + sy[7]) / 2), spitze: zeile((sy[10] + sy[11]) / 2), r, a };
};

test("dicke 1: Wurzel 5 Zellen breit, Spitze 2; dicke 0.4: mindestens 2/1", () => {
  const d1 = breiten(1), d04 = breiten(0.4);
  assert.equal(d1.wurzel, 5); assert.equal(d1.mitte, 4); assert.equal(d1.spitze, 2);
  assert.equal(d04.wurzel, 2); assert.equal(d04.mitte, 1); assert.equal(d04.spitze, 1);
  // Rand und Kern: links ( und rechts ) bei Breite ≥ 2
  const r = d1.r, links = R3.GLYPHEN.indexOf("("), rechts = R3.GLYPHEN.indexOf(")");
  let ränder = 0;
  for (let y = 0; y < 40; y++) {
    let lo = -1, hi = -1;
    for (let x = 0; x < 60; x++) if (r.zeichen[y * 60 + x]) { if (lo < 0) lo = x; hi = x; }
    if (hi - lo >= 1 && r.zeichen[y * 60 + lo] === links && r.zeichen[y * 60 + hi] === rechts) ränder++;
  }
  assert.ok(ränder >= 10, "zu wenige Zeilen mit ( ) Rand: " + ränder);
});

test("Palette und zeichenArt werden benutzt", () => {
  const a = new Anemone3D(7, 10, 8, 0.45, { palette: "anemone_gruen", zeichenArt: R3.ART_SCHMUCK, art: "wiegen", dicke: 0.6 });
  const kam = new R3.Kamera(142, 59), r = new R3.Raster(142, 59);
  lauf(a, 0.5, ant(0.3));
  r.leeren(); a.zeichne(r, kam, 1);
  const gr = R3.FARBEN.anemone_gruen;
  let n = 0;
  for (let i = 0; i < r.zeichen.length; i++) {
    if (!r.zeichen[i]) continue;
    n++;
    assert.equal(r.art[i], R3.ART_SCHMUCK);
    assert.ok(r.farbe[i] >= gr[0] && r.farbe[i] < gr[0] + gr[1], "Farbe " + r.farbe[i] + " nicht grün");
  }
  assert.ok(n > 50, "zu wenige Zellen: " + n);
});

test("schritt/zeichne legen nichts an", () => {
  const a = new Anemone3D(7, 16, 12, 0.65, { art: "wiegen", dicke: 1, x: 1, z: 0.5, palette: "anemone_rosa" });
  const kam = new R3.Kamera(142, 59), r = new R3.Raster(142, 59), e = taktAntrieb();
  const puffer = ["pos", "alt", "ruhe", "sx", "sy", "sz", "hp", "_spitzen"].map((k) => [k, a[k]]);
  const sp = a.spitzen(), pu = a.punkte();
  for (let i = 0; i < 300; i++) { stelle(e, i / 60, 120); e.taktAn = i > 100; a.schritt(1 / 60, e); r.leeren(); a.zeichne(r, kam, 0.5); }
  for (const [k, v] of puffer) assert.equal(a[k], v, "Puffer " + k + " ersetzt");
  assert.equal(a.spitzen(), sp); assert.equal(a.punkte(), pu);
  const n = 600, t0 = process.hrtime.bigint();
  for (let i = 0; i < n; i++) { stelle(e, i / 60, 120); a.schritt(1 / 60, e); r.leeren(); a.zeichne(r, kam, 0.5); }
  const ms = Number(process.hrtime.bigint() - t0) / 1e6 / n;
  assert.ok(ms < 1.5, "zu langsam: " + ms + " ms");
});

test("Vorlauf über 180 BPM geklemmt (keine Hochrechnung der Kubik)", () => {
  const w = (bpm) => Math.PI * bpm / 60;
  for (const bpm of [200, 240]) assert.equal(vorlaufFn(w(bpm)), vorlaufFn(w(180)), bpm + " BPM: " + vorlaufFn(w(bpm)));
  assert.equal(vorlaufFn(w(30)), vorlaufFn(w(60)), "unter 60 BPM");
  assert.ok(vorlaufFn(w(120)) > vorlaufFn(w(60)) && vorlaufFn(w(180)) > vorlaufFn(w(120)));
});

// Gleicher 4-s-Reiz mit 20, 30, 60 und 120 Bildern/s: die Nachführung zur Sollphase hängt nicht von der Bildrate ab.
// Raster von Anfang an (ein Einrasten mitten im Bild zöge bei 30 Bilder/s ein ganzes Bild lang), Startphase
// ≈ 2.8 rad neben der Sollphase. Eine Grenze je Bild griffe erst ab etwa 40 ms je Bild: daher auch 30 und 20.
const wiegBahn = (dt) => {
  const a = new Anemone3D(7, 16, 12, 0.65, HAUPT), e = taktAntrieb(), bahn = [];
  a.wiegPhase = (a.wiegPhase - 2.5 + 2 * Math.PI) % (2 * Math.PI);
  for (let i = 0; i < Math.round(4 / dt); i++) {
    const t = (i + 1) * dt + 1e-9;
    stelle(e, t, 120);
    a.schritt(dt, e);
    if (Math.abs(t * 10 - Math.round(t * 10)) < 1e-6) bahn.push(a.wiegPhase);
  }
  return bahn;
};

test("Nachführung unabhängig von der Bildrate (dt 1/20 … 1/120)", () => {
  const b120 = wiegBahn(1 / 120);
  for (const fps of [60, 30, 20]) {
    const b = wiegBahn(1 / fps);
    assert.equal(b.length, b120.length);
    let gr = 0;
    for (let i = 0; i < b.length; i++) gr = Math.max(gr, Math.abs(winkel(b[i] - b120[i])));
    console.log("Wiege-Phase " + fps + " gegen 120 Bilder/s: größter Unterschied " + gr.toFixed(4) + " rad");
    assert.ok(gr < 0.05, fps + " Bilder/s: Unterschied " + gr);
  }
});

// Derselbe 6-s-Lauf (120 BPM, Taktraster wie bei „Vortänzerin“) mit Bildschritt dt. Gemessen ab 2 s:
// mittlere seitliche Spitzenamplitude (je Spitze (max − min)/2 von x, gemittelt), Vorlauf aus der
// Kreuzkorrelation der mittleren Spitzen-x mit cos(π·Schläge), äußerste Spitze und Endlichkeit.
const wiegLauf = (dt, bpm = 120) => {
  const a = new Anemone3D(7, 16, 12, 0.65, HAUPT), e = taktAntrieb();
  const n = Math.round(6 / dt), start = Math.round(2 / dt), jeSchlag = 60 / bpm, arme = 16;
  const lo = new Float64Array(arme).fill(Infinity), hi = new Float64Array(arme).fill(-Infinity);
  const X = new Float64Array(n), B = new Float64Array(n);
  let endlich = true, aussen = 0;
  for (let i = 0; i < n; i++) {
    const t = (i + 1) * dt;
    stelle(e, t, bpm);
    a.schritt(dt, e);
    const s = a.spitzen();
    X[i] = mittelX(a); B[i] = t / jeSchlag;
    for (let k = 0; k < s.length; k++) if (!Number.isFinite(s[k])) endlich = false;
    if (i >= start) for (let k = 0; k < arme; k++) { const x = s[k * 3]; if (x < lo[k]) lo[k] = x; if (x > hi[k]) hi[k] = x; aussen = Math.max(aussen, Math.abs(x)); }
  }
  let amp = 0;
  for (let k = 0; k < arme; k++) amp += (hi[k] - lo[k]) / 2;
  let m = 0;
  for (let i = start; i < n; i++) m += X[i];
  m /= n - start;
  let c = 0, s = 0;
  for (let i = start; i < n; i++) { c += (X[i] - m) * Math.cos(Math.PI * B[i]); s += (X[i] - m) * Math.sin(Math.PI * B[i]); }
  return { amp: amp / arme, vorlauf: Math.atan2(-s, c) / Math.PI * jeSchlag, endlich, aussen };
};

test("60 und 120 Hz: gleiche Wiegeamplitude und gleicher Vorlauf", () => {
  const l60 = wiegLauf(1 / 60), l120 = wiegLauf(1 / 120);
  console.log("60 Hz: Amplitude " + l60.amp.toFixed(4) + ", Vorlauf " + (l60.vorlauf * 1000).toFixed(1) + " ms; 120 Hz: Amplitude "
    + l120.amp.toFixed(4) + ", Vorlauf " + (l120.vorlauf * 1000).toFixed(1) + " ms");
  assert.ok(l60.endlich && l120.endlich);
  assert.ok(Math.abs(l120.amp / l60.amp - 1) <= 0.05, "Amplitude 120 Hz " + l120.amp + " gegen 60 Hz " + l60.amp);
  assert.ok(Math.abs(l120.vorlauf - l60.vorlauf) <= 0.010, "Vorlauf 120 Hz " + l120.vorlauf + " gegen 60 Hz " + l60.vorlauf);
});

test("30 Hz: endlich und im Rahmen", () => {
  const l60 = wiegLauf(1 / 60), l30 = wiegLauf(1 / 30);
  console.log("30 Hz: Amplitude " + l30.amp.toFixed(4) + " (60 Hz " + l60.amp.toFixed(4) + "), Vorlauf " + (l30.vorlauf * 1000).toFixed(1) + " ms");
  assert.ok(l30.endlich, "nicht endlich");
  assert.ok(Math.abs(l30.amp / l60.amp - 1) <= 0.15, "Amplitude 30 Hz " + l30.amp + " gegen 60 Hz " + l60.amp);
  assert.ok(Math.abs(l30.vorlauf - l60.vorlauf) <= 0.025, "Vorlauf 30 Hz " + l30.vorlauf + " gegen 60 Hz " + l60.vorlauf);
  assert.ok(l30.aussen <= l60.aussen * 1.15, "äußerste Spitze " + l30.aussen + " gegen " + l60.aussen);
});

// ---- Umarmen ----
const UM_MITTE = { x: 0.25, y: 0.42, z: 0.1 }, UM_R = 0.18;
const umAnemone = () => new Anemone3D(11, 16, 12, 0.65, { art: "wiegen" });
const umAntrieb = (um, still) => ({ stroemung: still ? 0.05 : 0.3, bass: still ? 0 : 0.5, bpm: 120, fisch: [Object.assign({ r: UM_R, umarmen: um }, UM_MITTE)] });
const spitzenAbstand = (a) => {
  const s = a.spitzen(), d = [];
  for (let i = 0; i < s.length; i += 3) d.push(Math.hypot(s[i] - UM_MITTE.x, s[i + 1] - UM_MITTE.y, s[i + 2] - UM_MITTE.z));
  return d;
};
const minPunktAbstand = (a) => {
  const p = a.punkte(), N = a.N;
  let m = Infinity;
  for (let i = 0; i < p.length; i += 3) if ((i / 3) % N !== 0) m = Math.min(m, Math.hypot(p[i] - UM_MITTE.x, p[i + 1] - UM_MITTE.y, p[i + 2] - UM_MITTE.z));
  return m;
};
const anzahlNah = (a) => spitzenAbstand(a).filter((d) => d <= UM_R + 0.12).length;
const umLauf = (a, sek, um, dt = 1 / 60, jeBild, still) => {
  const n = Math.round(sek / dt);
  for (let i = 0; i < n; i++) { a.schritt(dt, umAntrieb(um, still)); if (jeBild) jeBild(i); }
};
const mittel = (v) => v.reduce((s, x) => s + x, 0) / v.length;

test("Umarmen: Arme legen sich um den Fisch", () => {
  const a = umAnemone();
  umLauf(a, 2, 1);
  const frei = umAnemone();
  umLauf(frei, 2, 0);
  assert.ok(anzahlNah(a) >= 4, "Spitzen nah: " + anzahlNah(a));
  assert.ok(anzahlNah(a) > anzahlNah(frei) + 2, "kaum mehr als ohne Umarmen: " + anzahlNah(a) + " vs " + anzahlNah(frei));
  assert.ok(minPunktAbstand(a) >= UM_R - 1e-3, "Armpunkt im Fisch: " + minPunktAbstand(a));
});

test("Loslassen: weich zurück", () => {
  const frei = umAnemone();
  umLauf(frei, 2, 0);
  const vorher = mittel(spitzenAbstand(frei));
  const a = umAnemone();
  umLauf(a, 2, 1);
  const um = mittel(spitzenAbstand(a));
  assert.ok(um < vorher, "Umarmen zieht nicht an: " + um + " vs " + vorher);
  // Mittlere Spitzenlage (alle Spitzen): ein Einzelzucken an der Kugelhaut gibt es auch ohne Umarmen.
  const schwerpunkt = (s, o) => { o[0] = o[1] = o[2] = 0; const n = s.length / 3; for (let k = 0; k < s.length; k += 3) { o[0] += s[k] / n; o[1] += s[k + 1] / n; o[2] += s[k + 2] / n; } };
  const vor = [0, 0, 0], jetzt = [0, 0, 0];
  schwerpunkt(a.spitzen(), vor);
  let maxBew = 0;
  umLauf(a, 1.5, 0, 1 / 60, () => {
    schwerpunkt(a.spitzen(), jetzt);
    maxBew = Math.max(maxBew, Math.hypot(jetzt[0] - vor[0], jetzt[1] - vor[1], jetzt[2] - vor[2]));
    vor[0] = jetzt[0]; vor[1] = jetzt[1]; vor[2] = jetzt[2];
  });
  const danach = mittel(spitzenAbstand(a));
  assert.ok(danach >= 0.8 * vorher, "Loslassen zu wenig: " + danach + " vs " + vorher);
  assert.ok(maxBew <= 0.03, "Spitzenbewegung je Bild " + maxBew);
});

test("Nicht zappelig: im stillen Umarmen Geschwindigkeit der anliegenden Spitzen <= 0.3/s", () => {
  const a = umAnemone();
  umLauf(a, 1.5, 1, 1 / 60, null, true);
  let vor = Float32Array.from(a.spitzen()), summe = 0, n = 0;
  umLauf(a, 0.5, 1, 1 / 60, () => {
    const s = a.spitzen();
    for (let k = 0; k < s.length; k += 3) {
      if (Math.hypot(s[k] - UM_MITTE.x, s[k + 1] - UM_MITTE.y, s[k + 2] - UM_MITTE.z) <= UM_R + 0.12) { summe += Math.hypot(s[k] - vor[k], s[k + 1] - vor[k + 1], s[k + 2] - vor[k + 2]) * 60; n++; }
    }
    vor.set(s);
  }, true);
  assert.ok(n > 0, "keine anliegende Spitze");
  assert.ok(summe / n <= 0.3, "mittlere Geschwindigkeit " + summe / n);
});

test("120 Hz wie 60 Hz: gleiche Zahl umarmender Spitzen", () => {
  const a = umAnemone(), b = umAnemone();
  umLauf(a, 2, 1, 1 / 60);
  umLauf(b, 2, 1, 1 / 120);
  assert.ok(Math.abs(anzahlNah(a) - anzahlNah(b)) <= 1, anzahlNah(a) + " vs " + anzahlNah(b));
  assert.ok(minPunktAbstand(b) >= UM_R - 1e-3);
});

test("umarmen fehlt = altes Verhalten (wie umarmen 0)", () => {
  const a = umAnemone(), b = umAnemone();
  const ohne = { stroemung: 0.3, bass: 0.5, bpm: 120, fisch: [Object.assign({ r: UM_R }, UM_MITTE)] };
  for (let i = 0; i < 120; i++) { a.schritt(1 / 60, ohne); b.schritt(1 / 60, umAntrieb(0)); }
  assert.deepEqual(Array.from(a.spitzen()), Array.from(b.spitzen()));
});
