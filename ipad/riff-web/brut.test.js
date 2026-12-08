// Tests für brut.js (Gelege der Clownfische, Schlüpfen, Jungfische, Auszug).
// Aufruf: node --test ipad/riff-web/*.test.js
const test = require("node:test");
const assert = require("node:assert/strict");
const { Brut } = require("./brut.js");
const { weltEinzel, weltPanorama } = require("./welt.js");
const R3 = Object.assign({}, require("./raum.js"), require("./raster.js"));

const DT = 1 / 60, D = 0.05;
const huegel = (x, z) => 0.234 * Math.sqrt(Math.max(0, 1 - (x / 0.715) ** 2 - (z / 0.52) ** 2));
const K = { pegel: 0.3, bass: 0.3, mitte: 0.3, hoehe: 0.3, schlag: 0, knall: false, bpm: 0, stille: 0 };

function buehne(opt = {}, welt = weltEinzel()) {
  const b = new Brut(31, welt, D, opt);
  const ein = { taktAn: false, takt: 0, bpm: 0, knall: false, laicht: 0, gelegt: 0,
    eltern: [{ x: -3, y: 1.5, z: 0.5 }, { x: 3, y: 1.5, z: 0.5 }], elternGroesse: [1.5, 0.9] };
  const lauf = (sek, jeBild) => {
    for (let i = 0, n = Math.round(sek / DT); i < n; i++) {
      b.schritt(DT, K, ein);
      ein.knall = false;
      if (jeBild && jeBild(i * DT) === true) return i * DT;
    }
    return sek;
  };
  // Eltern laichen: gelegt 0 → bis in `sek` Sekunden
  const lege = (bis = 1, sek = 2) => {
    ein.laicht = 1;
    for (let i = 0, n = Math.round(sek / DT); i <= n; i++) { ein.gelegt = bis * i / n; b.schritt(DT, K, ein); }
    ein.laicht = 0;
    b.schritt(DT, K, ein);
  };
  return { b, ein, lauf, lege, welt };
}

test("Uhr: erstes Laichen nach 20…30 s, vorher nicht", () => {
  for (const seed of [1, 2, 3]) {
    const b = new Brut(seed, weltEinzel(), D);
    let t = 0;
    while (!b.darfLaichen && t < 100) { b.schritt(DT, K, {}); t += DT; }
    assert.ok(t >= 20 - 0.1 && t <= 30 + 0.1, "bereit nach " + t);
    assert.equal(b.zustand, "leer");
    assert.equal(b.pflege, false);
  }
});

test("Platz liegt rechts neben der Anemone auf dem Sand, außerhalb von Hügel und Armen, mit Bahnrichtung", () => {
  for (const seed of [1, 2, 3, 4]) {
    const p = new Brut(seed, weltEinzel(), D).platz;
    assert.ok(p.x >= 1.07 && p.x <= 1.23 && p.y === 0 && p.z === -0.4, JSON.stringify(p));
    assert.equal(huegel(p.x, p.z), 0);
    assert.ok(Math.hypot(p.x, p.z) - 0.175 > 0.8, "Gelege unter den Armen");   // tiefe Arme reichen bis 0.79
    assert.ok(Math.hypot(p.x, p.z) < 1.35, "außerhalb des freien Rings der Besetzung");
    assert.ok(Math.abs(Math.hypot(p.dx, p.dz) - 1) < 1e-9 && p.dx > 0 && p.dz > 0);
  }
});

test("dringend: 45 s nach Ablauf der Uhr, nur solange leer und bereit", () => {
  const { b, ein, lauf } = buehne();
  const bereit = lauf(100, () => b.darfLaichen);
  assert.equal(b.dringend, false);
  const t = lauf(60, () => b.dringend);
  assert.ok(Math.abs(t - 45) < 0.2, "dringend nach " + t);
  ein.laicht = 1; ein.gelegt = 0.5; lauf(0.1);
  assert.equal(b.dringend, false);
  assert.ok(bereit > 0);
});

test("Eier folgen gelegt; danach Gelege mit Pflege, kein neues Laichen", () => {
  const { b, ein } = buehne({ schnell: 1000 });
  for (let i = 0; i < 30; i++) b.schritt(DT, K, ein);
  assert.equal(b.darfLaichen, true);
  ein.laicht = 1; ein.gelegt = 0.5; b.schritt(DT, K, ein);
  assert.equal(b.eierSichtbar, 20);
  assert.equal(b.darfLaichen, false);
  ein.gelegt = 1; b.schritt(DT, K, ein);
  assert.equal(b.eierSichtbar, 40);
  ein.laicht = 0; b.schritt(DT, K, ein);
  assert.equal(b.zustand, "gelege");
  assert.equal(b.pflege, true);
  assert.equal(b.darfLaichen, false);
});

