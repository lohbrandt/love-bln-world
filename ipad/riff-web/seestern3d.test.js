// Tests für seestern3d.js (Seestern: krabbelt langsam, leuchtet im Takt, rollt sich beim Knall ein).
// Aufruf: node --test ipad/riff-web/*.test.js
const test = require("node:test");
const assert = require("node:assert/strict");
const R3 = Object.assign({}, require("./raum.js"), require("./raster.js"));
const { Seestern3D } = require("./seestern3d.js");

const DT = 1 / 60;
const SAND = () => 0;
const FELS = (x, z) => Math.max(0, 0.45 - 0.5 * ((x - 2.7) * (x - 2.7) + (z - 2.4) * (z - 2.4)));

function stern(opt = {}) {
  return new Seestern3D(5, Object.assign({ x: -1.2, z: -1.4, palette: "anemone_orange", bereich: 0.5 }, opt));
}

// Takt bei 120 BPM: schlaege zählt hoch, takt = Phase im Schlag
function taktLauf(s, sek, bpm, jeBild, boden = SAND) {
  const ein = { taktAn: true, takt: 0, schlaege: 1, bpm, schlag: 0, knall: false };
  let t = 0;
  for (let i = 0, n = Math.round(sek / DT); i < n; i++) {
    t += DT;
    const b = t * bpm / 60;
    ein.schlaege = Math.floor(b) + 1; ein.takt = b - Math.floor(b);
    s.schritt(DT, ein, boden);
    if (jeBild) jeBild(t, ein);
  }
}

test("leuchtet auf jedem Schlag, Eins heller (120 BPM): Spitzen ≥ 0.95 auf der Eins, 0.55…0.65 sonst, vor dem nächsten Schlag < 0.15", () => {
  const s = stern();
  const spitze = new Map(), ende = new Map();
  taktLauf(s, 8, 120, (t, ein) => {
    if (t < 1) return;
    const k = ein.schlaege;
    spitze.set(k, Math.max(spitze.get(k) || 0, s.leuchten));
    if (ein.takt > 0.95) ende.set(k, s.leuchten);
  });
  let geprueft = 0;
  for (const [k, w] of spitze) {
    if (!ende.has(k)) continue;
    if ((k - 1) % 4 === 0) assert.ok(w >= 0.95, `Eins ${k}: ${w}`);
    else assert.ok(w >= 0.55 && w <= 0.65, `Schlag ${k}: ${w}`);
    assert.ok(ende.get(k) < 0.15, `Schlag ${k} endet bei ${ende.get(k)}`);
    geprueft++;
  }
  assert.ok(geprueft >= 10);
});

test("eigener Versatz ≤ 30 ms: Spitze zwischen 0 und 0.03 s nach dem Schlag", () => {
  for (const seed of [1, 2, 3, 4, 5]) {
    const s = new Seestern3D(seed, { x: 0, z: 0, palette: "anemone_violett" });
    let letzter = 0, beginn = 0, vorher = 0, nach = -1;
    taktLauf(s, 3, 120, (t, ein) => {
      if (ein.schlaege !== letzter) { letzter = ein.schlaege; beginn = t - ein.takt * 0.5; nach = -1; }
      if (nach < 0 && s.leuchten > vorher + 0.3) nach = t - beginn;
      vorher = s.leuchten;
      if (nach >= 0 && t > 1) assert.ok(nach >= 0 && nach <= 0.03 + 2 * DT, `seed ${seed}: ${nach.toFixed(3)} s`);
    });
  }
});

test("ohne Takt: leuchtet am rohen Einsatz (schlag > 0.99)", () => {
  const s = stern(), ein = { taktAn: false, takt: 0, schlaege: 0, bpm: 0, schlag: 0, knall: false };
  for (let i = 0; i < 30; i++) s.schritt(DT, ein, SAND);
  ein.schlag = 1;
  let hoch = 0;
  for (let i = 0; i < 4; i++) { s.schritt(DT, ein, SAND); ein.schlag = 0.9; hoch = Math.max(hoch, s.leuchten); }
  assert.ok(hoch >= 0.55, "leuchtet nicht: " + hoch);
});

