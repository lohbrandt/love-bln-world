// Tests für tanz.js (Paartanz: Figuren im Takt, gespiegelt zur gemeinsamen Mitte).
// Aufruf: node --test ipad/riff-web/*.test.js
const test = require("node:test");
const assert = require("node:assert/strict");
const { Paartanz, FIGUREN } = require("./tanz.js");

const DT = 1 / 60, L = 1.5;

// Taktraster wie szene3d: schlaege zählt beim Schlag hoch, takt läuft 0…1 je Schlag.
function taktgeber(bpm = 120) {
  const ein = { taktAn: true, takt: 0, schlaege: 1, bpm };
  let zeit = 0;
  return {
    ein,
    weiter(dt) {
      zeit += dt;
      const s = zeit * ein.bpm / 60;
      ein.schlaege = Math.floor(s) + 1; ein.takt = s - Math.floor(s);
      return ein;
    },
  };
}
const MITTE = { x: 0.5, y: 1.4, z: 0.3, vx: 0, vy: 0, vz: 0 };

function abstand(p) { return Math.hypot(p.soll[0] - p.soll[3], p.soll[1] - p.soll[4], p.soll[2] - p.soll[5]); }

test("FIGUREN", () => {
  assert.deepEqual(FIGUREN, ["kreisen", "seite", "vorzurueck", "spirale", "trennen"]);
});

test("Figurwechsel nur auf der Eins (120 BPM, 60 s)", () => {
  const p = new Paartanz(3, { laenge: L }), tg = taktgeber();
  let figur = p.figur, wechsel = 0;
  for (let i = 0; i < 3600; i++) {
    p.schritt(DT, tg.weiter(DT), MITTE, 1);
    if (p.figur !== figur) {
      wechsel++; figur = p.figur;
      assert.equal((tg.ein.schlaege - 1) % 4, 0, "Wechsel bei Schlag " + tg.ein.schlaege);
    }
  }
  assert.ok(wechsel >= 4, "Wechsel " + wechsel);
});

test("in 60 s mindestens 4 verschiedene Figuren", () => {
  const p = new Paartanz(5, { laenge: L }), tg = taktgeber(), gesehen = new Set();
  for (let i = 0; i < 3600; i++) { p.schritt(DT, tg.weiter(DT), MITTE, 1); gesehen.add(p.figur); }
  assert.ok(gesehen.size >= 4, [...gesehen].join(","));
});

test("gespiegelt: soll0 + soll1 = 2·mitte in x und z (± 1e-9) in allen Figuren", () => {
  const p = new Paartanz(7, { laenge: L }), tg = taktgeber(), gesehen = new Set();
  for (let i = 0; i < 3600; i++) {
    p.schritt(DT, tg.weiter(DT), MITTE, 1);
    gesehen.add(p.figur);
    assert.ok(Math.abs(p.soll[0] + p.soll[3] - 2 * MITTE.x) < 1e-9);
    assert.ok(Math.abs(p.soll[2] + p.soll[5] - 2 * MITTE.z) < 1e-9);
  }
  assert.ok(gesehen.size >= 4);
});

test("Abstand: außer in trennen 0.5…1.2·laenge", () => {
  const p = new Paartanz(9, { laenge: L }), tg = taktgeber();
  let min = Infinity, max = 0;
  for (let i = 0; i < 3600; i++) {
    p.schritt(DT, tg.weiter(DT), MITTE, 1);
    if (p.figur === "trennen" || p.vorher === "trennen") continue;
    const d = abstand(p); min = Math.min(min, d); max = Math.max(max, d);
  }
  assert.ok(min >= 0.5 * L - 1e-9 && max <= 1.2 * L + 1e-9, min + " … " + max);
});

test("Übergang ohne Sprung: Soll ändert sich je Bild ≤ 0.05 (60 Hz, 180 BPM)", () => {
  const p = new Paartanz(11, { laenge: L }), tg = taktgeber(180), alt = new Float64Array(6);
  p.schritt(DT, tg.weiter(DT), MITTE, 1); alt.set(p.soll);
  for (let i = 0; i < 3600; i++) {
    p.schritt(DT, tg.weiter(DT), MITTE, 1);
    for (let k = 0; k < 6; k += 3) {
      const d = Math.hypot(p.soll[k] - alt[k], p.soll[k + 1] - alt[k + 1], p.soll[k + 2] - alt[k + 2]);
      assert.ok(d <= 0.05, "Sprung " + d + " in " + p.figur);
    }
    alt.set(p.soll);
  }
});

test("Takt reißt ab (taktAn false, bpm 0) mitten in einer Figur: kein Sprung, Figur läuft nach Zeit weiter", () => {
  const p = new Paartanz(13, { laenge: L }), tg = taktgeber(), alt = new Float64Array(6);
  for (let i = 0; i < 600; i++) p.schritt(DT, tg.weiter(DT), MITTE, 1);
  alt.set(p.soll);
  const ohne = { taktAn: false, takt: 0, schlaege: tg.ein.schlaege, bpm: 0 };
  const figuren = new Set();
  for (let i = 0; i < 1800; i++) {
    p.schritt(DT, ohne, MITTE, 1);
    figuren.add(p.figur);
    for (let k = 0; k < 6; k += 3) {
      const d = Math.hypot(p.soll[k] - alt[k], p.soll[k + 1] - alt[k + 1], p.soll[k + 2] - alt[k + 2]);
      assert.ok(d <= 0.05, "Sprung " + d);
    }
    alt.set(p.soll);
  }
  assert.ok(figuren.size >= 2, "ohne Takt keine neue Figur");
});

