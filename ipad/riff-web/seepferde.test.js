// Tests für seepferde.js (Seepferdchen-Paar: hält sich an der Koralle fest, tanzt zur Musik, hakt die Schwänze ein).
// Aufruf: node --test ipad/riff-web/*.test.js
const test0 = require("node:test");
const assert = require("node:assert/strict");
const { festerZufall } = require("./testzufall.js");
const { SeepferdPaar } = require("./seepferde.js");
const R3 = Object.assign({}, require("./raum.js"), require("./raster.js"));

// Yuka würfelt mit Math.random: jeder Test mit eigenem, festem Zufall
const test = (name, fn) => test0(name, (...a) => { festerZufall(4); return fn(...a); });

const KORALLEN = [
  { x: -2.3, z: 1.4, h: 0.9 }, { x: -4.6, z: 0.7, h: 0.75 }, { x: 3.5, z: 1.2, h: 1.0 },
  { x: 4.6, z: 2.3, h: 0.85 }, { x: 1.6, z: 2.5, h: 0.7 }, { x: -1.3, z: 2.7, h: 0.65 },
];
const DT = 1 / 60;
const K = { pegel: 0.5, bass: 0.5, mitte: 0.4, hoehe: 0.3, schlag: 0, knall: false, bpm: 120, stille: 0 };

function buehne() {
  const p = new SeepferdPaar(7, KORALLEN);
  const ein = { taktAn: false, takt: 0, schlaege: 0, bpm: 0, musik: false, knall: false };
  let t = 0;
  const lauf = (sek, musik, jeBild) => {
    for (let i = 0, n = Math.round(sek / DT); i < n; i++) {
      t += DT;
      ein.musik = musik; ein.taktAn = musik; ein.bpm = musik ? 120 : 0;
      const b = t * 2; ein.schlaege = Math.floor(b) + 1; ein.takt = b - Math.floor(b);
      p.schritt(DT, K, ein);
      ein.knall = false;
      if (jeBild) jeBild(i);
    }
  };
  return { p, ein, lauf };
}

const abstand = (p) => { const a = p.tiere[0].lage, b = p.tiere[1].lage; return Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z); };
const zuHause = (l) => Math.hypot(l.x + 2.3, l.z - 1.4);

test("ohne Musik: beide halten an der Zuhause-Koralle (Abstand ≤ 0.3), schwanzRoll ≥ 0.9, bewegen sich trotzdem (Schaukeln > 0.02)", () => {
  const { p, lauf } = buehne();
  lauf(3, false);
  const yMin = [Infinity, Infinity], yMax = [-Infinity, -Infinity];
  lauf(10, false, () => {
    assert.equal(p.phase, "halten");
    p.tiere.forEach((t, i) => {
      assert.ok(zuHause(t.lage) <= 0.3, `Tier ${i} ${zuHause(t.lage).toFixed(2)} von der Koralle`);
      assert.ok(t.form.schwanzRoll >= 0.9);
      yMin[i] = Math.min(yMin[i], t.lage.y); yMax[i] = Math.max(yMax[i], t.lage.y);
    });
  });
  for (let i = 0; i < 2; i++) assert.ok(yMax[i] - yMin[i] > 0.02, `Tier ${i} schaukelt nicht`);
});

test("Musik 120 BPM: nach 6 s tanzen, Mittenabstand 0.35…0.9, beide aufrecht (|pitch| ≤ 0.3)", () => {
  const { p, lauf } = buehne();
  lauf(2, false);
  lauf(6, true);
  assert.equal(p.phase, "tanzen");
  const d = abstand(p);
  assert.ok(d >= 0.35 && d <= 0.9, "Mittenabstand " + d.toFixed(2));   // Ruling: größere Tiere, Tanzlänge 0.75
  for (const t of p.tiere) assert.ok(Math.abs(t.lage.pitch) <= 0.3);
});

test("Tanz bleibt in der Nähe: Paarmitte nie weiter als 2.3 von der Zuhause-Koralle (120 s)", () => {
  const { p, lauf } = buehne();
  lauf(120, true, () => {
    const a = p.tiere[0].lage, b = p.tiere[1].lage;
    const d = Math.hypot(0.5 * (a.x + b.x) + 2.3, 0.5 * (a.z + b.z) - 1.4);
    assert.ok(d <= 2.3, "Paarmitte " + d.toFixed(2));
  });
});