test("krabbelt: nach 60 s Strecke ≥ 0.5, Tempo nie > 0.05, nie weiter als bereich vom Start", () => {
  const s = stern();
  let px = s.lage.x, pz = s.lage.z, weg = 0;
  taktLauf(s, 60, 100, () => {
    const d = Math.hypot(s.lage.x - px, s.lage.z - pz);
    assert.ok(d / DT <= 0.05 + 1e-9, "Tempo " + d / DT);
    weg += d; px = s.lage.x; pz = s.lage.z;
    assert.ok(Math.hypot(s.lage.x + 1.2, s.lage.z + 1.4) <= 0.5 + 1e-9, "zu weit");
  });
  assert.ok(weg >= 0.5, "Strecke " + weg);
});

test("liegt auf dem Boden: |y − boden(x, z)| ≤ 0.02 auf Sand und auf einem Felsen", () => {
  for (const [boden, x, z] of [[SAND, -1.2, -1.4], [FELS, 2.7, 2.2]]) {
    const s = stern({ x, z });
    taktLauf(s, 20, 100, () => {
      assert.ok(Math.abs(s.lage.y - boden(s.lage.x, s.lage.z)) <= 0.02, `y ${s.lage.y}`);
    }, boden);
  }
});

test("Knall: einrollen ≥ 0.9 nach 0.15 s, ≤ 0.1 nach 2 s", () => {
  const s = stern(), ein = { taktAn: false, takt: 0, schlaege: 0, bpm: 0, schlag: 0, knall: true };
  s.schritt(DT, ein, SAND);
  ein.knall = false;
  for (let i = 0; i < 8; i++) s.schritt(DT, ein, SAND);
  assert.ok(s.einrollen >= 0.9, "einrollen " + s.einrollen);
  for (let i = 0; i < 111; i++) s.schritt(DT, ein, SAND);
  assert.ok(s.einrollen <= 0.1, "einrollen " + s.einrollen);
});

function buehne() {
  const raster = new R3.Raster(142, 59), kamera = new R3.Kamera(142, 59);
  for (let i = 0; i < 300; i++) kamera.folge([-1.2, 0.6, -1.4], 0.1);
  return { raster, kamera };
}

test("zeichne setzt Zellen, heller beim Leuchten", () => {
  const band = R3.FARBEN.anemone_orange;
  const mittel = (leuchten) => {
    const { raster, kamera } = buehne(), s = stern();
    s.leuchten = leuchten;
    s.zeichne(raster, kamera);
    let n = 0, summe = 0, alle = 0;
    for (let i = 0; i < raster.art.length; i++) {
      if (raster.art[i] !== R3.ART_HINTEN) continue;
      alle++;
      const f = raster.farbe[i];
      if (f >= band[0] && f < band[0] + band[1]) { n++; summe += f - band[0]; }
    }
    assert.ok(alle > 10, "nur " + alle + " Zellen");
    return n ? summe / n : 0;
  };
  assert.ok(mittel(1) > mittel(0) + 2);
});

test("schritt und zeichne legen nichts an; zusammen < 0.1 ms", () => {
  const { raster, kamera } = buehne(), s = stern();
  const puffer = { p: s.p, sx: s.sx, sy: s.sy, tz: s.tz };
  const ein = { taktAn: true, takt: 0, schlaege: 1, bpm: 120, schlag: 0, knall: false };
  for (let i = 0; i < 200; i++) { s.schritt(DT, ein, FELS); s.zeichne(raster, kamera); }
  for (const [k, v] of Object.entries(puffer)) assert.equal(s[k], v, k);
  const t0 = process.hrtime.bigint();
  for (let i = 0; i < 3000; i++) { ein.schlaege = 1 + (i >> 5); ein.takt = (i % 32) / 32; s.schritt(DT, ein, FELS); s.zeichne(raster, kamera); }
  const ms = Number(process.hrtime.bigint() - t0) / 1e6 / 3000;
  assert.ok(ms < 0.1, ms + " ms");
});

