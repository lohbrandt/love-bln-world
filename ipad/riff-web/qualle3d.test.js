// Tests für qualle3d.js (Besuch einer hellen Ohrenqualle: Ablauf, Puls, Abgang, Zeichnen). Aufruf: node --test ipad/riff-web/
const test = require("node:test");
const assert = require("node:assert/strict");
const R3 = Object.assign({}, require("./raum.js"), require("./raster.js"), require("./qualle3d.js"));

const SP = 142, ZE = 59, DT = 1 / 60;
const MITTE_Y = (0.75 * ZE - ZE / 2) / (0.42 * ZE);   // Weltlage etwa in Bildmitte (wie fisch3d.test.js)

const STILL = { schlag: 0 };
function eingabe(o = {}) {
  return Object.assign({ taktAn: false, takt: 0, schlaege: 0, musik: true, knall: false, fische: [] }, o);
}

// Taktraster wie szene3d: schlaege zählt beim Schlag hoch, takt läuft 0…1 je Schlag.
function taktgeber(bpm = 120) {
  const ein = eingabe({ taktAn: true, schlaege: 0 });
  let zeit = 0;
  const jeS = bpm / 60;
  return {
    ein,
    weiter(dt) {
      zeit += dt;
      const s = zeit * jeS;
      ein.schlaege = Math.floor(s) + 1; ein.takt = s - Math.floor(s);
      return ein;
    },
  };
}

test("Ablauf: weg → kommen → tanzen → gehen → weg", () => {
  const q = new R3.Qualle3D(3, { ersterBesuch: 0.1 });
  assert.equal(q.phase, "weg");
  assert.ok(Math.abs(q.warten - 0.1) < 1e-9);
  const tg = taktgeber();
  const folge = ["weg"];
  let tKommen = -1, tTanzen = -1, tGehen = -1, startY = NaN, startX = NaN;
  for (let i = 0; i < 60 * 60; i++) {
    const t = i * DT, vorher = q.phase;
    q.schritt(DT, STILL, tg.weiter(DT));
    if (q.phase !== vorher) {
      folge.push(q.phase);
      if (q.phase === "kommen") { tKommen = t; startY = q.lage.y; startX = q.lage.x; }
      if (q.phase === "tanzen") tTanzen = t;
      if (q.phase === "gehen") tGehen = t;
      if (q.phase === "weg") break;
    }
  }
  assert.deepEqual(folge, ["weg", "kommen", "tanzen", "gehen", "weg"]);
  assert.ok(tKommen < 0.2, "kommt nach ersterBesuch: " + tKommen);
  assert.ok(startY > 3.1 && Math.abs(startX) >= 3.4 && Math.abs(startX) <= 5.1, `Start oben seitlich ${startX} ${startY}`);
  assert.ok(tTanzen - tKommen >= 1.9 && tTanzen - tKommen <= 3.1, "gleiten 2–3 s: " + (tTanzen - tKommen));
  assert.ok(tGehen - tTanzen >= 14.9 && tGehen - tTanzen <= 25.1, "tanzen 15–25 s: " + (tGehen - tTanzen));
  assert.ok(q.warten >= 60 && q.warten <= 180, "nächster Besuch in 1–3 min: " + q.warten);
});

test("Kommen: gleitet auf y 1.6…2.2 herab", () => {
  for (let seed = 1; seed <= 10; seed++) {
    const q = new R3.Qualle3D(seed, { ersterBesuch: 0 });
    const ein = eingabe();
    let n = 0;
    while (q.phase !== "tanzen" && n++ < 600) q.schritt(DT, STILL, ein);
    assert.equal(q.phase, "tanzen");
    assert.ok(q.lage.y >= 1.55 && q.lage.y <= 2.25, "y " + q.lage.y);
    assert.ok(q.lage.z >= -0.55 && q.lage.z <= 1.05, "z " + q.lage.z);
  }
});