test("in 120 s Tanz mindestens einmal eingehakt (Mittenabstand ≤ 0.15 und schwanzRoll ≥ 0.7)", () => {
  const { p, lauf } = buehne();
  let mal = 0, vorher = false;
  lauf(120, true, () => {
    const jetzt = abstand(p) <= 0.15 && p.tiere[0].form.schwanzRoll >= 0.7 && p.tiere[1].form.schwanzRoll >= 0.7;
    if (jetzt && !vorher) mal++;
    vorher = jetzt;
  });
  assert.ok(mal >= 1, "nie eingehakt");
});

test("balz steigt mit Musik über 0.8, fällt ohne Musik unter 0.2", () => {
  const { p, lauf } = buehne();
  lauf(12, true);
  for (const t of p.tiere) assert.ok(t.form.balz > 0.8, "balz " + t.form.balz);
  lauf(12, false);
  for (const t of p.tiere) assert.ok(t.form.balz < 0.2, "balz " + t.form.balz);
});

test("Knall beim Einhaken: phase zurueck im selben Bild, Lage springt ≤ 0.1 je Bild, nach 5 s halten", () => {
  const { p, ein, lauf } = buehne();
  let gefunden = false;
  for (let s = 0; s < 240 && !gefunden; s++) { lauf(0.5, true); gefunden = p.eingehakt; }
  assert.ok(gefunden, "kein Einhaken gefunden");
  const alt = p.tiere.map((t) => ({ x: t.lage.x, y: t.lage.y, z: t.lage.z }));
  const pruefe = () => p.tiere.forEach((t, i) => {
    const q = alt[i], d = Math.hypot(t.lage.x - q.x, t.lage.y - q.y, t.lage.z - q.z);
    assert.ok(d <= 0.1, `Tier ${i} springt ${d.toFixed(3)}`);
    q.x = t.lage.x; q.y = t.lage.y; q.z = t.lage.z;
  });
  ein.knall = true;
  lauf(DT, false);
  assert.equal(p.phase, "zurueck");
  for (const t of p.tiere) assert.ok(t.form.schwanzRoll >= 0.5);
  pruefe();
  lauf(5, false, pruefe);
  assert.equal(p.phase, "halten");
});

test("zeichne malt ART_TIER-Zellen", () => {
  const { p, lauf } = buehne();
  lauf(1, false);
  const raster = new R3.Raster(142, 59), kamera = new R3.Kamera(142, 59);
  for (let i = 0; i < 300; i++) kamera.folge([-2.3, 1, 1.4], 0.1);
  p.zeichne(raster, kamera);
  let n = 0;
  for (let i = 0; i < raster.art.length; i++) if (raster.art[i] === R3.ART_TIER) n++;
  assert.ok(n > 20, "nur " + n);
});

test("Leistung: schritt unter 0.05 ms", () => {
  const { p, lauf } = buehne();
  lauf(10, true);
  const ein = { taktAn: true, takt: 0, schlaege: 1, bpm: 120, musik: true, knall: false };
  const t0 = process.hrtime.bigint();
  for (let i = 0; i < 6000; i++) { ein.takt = (i % 30) / 30; ein.schlaege = 1 + Math.floor(i / 30); p.schritt(DT, K, ein); }
  const ms = Number(process.hrtime.bigint() - t0) / 1e6 / 6000;
  assert.ok(ms < 0.05, ms + " ms");
});

test("Seepferdchen sind groß genug (Höhe ≥ 0.75)", () => {
  const p = new SeepferdPaar(7, KORALLEN);
  for (const t of p.tiere) assert.ok(t.groesse >= 0.75 - 1e-9, "groesse " + t.groesse);
});

test("zuhause wählbar: Paar an der Koralle (3.5, 1.2) hält sich dort fest", () => {
  const p = new SeepferdPaar(9, KORALLEN, 1, { x: 3.5, z: 1.2 });
  const ein = { taktAn: false, takt: 0, schlaege: 0, bpm: 0, musik: false, knall: false };
  for (let i = 0; i < 300; i++) p.schritt(DT, K, ein);
  for (const t of p.tiere) assert.ok(Math.hypot(t.lage.x - 3.5, t.lage.z - 1.2) <= 0.35, `x ${t.lage.x} z ${t.lage.z}`);
});