test("Abbruch: mit Eiern bleibt ein kleines Gelege, ohne Eier läuft die Uhr 20…30 s neu", () => {
  const a = buehne();
  a.lege(0.4);
  assert.equal(a.b.zustand, "gelege");
  assert.equal(a.b.eierSichtbar, 16);
  const c = buehne();
  c.lege(0.02);
  assert.equal(c.b.zustand, "leer");
  assert.equal(c.b.eierSichtbar, 0);
  assert.equal(c.b.darfLaichen, false);
  const t = c.lauf(40, () => c.b.darfLaichen);
  assert.ok(t >= 20 - 0.1 && t <= 30 + 0.1, "neu nach " + t);
});

test("Reife 40…60 s, dann schlüpfen 6 Junge über 3…4 s, nie mehr; Eier verlöschen", () => {
  const { b, lauf, lege } = buehne();
  lege();
  let schlupf = 0, erstes = -1, letztes = -1, max = 0;
  lauf(200, (t) => {
    for (let i = 0; i < 6; i++) if (b.geschluepft[i]) { schlupf++; if (erstes < 0) erstes = t; letztes = t; }
    max = Math.max(max, b.junge);
    return b.zustand === "jung";
  });
  assert.equal(schlupf, 6);
  assert.equal(max, 6);
  assert.ok(erstes >= 40 - 0.1 && erstes <= 60 + 0.1, "Reife " + erstes);
  assert.ok(letztes - erstes <= 4 + 0.1, "Schlupf dauert " + (letztes - erstes));
  assert.equal(b.zustand, "jung");
  assert.equal(b.eierSichtbar, 0);
  assert.equal(b.pflege, false);
  assert.equal(b.darfLaichen, false);
});

test("Jungfische: klein, bleiben bei der Anemone, über den Spitzen, wachsen nach 50…70 s", () => {
  const { b, lauf, lege } = buehne();
  lege();
  lauf(200, () => b.zustand === "jung");
  for (let i = 0; i < 6; i++) assert.ok(Math.abs(b.fische[i].groesse - 0.22) < 1e-9);
  lauf(5);
  let weit = 0, tief = Infinity;
  lauf(40, () => {
    for (let i = 0; i < 6; i++) {
      const l = b.fische[i].lage;
      weit = Math.max(weit, Math.hypot(l.x, l.z + 0.3));
      if (Math.hypot(l.x, l.z) < 0.9) tief = Math.min(tief, l.y);
    }
  });
  assert.ok(weit < 2.2, "entfernt sich " + weit);
  assert.ok(tief > 0.78, "unter den Spitzen: " + tief);
  lauf(30);
  for (let i = 0; i < 6; i++) assert.ok(Math.abs(b.fische[i].groesse - 0.35) < 1e-9, "Junges " + i + " nicht gewachsen");
});

test("Knall: Junge sammeln sich über dem Hügel und kommen wieder hervor", () => {
  const { b, ein, lauf, lege } = buehne();
  lege();
  lauf(200, () => b.zustand === "jung");
  lauf(10);
  ein.knall = true;
  lauf(2.2);
  for (let i = 0; i < 6; i++) {
    const l = b.fische[i].lage;
    assert.ok(Math.hypot(l.x, l.z) < 0.7 && l.y < 0.78, "Junges " + i + " nicht im Versteck: " + l.x + " " + l.y + " " + l.z);
    assert.ok(l.y > huegel(l.x, l.z), "im Hügel");
  }
  lauf(6);
  let oben = 0;
  for (let i = 0; i < 6; i++) if (b.fische[i].lage.y > 0.78) oben++;
  assert.ok(oben >= 5, "wieder oben: " + oben);
});

test("Auszug: jedes Junge nach 100…140 s Lebenszeit, entfernt erst jenseits X_MAX + 3; danach leer und Uhr 60…120 s", () => {
  for (const welt of [weltEinzel(), weltPanorama(777, 103)]) {
    const { b, lauf, lege } = buehne({}, welt);
    lege();
    lauf(200, () => b.zustand === "jung");
    const vor = new Uint8Array(6), xVor = new Float64Array(6), seiten = [];
    let erster = -1, letzter = -1, fehler = "";
    const t = lauf(400, (tt) => {
      for (let i = 0; i < 6; i++) {
        if (vor[i] && !b.aktiv[i]) {
          if (erster < 0) erster = tt;
          letzter = tt;
          seiten.push(Math.sign(xVor[i]));
          if (Math.abs(xVor[i]) < welt.X_MAX + 3 - 0.1) fehler = "Junges " + i + " verschwand bei x " + xVor[i];
        }
        vor[i] = b.aktiv[i]; xVor[i] = b.fische[i].lage.x;
      }
      return b.zustand === "leer";
    });
    assert.equal(fehler, "");
    assert.equal(b.zustand, "leer");
    assert.equal(b.junge, 0);
    assert.ok(erster > 100, "erster fort nach " + erster);
    assert.ok(letzter < 140 + 15, "letzter fort nach " + letzter);
    assert.ok(letzter - erster > 5, "alle zugleich fort");
    assert.ok(seiten.includes(1) && seiten.includes(-1), "Seiten " + seiten.join());
    assert.ok(t < 400, "alle fort nach " + t);
    assert.equal(b.darfLaichen, false);
    const w = lauf(130, () => b.darfLaichen);
    assert.ok(w >= 60 - 0.1 && w <= 120 + 0.1, "Uhr " + w);
  }
});