test("Nie nach unten: im Abgang vy ≥ 0 und Ausgang oben links/rechts", () => {
  for (let seed = 1; seed <= 20; seed++) {
    const q = new R3.Qualle3D(seed, { ersterBesuch: 0 });
    const tg = taktgeber(100 + seed * 3);
    let gehY = NaN, gehX = NaN, vyMin = Infinity, vxMin = Infinity, n = 0, ende = null;
    // Knall bei manchen Seeds mitten im Tanz, bei anderen regulär
    const knallBei = seed % 3 === 0 ? 300 + seed * 20 : -1;
    while (n++ < 60 * 60) {
      const ein = tg.weiter(DT);
      ein.knall = n === knallBei;
      const vorher = q.phase;
      q.schritt(DT, STILL, ein);
      if (q.phase === "gehen") {
        if (vorher !== "gehen") { gehY = q.lage.y; gehX = q.lage.x; }
        vyMin = Math.min(vyMin, q.vy);
        vxMin = Math.min(vxMin, Math.sign(gehX || 1) * q.vx);
      }
      if (vorher === "gehen" && q.phase === "weg") { ende = { x: q.lage.x, y: q.lage.y }; break; }
    }
    assert.ok(ende, "Seed " + seed + ": kein Abgang");
    assert.ok(vyMin >= 2 - 1e-9, `Seed ${seed}: vy ${vyMin}`);
    assert.ok(vxMin >= 1 - 1e-9, `Seed ${seed}: vx zur näheren Seite ${vxMin}`);
    assert.ok(ende.y > 3.6 || Math.abs(ende.x) > 6.5, `Seed ${seed}: Ausgang ${ende.x} ${ende.y}`);
    assert.ok(ende.y >= gehY, `Seed ${seed}: Ende ${ende.y} unter Start ${gehY}`);
    assert.equal(Math.sign(ende.x), Math.sign(gehX || 1), `Seed ${seed}: nähere Seite`);
  }
});

test("Abgang: starke Kontraktion auf breite 0.6", () => {
  const q = new R3.Qualle3D(5, { ersterBesuch: 0 });
  const ein = eingabe();
  let n = 0;
  while (q.phase !== "tanzen" && n++ < 600) q.schritt(DT, STILL, ein);
  ein.knall = true;
  q.schritt(DT, STILL, ein);
  ein.knall = false;
  assert.equal(q.phase, "gehen");
  let minB = q.breite;
  for (let i = 0; i < 20 && q.phase === "gehen"; i++) { q.schritt(DT, STILL, ein); minB = Math.min(minB, q.breite); }
  assert.ok(minB <= 0.62 && minB >= 0.58, "breite " + minB);
});

test("Tanzen: Puls auf jedem Schlag, Eins stärker, y ≥ 1.2", () => {
  for (const mitRaster of [true, false]) {
    const q = new R3.Qualle3D(11, { ersterBesuch: 0 });
    const tg = taktgeber(120);
    let n = 0;
    while (q.phase !== "tanzen" && n++ < 600) q.schritt(DT, STILL, tg.weiter(DT));
    // 12 s tanzen bei 120 BPM; ohne Raster: roher Schlag-Einsatz alle 0.5 s
    const minBreite = [], maxStoss = [], vyAnstieg = [];
    let letzter = tg.ein.schlaege, yMin = Infinity;
    let fenster = -1;
    const k = { schlag: 0 };
    for (let i = 0; i < 12 * 60 && q.phase === "tanzen"; i++) {
      const ein = tg.weiter(DT);
      let neu = ein.schlaege !== letzter;
      letzter = ein.schlaege;
      if (!mitRaster) { ein.taktAn = false; k.schlag = neu ? 1 : 0; } else k.schlag = 0;
      if (neu) { fenster++; minBreite[fenster] = 1; maxStoss[fenster] = 0; vyAnstieg[fenster] = -Infinity; }
      const vy0 = q.vy;
      q.schritt(DT, k, ein);
      yMin = Math.min(yMin, q.lage.y);
      if (fenster >= 0) {
        minBreite[fenster] = Math.min(minBreite[fenster], q.breite);
        maxStoss[fenster] = Math.max(maxStoss[fenster], q.stoss);
        vyAnstieg[fenster] = Math.max(vyAnstieg[fenster], q.vy - vy0);
      }
    }
    assert.ok(fenster >= 20, "zu wenig Schläge: " + fenster);
    assert.ok(yMin >= 1.2 - 1e-9, "y unter 1.2: " + yMin);
    const eins = [], sonst = [];
    // Ohne Raster zählt die Qualle selbst: ihr erster Schlag ist die Eins. Mit Raster: (schlaege − 1) % 4 === 0.
    for (let f = 1; f < fenster; f++) {
      assert.ok(minBreite[f] <= 0.82, `${mitRaster}: Schlag ${f} ohne Kontraktion ${minBreite[f]}`);
      assert.ok(vyAnstieg[f] > 0.1, `${mitRaster}: Schlag ${f} ohne Schub`);
      assert.ok(maxStoss[f] > 0.5, `${mitRaster}: Schlag ${f} ohne Lichtstoß`);
      (minBreite[f] < 0.76 ? eins : sonst).push(f);
    }
    assert.ok(eins.length >= 4 && sonst.length >= 3 * eins.length - 4, `${mitRaster}: Eins ${eins.length} sonst ${sonst.length}`);
    for (let j = 1; j < eins.length; j++) assert.equal(eins[j] - eins[j - 1], 4, `${mitRaster}: Eins alle 4 Schläge`);
    assert.ok(Math.max(...maxStoss.slice(1)) >= 1.3, "Eins-Lichtstoß ×1.4");
  }
});