test("Knall auf dem langsamen Rückweg (nach Stille): Tempo 3×, schwanzRoll sofort ≥ 0.5, weiter zurueck", () => {
  const { p, ein, lauf } = buehne();
  lauf(2, false);
  lauf(8, true);
  assert.equal(p.phase, "tanzen");
  for (let i = 0; i < 600 && p.phase !== "zurueck"; i++) lauf(DT, false);
  assert.equal(p.phase, "zurueck");
  const langsam = p.bewegung.tiere[p.ids[0]].maxSpeed;
  for (const t of p.tiere) assert.ok(t.form.schwanzRoll < 0.5, "Schwanz schon eingerollt");
  ein.knall = true;
  lauf(DT, false);
  assert.equal(p.phase, "zurueck");
  for (const id of p.ids) assert.equal(p.bewegung.tiere[id].maxSpeed, 3 * langsam);
  for (const t of p.tiere) assert.ok(t.form.schwanzRoll >= 0.5, "schwanzRoll " + t.form.schwanzRoll);
  lauf(5, false);
  assert.equal(p.phase, "halten");
  assert.equal(p.bewegung.tiere[p.ids[0]].maxSpeed, langsam, "nach der Ankunft wieder normales Tempo");
});

test("Panorama-Welt: ein Paar an einer Koralle bei x 8.5 hält dort (im Einzelbild klemmte ±6)", () => {
  const { weltPanorama } = require("./welt.js");
  const p = new SeepferdPaar(7, [{ x: 8.5, z: 1.4, h: 0.9 }], 1, { x: 8.5, z: 1.4 }, weltPanorama(777, 103));
  const ein = { taktAn: false, takt: 0, schlaege: 0, bpm: 0, musik: false, knall: false };
  for (let i = 0; i < 300; i++) p.schritt(DT, K, ein);
  for (const t of p.tiere) assert.ok(Math.abs(t.lage.x - 8.5) <= 0.3, "x " + t.lage.x);
});

// --- Panorama: die Regie führt das Paar (Sammeln im Aufbau, Wirbel bei der Rückkehr) ---
function regieBuehne() {
  const { weltPanorama } = require("./welt.js");
  const MON = [{ x0: -9.3, x1: -2 }, { x0: -2, x1: 3.5 }, { x0: 3.5, x1: 9.3 }];
  const p = new SeepferdPaar(7, [{ x: 5, z: 1.4, h: 0.9 }], 1, { x: 5, z: 1.4 }, weltPanorama(777, 103));
  const reg = { abschnitt: "groove", rueckkehr: false, schnell: false, spannung: 0, wild: 0, blitz: 0, welleX: NaN, zeit: 0 };
  const ein = { taktAn: false, takt: 0, schlaege: 0, bpm: 0, musik: false, knall: false, regie: reg, monitore: MON };
  let t = 0;
  const lauf = (sek, musik, jeBild) => {
    for (let i = 0, n = Math.round(sek / DT); i < n; i++) {
      t += DT; reg.zeit = t;
      ein.musik = musik; ein.taktAn = musik; ein.bpm = musik ? 120 : 0;
      const b = t * 2; ein.schlaege = Math.floor(b) + 1; ein.takt = b - Math.floor(b);
      if (jeBild) jeBild(i, n);
      p.schritt(DT, K, ein);
      reg.rueckkehr = false;
    }
  };
  const zumPunkt = (tier) => Math.hypot(tier.lage.x - 6.4, tier.lage.y - 1.0, tier.lage.z - 0.5);   // Monitor 3.5…9.3, y 1.5 − 0.5
  return { p, reg, ein, lauf, zumPunkt };
}