test("opt.schnell teilt alle Zeiten", () => {
  const { b, ein, lauf } = buehne({ schnell: 20 });
  const folge = [];
  const t = lauf(60, () => {
    if (b.darfLaichen) { ein.laicht = 1; ein.gelegt = 1; } else ein.laicht = 0;
    if (folge[folge.length - 1] !== b.zustand) folge.push(b.zustand);
    return folge.length >= 4;
  });
  assert.deepEqual(folge, ["leer", "gelege", "jung", "leer"]);
  assert.ok(t < 45, "Durchlauf " + t);
});

test("Math.random wird weder im Konstruktor noch im Schritt verbraucht (eigene Quelle für Yuka)", () => {
  const orig = Math.random;
  let n = 0;
  Math.random = () => { n++; return orig(); };
  try {
    const { b, lauf, lege } = buehne({ schnell: 20 });
    lege();
    lauf(30);
    b.neueDichte(0.08);
    lauf(5);
    assert.ok(b.junge >= 0);
  } finally { Math.random = orig; }
  assert.equal(n, 0);
});

test("gleicher Seed, gleicher Verlauf", () => {
  const lagen = () => {
    const { b, lauf, lege } = buehne({ schnell: 10 });
    lege();
    lauf(25);
    return b.fische.map((f) => [f.lage.x, f.lage.y, f.lage.z]);
  };
  assert.deepEqual(lagen(), lagen());
});

test("neueDichte mitten im Leben: Lagen, Stufen und Zahl bleiben", () => {
  const { b, lauf, lege } = buehne({ schnell: 10 });
  lege();
  lauf(200, () => b.zustand === "jung");
  lauf(8);
  const vor = b.fische.map((f) => [f.lage.x, f.lage.y, f.lage.z, f.groesse]), junge = b.junge;
  b.neueDichte(0.1);
  assert.deepEqual(b.fische.map((f) => [f.lage.x, f.lage.y, f.lage.z, f.groesse]), vor);
  assert.equal(b.junge, junge);
  lauf(1);
});

test("zeichne: Gelege setzt Zellen am Platz, Jungfische werden gemalt, Puffer bleiben dieselben", () => {
  const { b, lauf, lege } = buehne({ schnell: 10 });
  const kam = new R3.Kamera(142, 59), r = new R3.Raster(142, 59);
  kam.zoom = 0.8;   // wie die Szene (SZENE_ZOOM): der Platz vorn auf dem Sand liegt dann im Bild
  const zellen = () => { let n = 0; for (let i = 0; i < r.zeichen.length; i++) if (r.zeichen[i] !== 0) n++; return n; };
  r.leeren(); b.zeichne(r, kam, 0);
  assert.equal(zellen(), 0, "leer malt nichts");
  lege();
  const puffer = [b.eiW, b.eiSx, b.eiSy, b.eiTz, b.fische];
  r.leeren(); b.zeichne(r, kam, 1);
  const eier = zellen();
  assert.ok(eier >= 4, "Eier-Zellen " + eier);
  lauf(200, () => b.zustand === "jung");
  lauf(3);
  r.leeren(); b.zeichne(r, kam, 2);
  assert.ok(zellen() >= 12, "Jungfisch-Zellen " + zellen());
  assert.deepEqual([b.eiW, b.eiSx, b.eiSy, b.eiTz, b.fische].map((p, i) => p === puffer[i]), [true, true, true, true, true]);
});

test("Jungfische weichen den Eltern aus", () => {
  const { b, ein, lauf, lege } = buehne();
  lege();
  lauf(200, () => b.zustand === "jung");
  ein.eltern[0].x = 0; ein.eltern[0].y = 1.25; ein.eltern[0].z = -0.3;   // der große mitten in der Kinderstube
  lauf(4);
  let innen = 0, bilder = 0;
  lauf(10, () => {
    bilder++;
    for (let i = 0; i < 6; i++) {
      const l = b.fische[i].lage;
      if (Math.hypot(l.x, l.y - 1.25, l.z + 0.3) < 0.45) innen++;
    }
  });
  assert.ok(innen / (6 * bilder) < 0.05, "im Elternfisch: " + innen / (6 * bilder));
});