test("Tanzen: treibt langsam in x und meidet Fischkugeln", () => {
  const q = new R3.Qualle3D(8, { ersterBesuch: 0 });
  const tg = taktgeber(110);
  let n = 0;
  while (q.phase !== "tanzen" && n++ < 600) q.schritt(DT, STILL, tg.weiter(DT));
  const fisch = { x: q.lage.x + 0.1, y: q.lage.y, z: q.lage.z, r: 0.4 };
  let xv = q.lage.x, vMax = 0, dMin = Infinity;
  for (let i = 0; i < 10 * 60 && q.phase === "tanzen"; i++) {
    const ein = tg.weiter(DT);
    ein.fische = i < 60 ? [] : [fisch];
    q.schritt(DT, STILL, ein);
    if (i < 60) vMax = Math.max(vMax, Math.abs(q.lage.x - xv) / DT);
    xv = q.lage.x;
    if (i > 120) dMin = Math.min(dMin, Math.hypot(q.lage.x - fisch.x, q.lage.y - fisch.y, q.lage.z - fisch.z));
  }
  assert.ok(vMax <= 0.3 + 1e-6, "Treiben zu schnell: " + vMax);
  assert.ok(dMin >= fisch.r + 0.2, "gleitet durch den Fisch: " + dMin);
});

test("Stille: kein Besuch; Knall: sofort gehen", () => {
  const q = new R3.Qualle3D(2, { ersterBesuch: 5 });
  const still = eingabe({ musik: false });
  for (let i = 0; i < 600 * 60; i += 10) q.schritt(10 * DT, STILL, still);
  assert.equal(q.phase, "weg", "erscheint in Stille");
  assert.ok(Math.abs(q.warten - 5) < 1e-9, "warten zählt in Stille: " + q.warten);
  // Knall in weg: zählt nicht
  const knall = eingabe({ knall: true });
  for (let i = 0; i < 600; i++) q.schritt(DT, STILL, knall);
  assert.equal(q.phase, "weg");
  assert.ok(Math.abs(q.warten - 5) < 1e-9, "warten zählt bei Knall: " + q.warten);
  // Knall im Kommen und im Tanzen: sofort gehen, nach oben
  for (const wann of ["kommen", "tanzen"]) {
    const r = new R3.Qualle3D(4, { ersterBesuch: 0 });
    const ein = eingabe();
    let n = 0;
    while (r.phase !== wann && n++ < 600) r.schritt(DT, STILL, ein);
    if (wann === "kommen") r.schritt(DT, STILL, ein);
    assert.equal(r.phase, wann);
    const y0 = r.lage.y;
    ein.knall = true;
    r.schritt(DT, STILL, ein);
    assert.equal(r.phase, "gehen", "Knall in " + wann);
    assert.ok(r.vy >= 2, "vy " + r.vy);
    ein.knall = false;
    for (let i = 0; i < 30 && r.phase === "gehen"; i++) r.schritt(DT, STILL, ein);
    assert.ok(r.lage.y > y0 + 0.35, "nach oben: " + r.lage.y + " von " + y0);
  }
});