test("Regie, Aufbau: beide ziehen zum Sammelpunkt ihres Monitors; Rückkehr: sie wirbeln auseinander und tanzen dann wieder", () => {
  const { p, reg, lauf, zumPunkt } = regieBuehne();
  lauf(10, true);
  assert.equal(p.phase, "tanzen");
  reg.abschnitt = "aufbau";
  lauf(8, false, (i, n) => { reg.spannung = Math.min(1, i / n); });
  assert.equal(p.phase, "sammeln");
  for (const t of p.tiere) assert.ok(zumPunkt(t) <= 1.0, "vom Sammelpunkt " + zumPunkt(t).toFixed(2));
  reg.abschnitt = "groove"; reg.spannung = 0; reg.rueckkehr = true; reg.wild = 1;
  lauf(1, true);
  assert.ok(abstand(p) >= 1.5, "Abstand 1 s nach der Rückkehr " + abstand(p).toFixed(2));
  for (const t of p.tiere) assert.ok(t.lage.y >= 0.3, "im Boden: y " + t.lage.y);
  reg.wild = 0.5;
  lauf(4, true);
  assert.equal(p.phase, "tanzen");
});

test("Regie: aus dem Halten an der Koralle sammeln sie sich ebenfalls; läuft der Aufbau ohne Rückkehr aus, geht es zurück zur Koralle", () => {
  const { p, reg, lauf, zumPunkt } = regieBuehne();
  lauf(2, false);
  assert.equal(p.phase, "halten");
  reg.abschnitt = "aufbau"; reg.spannung = 1;
  lauf(8, false);
  assert.equal(p.phase, "sammeln");
  for (const t of p.tiere) assert.ok(zumPunkt(t) <= 1.0, "vom Sammelpunkt " + zumPunkt(t).toFixed(2));
  reg.abschnitt = "groove"; reg.spannung = 0;
  lauf(DT, false);
  assert.equal(p.phase, "zurueck");
  lauf(12, false);
  assert.equal(p.phase, "halten");
  for (const t of p.tiere) assert.ok(Math.hypot(t.lage.x - 5, t.lage.z - 1.4) <= 0.5, "nicht an der Koralle: x " + t.lage.x);
});

test("Regie: ein Knall im Sammeln oder im Wirbel ist der Drop, kein Schreck", () => {
  const { p, reg, ein, lauf } = regieBuehne();
  lauf(10, true);
  reg.abschnitt = "aufbau"; reg.spannung = 1;
  lauf(3, false);
  ein.knall = true; lauf(DT, false); ein.knall = false;
  assert.equal(p.phase, "sammeln");
});

test("Regie, Welle: beide Seepferdchen leuchten auf, wenn die Front sie erreicht", () => {
  const { p, reg, lauf } = regieBuehne();
  lauf(5, false);
  const max = [0, 0];
  lauf(4, false, (i, n) => {
    reg.welleX = -9.3 + 18.6 * i / n;
    p.tiere.forEach((t, j) => { max[j] = Math.max(max[j], t.form.licht); });
  });
  max.forEach((m) => assert.ok(m >= 0.8, "licht " + m.toFixed(2)));
});

// --- Tanzen wie Menschen (Plan Tanzen, Task 3) ---
test("Tanz mit Musik: Schwanz rollt je Schlag ein (Spitze ≥ 0.6, Eins ≥ 0.75) und vor dem nächsten aus (takt > 0.85: ≤ 0.4), ohne zu schnappen (je Bild ≤ 0.2)", () => {
  const { p, ein, lauf } = buehne();
  lauf(10, true);
  const vor = p.tiere.map((t) => t.form.schwanzRoll), spitze = [0, 0];
  let schlaege = 0, eins = 0, aus = 0, nr = ein.schlaege;
  lauf(30, true, () => {
    const neu = ein.schlaege !== nr;
    p.tiere.forEach((t, i) => {
      const r = t.form.schwanzRoll;
      assert.ok(Math.abs(r - vor[i]) <= 0.2, "Sprung " + (r - vor[i]).toFixed(2)); vor[i] = r;
      if (p.phase !== "tanzen" || p.eingehakt) { spitze[i] = -1; return; }
      if (neu) spitze[i] = 0;
      if (ein.takt < 0.5 && spitze[i] >= 0) spitze[i] = Math.max(spitze[i], r);
      if (ein.takt > 0.5 && spitze[i] > 0) {
        schlaege++; assert.ok(spitze[i] >= 0.6, "Spitze " + spitze[i].toFixed(2));
        if ((ein.schlaege - 1) % 4 === 0) { eins++; assert.ok(spitze[i] >= 0.75, "Eins " + spitze[i].toFixed(2)); }
        spitze[i] = -1;
      }
      if (ein.takt > 0.85) { aus++; assert.ok(r <= 0.4, "vor dem Schlag " + r.toFixed(2)); }
    });
    nr = ein.schlaege;
  });
  assert.ok(schlaege > 50 && eins > 10 && aus > 50, `zu wenig Tanz: ${schlaege}/${eins}/${aus}`);
});