test("aufrecht: |yaw − Blick zueinander| ≤ 0.6, Spirale höchstens 0.4 hoch", () => {
  const p = new Paartanz(15, { laenge: 0.5, tempo: 0.5, aufrecht: true }), tg = taktgeber();
  const winkel = (a) => Math.atan2(Math.sin(a), Math.cos(a));
  for (let i = 0; i < 3600; i++) {
    p.schritt(DT, tg.weiter(DT), MITTE, 1);
    const s = p.soll;
    const zu0 = Math.atan2(-(s[5] - s[2]), s[3] - s[0]), zu1 = Math.atan2(-(s[2] - s[5]), s[0] - s[3]);
    assert.ok(Math.abs(winkel(p.yaw[0] - zu0)) <= 0.6 + 1e-9, "yaw0");
    assert.ok(Math.abs(winkel(p.yaw[1] - zu1)) <= 0.6 + 1e-9, "yaw1");
    assert.ok(s[1] - MITTE.y <= 0.4 + 1e-9);
  }
});

test("sollV passt zur Bewegung der Soll-Lage", () => {
  const p = new Paartanz(17, { laenge: L }), tg = taktgeber(), alt = new Float64Array(6);
  p.schritt(DT, tg.weiter(DT), MITTE, 1); alt.set(p.soll);
  for (let i = 0; i < 600; i++) {
    p.schritt(DT, tg.weiter(DT), MITTE, 1);
    assert.ok(Math.abs((p.soll[0] - alt[0]) / DT - p.sollV[0]) < 1e-6);
    alt.set(p.soll);
  }
});

test("schritt legt nichts an", () => {
  const p = new Paartanz(19, { laenge: L }), tg = taktgeber();
  const puffer = { soll: p.soll, sollV: p.sollV, yaw: p.yaw };
  for (let i = 0; i < 600; i++) p.schritt(DT, tg.weiter(DT), MITTE, 1);
  for (const [k, v] of Object.entries(puffer)) assert.equal(p[k], v, k);
  const t0 = process.hrtime.bigint();
  for (let i = 0; i < 6000; i++) p.schritt(DT, tg.weiter(DT), MITTE, 1);
  const ms = Number(process.hrtime.bigint() - t0) / 1e6 / 6000;
  assert.ok(ms < 0.01, ms + " ms");
});

test("ohne Takt dauert jede Figur ihre N Sekunden: trennen wird nicht nach 4 s abgeschnitten", () => {
  const p = new Paartanz(13, { laenge: L }), ohne = { taktAn: false, takt: 0, schlaege: 0, bpm: 0 };
  let figur = p.figur, dauer = p.dauer[0], seit = 0, trennen = 0;
  for (let i = 0; i < 400 * 60; i++) {
    p.schritt(DT, ohne, MITTE, 1);
    seit += DT;
    if (p.figur !== figur) {
      assert.ok(Math.abs(seit - dauer) <= 2 * DT, `${figur}: ${seit.toFixed(2)} s statt ${dauer} s`);
      if (figur === "trennen") { trennen++; assert.equal(dauer, 8); }
      figur = p.figur; dauer = p.dauer[0]; seit = 0;
    }
  }
  assert.ok(trennen >= 2, "trennen kam nicht vor");
});

test("seite: beide schauen in Richtung θ (yaw = −θ), auch wenn die Mitte in eine andere Richtung treibt", () => {
  const p = new Paartanz(3, { laenge: L }), tg = taktgeber();
  const mitte = { x: 0, y: 1.4, z: 0, vx: 0, vy: 0, vz: 0 };
  const diff = (a) => Math.abs(Math.atan2(Math.sin(a), Math.cos(a)));
  let bilder = 0;
  for (let i = 0; i < 300 * 60; i++) {
    const w = 0.05 * i * DT;   // Mitte treibt mit 0.5/s, die Richtung dreht langsam
    mitte.vx = 0.5 * Math.cos(w); mitte.vz = 0.5 * Math.sin(w);
    mitte.x += mitte.vx * DT; mitte.z += mitte.vz * DT;
    p.schritt(DT, tg.weiter(DT), mitte, 1);
    if (p.figur !== "seite" || p.vorher !== "") continue;
    bilder++;
    for (let k = 0; k < 2; k++) assert.ok(diff(p.yaw[k] + p.theta[0]) < 1e-6, `Tier ${k}: yaw ${p.yaw[k]} statt ${-p.theta[0]}`);
  }
  assert.ok(bilder > 200, "seite kam kaum vor: " + bilder);
});