// Gezeichnete Qualle vor der Kamera
function gezeichnet(breite = 1, stoss = 0) {
  const q = new R3.Qualle3D(7, { ersterBesuch: 0 });
  q.phase = "tanzen";
  Object.assign(q.lage, { x: 0, y: MITTE_Y + 0.15, z: 0 });
  q.breite = breite; q.stoss = stoss;
  const raster = new R3.Raster(SP, ZE), kamera = new R3.Kamera(SP, ZE);
  q.zeichne(raster, kamera);
  return { q, raster, kamera };
}

test("Zeichnen: hell und als Qualle erkennbar", () => {
  const { q, raster, kamera } = gezeichnet();
  const [start, stufen] = R3.FARBEN.qualle;
  let n = 0, hell = 0, sehrHell = 0;
  for (let i = 0; i < raster.art.length; i++) {
    if (raster.art[i] !== R3.ART_QUALLE) continue;
    n++;
    const f = raster.farbe[i];
    assert.ok(f >= start && f < start + stufen, "Farbe außerhalb der Palette qualle");
    if (f - start >= stufen / 2) hell++;
    if (f - start === stufen - 1) sehrHell++;
  }
  assert.ok(n >= 40, "zu wenig Zellen: " + n);
  assert.ok(hell >= 0.3 * n, `zu dunkel: ${hell} von ${n}`);
  assert.ok(sehrHell >= 8, "Ringe und Rand nicht hell genug: " + sehrHell);
  // Glockenrand (y = lage.y) als Bildzeile; Mundarme hängen darunter
  const p = new Float32Array([q.lage.x, q.lage.y, q.lage.z]), sx = new Float32Array(1), sy = new Float32Array(1), t = new Float32Array(1);
  kamera.projiziere(p, 1, sx, sy, t);
  const rand = sy[0];
  const striche = new Set(["-", "|", "/", "\\"].map((c) => R3.GLYPHEN.indexOf(c)));
  let unten = 0, untenStriche = 0, oben = 0, tiefste = 0;
  for (let i = 0; i < raster.art.length; i++) {
    if (raster.art[i] !== R3.ART_QUALLE) continue;
    const zeile = (i / SP) | 0;
    if (zeile > rand + 1.5) { unten++; if (striche.has(raster.zeichen[i])) untenStriche++; tiefste = Math.max(tiefste, zeile); }
    if (zeile < rand - 1) oben++;
  }
  assert.ok(oben >= 20, "Glocke fehlt über dem Rand: " + oben);
  assert.ok(unten >= 10, "Mundarme fehlen unter der Glocke: " + unten);
  assert.ok(untenStriche >= 0.6 * unten, `Mundarme nicht aus Strichen: ${untenStriche} von ${unten}`);
  assert.ok(tiefste - rand >= 7, "Mundarme zu kurz: " + (tiefste - rand));
});

test("Zeichnen: Puls hellt auf, Kontraktion macht schmaler, weg zeichnet nichts", () => {
  const summe = (r) => { let s = 0; for (let i = 0; i < r.art.length; i++) if (r.art[i] === R3.ART_QUALLE) s += r.farbe[i]; return s; };
  // Breite der Glocke: nur Zeilen bis zum Glockenrand (darunter hängen die Mundarme)
  const breiteSpalten = (r, rand) => {
    let lo = Infinity, hi = -Infinity;
    for (let i = 0; i < r.art.length; i++) if (r.art[i] === R3.ART_QUALLE) { const x = i % SP, z = (i / SP) | 0; if (z <= rand) { lo = Math.min(lo, x); hi = Math.max(hi, x); } }
    return hi - lo;
  };
  const ruhe = gezeichnet(1, 0), puls = gezeichnet(1, 1.4), eng = gezeichnet(0.6, 0);
  assert.ok(summe(puls.raster) > summe(ruhe.raster), "Puls hellt nicht auf");
  const p = new Float32Array([ruhe.q.lage.x, ruhe.q.lage.y, ruhe.q.lage.z]), sx = new Float32Array(1), sy = new Float32Array(1), t = new Float32Array(1);
  ruhe.kamera.projiziere(p, 1, sx, sy, t);
  assert.ok(breiteSpalten(eng.raster, sy[0]) < breiteSpalten(ruhe.raster, sy[0]) - 2, "Kontraktion nicht schmaler");
  const q = new R3.Qualle3D(1, { ersterBesuch: 10 });
  const r = new R3.Raster(SP, ZE);
  q.zeichne(r, new R3.Kamera(SP, ZE));
  assert.equal(r.art.indexOf(R3.ART_QUALLE), -1);
});