test("sichtbar auch ohne Leuchten: Standardgröße ≥ 0.4, Grundhelligkeit ≥ 0.5 des Bandes", () => {
  const s = stern();
  assert.ok(s.groesse >= 0.4, "groesse " + s.groesse);
  const band = R3.FARBEN.anemone_orange, { raster, kamera } = buehne();
  s.leuchten = 0; s.zeichne(raster, kamera);
  let n = 0, summe = 0;
  for (let i = 0; i < raster.art.length; i++) {
    const f = raster.farbe[i];
    if (raster.art[i] === R3.ART_HINTEN && f >= band[0] && f < band[0] + band[1]) { n++; summe += (f - band[0]) / (band[1] - 1); }
  }
  assert.ok(n > 30 && summe / n >= 0.45, `n ${n}, mittel ${(summe / n).toFixed(2)}`);
});

// --- Panorama: Zeichen der Regie ---
function regieEin(werte) {
  return { taktAn: false, takt: 0, schlaege: 0, bpm: 0, schlag: 0, knall: false,
    regie: Object.assign({ abschnitt: "groove", rueckkehr: false, schnell: false, spannung: 0, wild: 0, blitz: 0, welleX: NaN, zeit: 0 }, werte) };
}

test("Regie: der Blitz lässt den Stern aufleuchten", () => {
  const s = stern(), ein = regieEin({ blitz: 1 });
  s.schritt(DT, ein, SAND);
  assert.ok(s.leuchten >= 0.9, "leuchten " + s.leuchten);
});

test("Regie: im Aufbau rollen sich die Arme ein (≥ 0.5 bei voller Spannung), bei der Rückkehr strecken sie sich sofort", () => {
  const s = stern(), ein = regieEin({ abschnitt: "aufbau" });
  for (let i = 0; i < 8 * 60; i++) { ein.regie.spannung = Math.min(1, i / 300); s.schritt(DT, ein, SAND); }
  assert.ok(s.einrollen >= 0.5, "einrollen " + s.einrollen);
  assert.ok(s.einrollen <= 0.8, "ganz eingerollt wie beim Schreck: " + s.einrollen);
  Object.assign(ein.regie, { abschnitt: "groove", spannung: 0, rueckkehr: true, wild: 1 });
  for (let i = 0; i < 18; i++) { s.schritt(DT, ein, SAND); ein.regie.rueckkehr = false; ein.regie.wild -= DT / 8; }
  assert.ok(s.einrollen <= 0.1, "0.3 s nach der Rückkehr noch eingerollt: " + s.einrollen);
});

test("ohne Regie (regie fehlt oder null): wie bisher", () => {
  const a = stern(), b = stern(), ein = regieEin({});
  ein.regie = null;
  for (let i = 0; i < 120; i++) { a.schritt(DT, { taktAn: false, schlag: 0, knall: false }, SAND); b.schritt(DT, ein, SAND); }
  assert.deepEqual([b.leuchten, b.einrollen, b.lage.x, b.lage.z], [a.leuchten, a.einrollen, a.lage.x, a.lage.z]);
});

test("Regie, Welle: der Stern leuchtet auf, wenn die Front ihn erreicht", () => {
  const s = stern();
  const reg = { abschnitt: "groove", rueckkehr: false, schnell: false, spannung: 0, wild: 0, blitz: 0, welleX: NaN, zeit: 0 };
  const ein = { taktAn: false, takt: 0, schlaege: 0, bpm: 0, schlag: 0, knall: false, regie: reg };
  for (let i = 0; i < 120; i++) s.schritt(DT, ein, SAND);
  let max = 0;
  for (let i = 0; i < 240; i++) { reg.welleX = -6 + 12 * i / 240; s.schritt(DT, ein, SAND); if (Math.abs(reg.welleX - s.lage.x) < 0.3) max = Math.max(max, s.leuchten); }
  assert.ok(max >= 0.9, "leuchten " + max.toFixed(2));
});