test("Takt reißt mitten im Schlag ab: Schwanz, Kopf und Zucken springen nicht", () => {
  const { p, ein, lauf } = buehne();
  lauf(15.235, true);
  assert.equal(p.phase, "tanzen");
  const vor = p.tiere.map((t) => ({ r: t.form.schwanzRoll, k: t.form.kopf, z: t.form.zucken }));
  lauf(1 / 60, false);
  p.tiere.forEach((t, i) => {
    assert.ok(Math.abs(t.form.schwanzRoll - vor[i].r) <= 0.2, "Schwanz " + vor[i].r.toFixed(2) + " → " + t.form.schwanzRoll.toFixed(2));
    assert.ok(Math.abs(t.form.kopf - vor[i].k) <= 0.05, "Kopf " + vor[i].k.toFixed(2) + " → " + t.form.kopf.toFixed(2));
    assert.ok(Math.abs(t.form.zucken - vor[i].z) <= 0.05, "zucken " + vor[i].z.toFixed(2) + " → " + t.form.zucken.toFixed(2));
  });
});

test("Tanz mit Musik: zucken folgt dem Takt, zuckStaerke ≥ 0.9, der Kopf wackelt abwechselnd", () => {
  const { p, ein, lauf } = buehne();
  lauf(10, true);
  let geprueft = 0, letzterSchlag = -1, letztesVz = 0, wechsel = 0, gleich = 0;
  lauf(20, true, () => {
    if (p.phase !== "tanzen") return;
    const f = p.tiere[0].form;
    assert.ok(Math.abs(f.zucken - ein.takt) < 1e-9, "zucken " + f.zucken + " takt " + ein.takt);
    assert.ok(f.zuckStaerke >= 0.9, "zuckStaerke " + f.zuckStaerke);
    if (ein.takt > 0.05 && ein.takt < 0.1 && ein.schlaege !== letzterSchlag) {
      letzterSchlag = ein.schlaege; geprueft++;
      assert.ok(Math.abs(f.kopf) >= 0.2, "kopf " + f.kopf);
      const vz = Math.sign(f.kopf);
      if (letztesVz) { if (vz !== letztesVz) wechsel++; else gleich++; }
      letztesVz = vz;
    }
  });
  assert.ok(geprueft > 20, "zu wenig Schläge " + geprueft);
  assert.ok(wechsel > 10 * gleich, `Kopf wechselt nicht je Schlag: ${wechsel} Wechsel, ${gleich} gleich`);
});

test("ohne Musik: nach 5 s zuckStaerke ≤ 0.05 und |kopf| ≤ 0.02", () => {
  const { p, lauf } = buehne();
  lauf(15, true);
  lauf(5, false);
  for (const t of p.tiere) {
    assert.ok(t.form.zuckStaerke <= 0.05, "zuckStaerke " + t.form.zuckStaerke);
    assert.ok(Math.abs(t.form.kopf) <= 0.02, "kopf " + t.form.kopf);
  }
});

test("Dichtewechsel im Tanz: zucken, zuckStaerke und kopf bleiben erhalten", () => {
  const { p, lauf } = buehne();
  lauf(12.1, true);
  const vor = p.tiere.map((t) => ({ zucken: t.form.zucken, zuckStaerke: t.form.zuckStaerke, kopf: t.form.kopf }));
  assert.ok(vor[0].zuckStaerke > 0.5, "tanzt nicht");
  p.neueDichte(0.5);
  p.tiere.forEach((t, i) => assert.deepEqual({ zucken: t.form.zucken, zuckStaerke: t.form.zuckStaerke, kopf: t.form.kopf }, vor[i]));
});