test("schritt/zeichne legen nichts an", () => {
  const q = new R3.Qualle3D(9, { ersterBesuch: 0 });
  const raster = new R3.Raster(SP, ZE), kamera = new R3.Kamera(SP, ZE);
  const tg = taktgeber();
  const ein = tg.weiter(DT);
  ein.fische = [{ x: 0, y: 1, z: 0, r: 0.4 }];
  q.schritt(DT, STILL, ein); q.zeichne(raster, kamera);
  const puffer = Object.entries(q).filter(([, v]) => ArrayBuffer.isView(v));
  assert.ok(puffer.length >= 4, "Puffer fehlen");
  const objekte = Object.entries(q).filter(([, v]) => v && typeof v === "object" && !ArrayBuffer.isView(v));
  for (let i = 0; i < 40 * 60; i++) { q.schritt(DT, { schlag: i % 30 === 0 ? 1 : 0 }, tg.weiter(DT)); q.zeichne(raster, kamera); }
  for (const [k, v] of puffer) assert.equal(q[k], v, `Puffer ${k} ersetzt`);
  for (const [k, v] of objekte) assert.equal(q[k], v, `Objekt ${k} ersetzt`);
});

test("bleibt endlich bei wilden Werten und kleinem Raster", () => {
  const q = new R3.Qualle3D(13, { ersterBesuch: 0 });
  const wild = [NaN, -1, 0, 5, Infinity];
  for (const dt of wild) q.schritt(dt, { schlag: NaN }, eingabe({ takt: NaN, schlaege: NaN, fische: [{ x: NaN, y: 0, z: 0, r: 1 }] }));
  for (let i = 0; i < 300; i++) q.schritt(DT, STILL, eingabe());
  for (const v of [q.lage.x, q.lage.y, q.lage.z, q.breite, q.vx, q.vy]) assert.ok(Number.isFinite(v), "nicht endlich");
  q.zeichne(new R3.Raster(10, 6), new R3.Kamera(10, 6));
  q.schritt(DT, undefined, undefined);
});

test("Mundarme schwingen nach: Puls lässt die Spitzen zurückbleiben", () => {
  const q = new R3.Qualle3D(6, { ersterBesuch: 0 });
  const ein = eingabe();
  let n = 0;
  while (q.phase !== "tanzen" && n++ < 600) q.schritt(DT, STILL, ein);
  for (let i = 0; i < 180; i++) q.schritt(DT, STILL, ein);         // ausschwingen
  const laenge = () => q.armLaenge();
  const ruhe = laenge();
  assert.ok(ruhe > 0.3 && ruhe <= 0.47, "Armlänge " + ruhe);
  q.schritt(DT, { schlag: 1 }, ein);
  let max = 0;
  for (let i = 0; i < 20; i++) { q.schritt(DT, STILL, ein); max = Math.max(max, laenge()); }
  assert.ok(max > ruhe + 0.005, `Spitzen bleiben nicht zurück: ${ruhe} → ${max}`);
});