// ---------- Fisch-Börse: Junge erben, zwei bleiben und werden reif ----------

// Bühne mit Börse im Schnellgang (alle Zeiten durch 10), bis alle sechs geschlüpft sind.
function boerse(vorSchlupf) {
  const s = buehne({ schnell: 10, boerse: true });
  s.lauf(4, () => s.b.darfLaichen);
  s.lege();
  if (vorSchlupf) vorSchlupf(s.b);
  s.lauf(10, () => s.b.zustand === "jung");
  assert.equal(s.b.zustand, "jung");
  return s;
}

test("Börse: vier Junge ziehen aus, die Plätze 0 und 1 bleiben", () => {
  const { b, lauf } = boerse();
  assert.deepEqual(Array.from(b.bleibt), [1, 1, 0, 0, 0, 0]);
  lauf(27);                // 10…14 s im Riff, dann der Weg bis zum Rand
  assert.deepEqual(Array.from(b.aktiv), [1, 1, 0, 0, 0, 0]);
  assert.equal(b.junge, 2);
  assert.equal(b.zieht[0] + b.zieht[1], 0);
});

test("Börse: die Bleibenden werden nach 300 s reif, je ein Bild lang gemeldet; ohne Aufnahme ziehen sie dann aus", () => {
  const { b, lauf } = boerse();
  const bei = [-1, -1], bilder = [0, 0];
  const start = [b.alter[0], b.alter[1]];
  const dauer = lauf(60, (t) => {
    for (let i = 0; i < 2; i++) if (b.reif[i]) { bilder[i]++; if (bei[i] < 0) bei[i] = t + start[i]; }
    for (let i = 2; i < 6; i++) assert.equal(b.reif[i], 0);
    return b.zustand === "leer";
  });
  assert.deepEqual(bilder, [1, 1]);
  for (const t of bei) assert.ok(t > 29.5 && t < 30.5, "reif nach " + t);
  assert.ok(dauer < 60, "die Brut wird wieder leer");
  assert.equal(b.junge, 0);
});

test("Börse: nimmt die Szene ein reifes Junges auf (entferne), ist es sofort aus dem Vorrat und bleibt an seiner Lage stehen", () => {
  const { b, lauf } = boerse();
  let lage = null;
  lauf(40, () => { if (b.reif[0] && !lage) { lage = Object.assign({}, b.fische[0].lage); b.entferne(0); } return !!lage; });
  assert.ok(lage && Math.abs(lage.x) < 3 && lage.y > 0.3);
  assert.equal(b.aktiv[0], 0);
  lauf(1);
  assert.deepEqual(Object.assign({}, b.fische[0].lage), lage);
});

test("Börse: setzeErbgut baut die Körper des Platzes mit diesem Erbgut", () => {
  const ohne = { laenge: 1, dicke: 1, streifen: 0, streifenBreite: 1, farbe: 0.95, flosse: 1 };
  const { b } = boerse((brut) => brut.setzeErbgut(0, ohne));
  assert.equal(b.fische[0].palette, "koralle");
  assert.equal(b.fische[1].palette, null);
  const weiss = (f) => { let n = 0; for (let i = 0; i < f.punktzahl; i++) if (f.typ[i] === 0 && f.band[i] === 1) n++; return n; };
  assert.equal(weiss(b.koerper[0][0]) + weiss(b.koerper[1][0]), 0);
  assert.ok(weiss(b.koerper[1][1]) > 0);
  b.neueDichte(0.03);
  assert.equal(b.fische[0].palette, "koralle");
  assert.ok(Math.abs(b.koerper[0][0].groesse - 0.22) < 1e-9 && Math.abs(b.koerper[1][0].groesse - 0.35) < 1e-9);
});

test("Börse: entferne nimmt ein Junges sofort aus dem Vorrat", () => {
  const { b, lauf } = boerse();
  b.entferne(3);
  assert.equal(b.aktiv[3], 0); assert.equal(b.junge, 5);
  lauf(1);
  assert.equal(b.junge, 5);
});

test("ohne Börse bleibt die Brut wie bisher: alle sechs ziehen aus, niemand wird reif", () => {
  const s = buehne({ schnell: 10 });
  s.lauf(4, () => s.b.darfLaichen);
  s.lege();
  s.lauf(10, () => s.b.zustand === "jung");
  let reif = 0;
  const dauer = s.lauf(25, () => { for (let i = 0; i < 6; i++) reif += s.b.reif ? s.b.reif[i] : 0; return s.b.zustand === "leer"; });
  assert.ok(dauer < 25);
  assert.equal(reif, 0);
});