test("Im Blick der Kamera: Ziel neben dem Blickpunkt, Abgang zur näheren Bildseite", () => {
  for (let seed = 1; seed <= 10; seed++) {
    const q = new R3.Qualle3D(seed, { ersterBesuch: 0 });
    const ein = eingabe({ kx: 4, ky: 0.5 });
    let n = 0;
    while (q.phase !== "tanzen" && n++ < 600) q.schritt(DT, STILL, ein);
    const dx = Math.abs(q.lage.x - 4);
    assert.ok(dx >= 0.75 && dx <= 1.35, `Seed ${seed}: x ${q.lage.x} neben kx 4`);
    assert.ok(q.lage.y >= 1.2 - 1e-9 && q.lage.y <= 0.5 + 1.05, `Seed ${seed}: y ${q.lage.y}`);
    const links = q.lage.x < 4;
    ein.knall = true; q.schritt(DT, STILL, ein); ein.knall = false;
    assert.equal(q.phase, "gehen");
    assert.equal(q.vx < 0, links, `Seed ${seed}: Abgang zur ferneren Bildseite (x ${q.lage.x}, vx ${q.vx})`);
  }
});

test("Stille > 4 s im Tanz → gehen, nach oben", () => {
  const q = new R3.Qualle3D(4, { ersterBesuch: 0 });
  const tg = taktgeber();
  let n = 0;
  while (q.phase !== "tanzen" && n++ < 600) q.schritt(DT, STILL, tg.weiter(DT));
  assert.equal(q.phase, "tanzen");
  const k = { schlag: 0, stille: 0 };
  let y0 = q.lage.y, tGehen = -1;
  for (let i = 0; i < 5 * 60; i++) {
    k.stille = i * DT;
    q.schritt(DT, k, tg.weiter(DT));
    if (q.phase === "gehen") { tGehen = k.stille; y0 = q.lage.y; break; }
  }
  assert.ok(tGehen > 4 - 2 * DT && tGehen <= 4.1, "geht nicht bei Stille > 4 s: " + tGehen);
  assert.ok(q.vy >= 2, "vy " + q.vy);
  for (let i = 0; i < 30 && q.phase === "gehen"; i++) q.schritt(DT, k, tg.weiter(DT));
  assert.ok(q.lage.y > y0 + 0.35, "nach oben: " + q.lage.y + " von " + y0);
});

test("Sichtrand in der Tiefe: liegt der Blick (kz) 2 hinter der Qualle, rückt sie in 2 s auf ≤ 1.1 vor ihn, ohne Sprung", () => {
  const q = new R3.Qualle3D(3, { ersterBesuch: 0 });
  const ein = eingabe({ kx: 0, ky: 0.8, kz: 0 });
  let n = 0;
  while (q.phase !== "tanzen" && n++ < 600) q.schritt(DT, STILL, ein);
  assert.equal(q.phase, "tanzen");
  ein.kz = q.lage.z + 2;
  let z = q.lage.z;
  for (let i = 0; i < 120; i++) {
    q.schritt(DT, STILL, ein);
    assert.ok(Math.abs(q.lage.z - z) <= 0.05, "Sprung in z");
    z = q.lage.z;
  }
  assert.ok(ein.kz - q.lage.z <= 1.1, `noch ${(ein.kz - q.lage.z).toFixed(2)} vor dem Blick`);
});

// --- Panorama: Pause als Angabe ---
function besuche(q, sek, jeBild) {
  const t = taktgeber(120);
  for (let i = 0, n = Math.round(sek / DT); i < n; i++) {
    q.schritt(DT, { schlag: 0, stille: 0 }, t.weiter(DT));
    if (jeBild) jeBild(i * DT);
  }
}
test("opt.pause: nach einem Abgang kommt die Qualle in 20…40 s Musik wieder; ohne Angabe 60…180 s", () => {
  for (const [opt, lo, hi] of [[{ ersterBesuch: 0, pause: [20, 40] }, 20, 40], [{ ersterBesuch: 0 }, 60, 180]]) {
    const q = new R3.Qualle3D(4, opt);
    let weg = -1, zurueck = -1, vorher = q.phase;
    besuche(q, 260, (t) => {
      if (weg < 0 && vorher === "gehen" && q.phase === "weg") weg = t;
      if (weg >= 0 && zurueck < 0 && vorher === "weg" && q.phase === "kommen") zurueck = t;
      vorher = q.phase;
    });
    assert.ok(weg > 0, "nie gegangen");
    assert.ok(zurueck > 0 && zurueck - weg >= lo - 0.1 && zurueck - weg <= hi + 0.1, `Pause ${(zurueck - weg).toFixed(1)} s statt ${lo}…${hi}`);
  }
});
