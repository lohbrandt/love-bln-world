// Tests für begegnung.js (Antanzen und Kuscheln als Paar-Abläufe der beiden Clownfische).
// Aufruf: node --test ipad/riff-web/*.test.js
const test = require("node:test");
const assert = require("node:assert/strict");
const { Fisch3D } = require("./fisch3d.js");
const { Begegnung } = require("./begegnung.js");

const DT = 1 / 60;
const GROSS = 1.5, KLEIN = 0.9;
const NAH = 1.3, FERN = 2.1;
const KONTAKT = 0.136 * (GROSS + KLEIN) + 0.02;   // Mittenversatz beim Schmiegen (Wiegen-Mitte)
const V_FUEHRE = 1.2;

function paar(x0 = -1.5, x1 = 1.5, y = 1.5, z = 0.5) {
  const a = new Fisch3D(GROSS, 1, 0.2), b = new Fisch3D(KLEIN, 2, 0.2);
  a.lage.x = x0; a.lage.y = y; a.lage.z = z;
  b.lage.x = x1; b.lage.y = y; b.lage.z = z; b.lage.yaw = Math.PI;
  return [a, b];
}

function ein(werte = {}) {
  return Object.assign({ stimmung: "normal", zustand: "erkunden", schlag: false, flucht: false }, werte);
}

// Bewegt jede Lage mit höchstens 1.2 Einheiten/s auf b.ziel zu, setzt yaw auf b.yaw wenn hatYaw.
function fuehre(b, fische, sek, e, jeBild) {
  const n = Math.round(sek / DT);
  for (let k = 0; k < n; k++) {
    b.schritt(DT, e, fische);
    for (let i = 0; i < 2; i++) {
      const l = fische[i].lage, j = 3 * i;
      const dx = b.ziel[j] - l.x, dy = b.ziel[j + 1] - l.y, dz = b.ziel[j + 2] - l.z;
      const d = Math.hypot(dx, dy, dz), s = d > V_FUEHRE * DT ? V_FUEHRE * DT / d : 1;
      l.x += dx * s; l.y += dy * s; l.z += dz * s;
      if (b.hatYaw[i]) l.yaw = b.yaw[i];
    }
    if (jeBild && jeBild(b, k * DT) === true) return k * DT;
  }
  return sek;
}

const nase = (f) => [f.lage.x + 0.5 * f.groesse * Math.cos(f.lage.yaw), f.lage.y, f.lage.z - 0.5 * f.groesse * Math.sin(f.lage.yaw)];
const nasenAbstand = (f) => { const a = nase(f[0]), c = nase(f[1]); return Math.hypot(a[0] - c[0], a[1] - c[1], a[2] - c[2]); };
const mitten = (f) => Math.hypot(f[0].lage.x - f[1].lage.x, f[0].lage.y - f[1].lage.y, f[0].lage.z - f[1].lage.z);
const zielAbstand = (b) => Math.hypot(b.ziel[0] - b.ziel[3], b.ziel[1] - b.ziel[4], b.ziel[2] - b.ziel[5]);

// Ein ganzer Kuschelablauf: Phasenfolge und Dauer je Phase.
function kuschelLauf(seed, fische = paar()) {
  const b = new Begegnung(seed), e = ein({ stimmung: "ruhig", zustand: "erkunden" });
  const folge = [], dauer = {};
  let ende = -1;
  fuehre(b, fische, 25, e, (bb, t) => {
    const p = bb.modus === "kuscheln" ? bb.phase : bb.modus;
    if (folge[folge.length - 1] !== p) folge.push(p);
    dauer[p] = (dauer[p] || 0) + DT;
    if (folge.length > 1 && bb.modus === "keine") { ende = t; return true; }
  });
  return { b, folge, dauer, ende };
}

test("Höhepunkt im Tanz startet keine Begegnung mehr (Antanzen geht im Paartanz auf)", () => {
  const f = paar(), b = new Begegnung(31);
  const e = ein({ stimmung: "hoehepunkt", zustand: "tanzen" });
  fuehre(b, f, 120, e, () => { e.schlag = !e.schlag; });
  assert.equal(b.modus, "keine");
  assert.equal(b.aktiv, false);
});

test("Kuscheln: annaehern → kuss → schmiegen → loesen → keine in ≤ 20 s", () => {
  const { b, folge, ende } = kuschelLauf(7);
  assert.deepEqual(folge, ["annaehern", "kuss", "schmiegen", "loesen", "keine"]);
  assert.ok(ende > 0 && ende <= 20, String(ende));
  assert.ok(b.pause > 14.5 && b.pause <= 15, String(b.pause));
  assert.equal(b.ausweichenAus, false);
});

test("Kuss: Nasen ≤ 0.1, Blicke gegenüber; Schmiegen: parallel (|Δyaw| < 0.2), Mittenabstand ≥ 0.9·KONTAKT", () => {
  const f = paar(), b = new Begegnung(8), e = ein({ stimmung: "ruhig", zustand: "tanzen" });
  let kuesse = 0, schmiegen = 0, minNase = Infinity;
  fuehre(b, f, 20, e, (bb) => {
    if (bb.modus !== "keine") assert.equal(bb.ausweichenAus, true);
    if (bb.phase === "kuss") {
      kuesse++;
      const n = nasenAbstand(f);
      minNase = Math.min(minNase, n);
      assert.ok(n <= 0.1, `Nasen ${n}`);
      assert.ok(Math.cos(f[0].lage.yaw - f[1].lage.yaw) < -0.9);
      assert.ok(mitten(f) >= 0.5 * (GROSS + KLEIN) - 0.01, `Mitten ${mitten(f)}`);
    }
    if (bb.phase === "schmiegen") {
      schmiegen++;
      const d = Math.atan2(Math.sin(f[0].lage.yaw - f[1].lage.yaw), Math.cos(f[0].lage.yaw - f[1].lage.yaw));
      assert.ok(Math.abs(d) < 0.2, `Δyaw ${d}`);
      assert.ok(mitten(f) >= 0.9 * KONTAKT, `Mitten ${mitten(f)}`);
    }
  });
  assert.ok(kuesse > 0 && schmiegen > 0, `${kuesse} ${schmiegen}`);
  assert.ok(minNase <= 0.06, String(minNase));
});

test("Schmiegen: Seite an Seite (Mitten ≤ 1.5·KONTAKT) und gemeinsames Gleiten", () => {
  const f = paar(), b = new Begegnung(9), e = ein({ stimmung: "ruhig" });
  let nebeneinander = 0, start = null, ende = null;
  fuehre(b, f, 20, e, (bb) => {
    if (bb.phase !== "schmiegen") return;
    if (mitten(f) <= 1.5 * KONTAKT) {
      nebeneinander++;
      const m = [(f[0].lage.x + f[1].lage.x) / 2, (f[0].lage.z + f[1].lage.z) / 2];
      if (!start) start = m;
      ende = m;
    }
  });
  assert.ok(nebeneinander * DT >= 2, String(nebeneinander * DT));
  assert.ok(Math.hypot(ende[0] - start[0], ende[1] - start[1]) > 0.2);
});

test("Weit auseinander (x −5/+5): Kuss oder sauberer Abbruch nach der Frist (2/3·10 / 0.8 + 3 s)", () => {
  const frist = (2 / 3) * 10 / 0.8 + 3;
  for (const v of [V_FUEHRE, 0.5]) {
    const f = paar(-5, 5), b = new Begegnung(10), e = ein({ stimmung: "ruhig" });
    const folge = [];
    let t0 = -1, tLoesen = -1;
    const fuehreV = (bb, t) => {
      if (bb.modus === "kuscheln" && t0 < 0) t0 = t;
      if (bb.phase === "loesen" && tLoesen < 0) tLoesen = t;
      if (folge[folge.length - 1] !== bb.phase) folge.push(bb.phase);
      if (folge.length > 1 && bb.modus === "keine") return true;
    };
    // langsamer Fisch: eigene Schleife mit Geschwindigkeit v
    for (let k = 0; k < 25 / DT; k++) {
      b.schritt(DT, e, f);
      for (let i = 0; i < 2; i++) {
        const l = f[i].lage, j = 3 * i;
        const dx = b.ziel[j] - l.x, dy = b.ziel[j + 1] - l.y, dz = b.ziel[j + 2] - l.z;
        const d = Math.hypot(dx, dy, dz), s = d > v * DT ? v * DT / d : 1;
        l.x += dx * s; l.y += dy * s; l.z += dz * s;
        if (b.hatYaw[i]) l.yaw = b.yaw[i];
      }
      if (fuehreV(b, k * DT)) break;
    }
    assert.equal(b.modus, "keine", `v ${v}: ${folge}`);
    assert.equal(b.ausweichenAus, false);
    assert.equal(folge[0], "annaehern");
    if (folge[1] === "loesen") assert.ok(Math.abs(tLoesen - t0 - frist) <= 0.1, `v ${v}: ${tLoesen - t0}`);
    else assert.equal(folge[1], "kuss", `v ${v}: ${folge}`);
    if (v < 1) assert.equal(folge[1], "loesen");
  }
});

test("Treffpunkt über der Anemone wird geklemmt", () => {
  for (const [x0, x1, y] of [[-0.3, 0.3, 0.8], [0.3, -0.3, 0.9], [5.5, 5.9, 2.3], [-5.9, -5.2, 1.0]]) {
    for (const art of ["ruhig"]) {   // Ruling Riff lebendig: Antanzen (hoehepunkt) entfällt
      const f = paar(x0, x1, y), b = new Begegnung(11);
      b.schritt(DT, ein({ stimmung: art, zustand: "tanzen" }), f);
      assert.ok(b.aktiv, art);
      for (let i = 0; i < 2; i++) {
        assert.ok(b.ziel[3 * i + 1] >= 1.2, `${art} y ${b.ziel[3 * i + 1]}`);
        assert.ok(b.ziel[3 * i + 2] >= -1 && b.ziel[3 * i + 2] <= 2);
      }
      const mitteX = (b.ziel[0] + b.ziel[3]) / 2;
      assert.ok(Math.abs(mitteX) <= 3 + 0.5, `${art} x ${mitteX}`);
      // der Treffpunkt (Nasenmitte) selbst liegt in |x| ≤ 3
      const n0 = b.ziel[0] + 0.5 * GROSS * Math.cos(b.yaw[0]), n1 = b.ziel[3] + 0.5 * KLEIN * Math.cos(b.yaw[1]);
      assert.ok(Math.abs((n0 + n1) / 2) <= 3 + 1e-9, `${art} Treffpunkt ${(n0 + n1) / 2}`);
    }
  }
});

test("Treffpunkt: der große Fisch legt ein Drittel des Wegs zurück", () => {
  const f = paar(-1.5, 1.5), b = new Begegnung(12);
  b.schritt(DT, ein({ stimmung: "ruhig" }), f);
  const n0 = b.ziel[0] + 0.5 * GROSS * Math.cos(b.yaw[0]), n1 = b.ziel[3] + 0.5 * KLEIN * Math.cos(b.yaw[1]);
  assert.ok(Math.abs((n0 + n1) / 2 - (-0.5)) < 1e-9, String((n0 + n1) / 2));
});

test("60 s ruhig → höchstens 3 Kuschelabläufe", () => {
  const f = paar(), b = new Begegnung(13), e = ein({ stimmung: "ruhig" });
  let ablaeufe = 0, vorher = "keine";
  fuehre(b, f, 60, e, (bb) => {
    if (bb.modus === "kuscheln" && vorher !== "kuscheln") ablaeufe++;
    vorher = bb.modus;
  });
  assert.ok(ablaeufe >= 1 && ablaeufe <= 3, String(ablaeufe));
});

test("Kuscheln: Stimmung kippt beim Annähern → loesen; beim Schmiegen erst Phase zu Ende", () => {
  const f = paar(-4, 4), b = new Begegnung(14), e = ein({ stimmung: "ruhig" });
  fuehre(b, f, 0.5, e);
  assert.equal(b.phase, "annaehern");
  e.stimmung = "normal";
  fuehre(b, f, DT, e);
  assert.equal(b.phase, "loesen");

  const g = paar(), c = new Begegnung(15), e2 = ein({ stimmung: "ruhig" });
  fuehre(c, g, 20, e2, (bb) => bb.phase === "schmiegen");
  assert.equal(c.phase, "schmiegen");
  e2.stimmung = "hoehepunkt";
  fuehre(c, g, 0.3, e2);
  assert.equal(c.phase, "schmiegen");
  const folge = [];
  fuehre(c, g, 12, e2, (bb) => { if (folge[folge.length - 1] !== bb.phase) folge.push(bb.phase); });
  assert.deepEqual(folge.slice(0, 3), ["schmiegen", "loesen", ""]);
});

test("flucht bricht sofort ab", () => {
  for (const [art, zustand] of [["ruhig", "erkunden"], ["ruhig", "tanzen"]]) {   // Ruling Riff lebendig: kein Antanzen mehr
    const f = paar(), b = new Begegnung(16), e = ein({ stimmung: art, zustand });
    fuehre(b, f, 2, e);
    assert.ok(b.aktiv);
    e.flucht = true;
    b.schritt(DT, e, f);
    assert.equal(b.modus, "keine");
    assert.equal(b.phase, "");
    assert.equal(b.aktiv, false);
    assert.equal(b.ausweichenAus, false);
    assert.equal(b.hatYaw[0] + b.hatYaw[1], 0);
    fuehre(b, f, 3, e);
    assert.equal(b.aktiv, false);
  }
});

test("Streuung: andere Saat → andere Kuss- und Schmiegedauer", () => {
  const laeufe = [21, 22, 23].map((s) => kuschelLauf(s).dauer);
  const kuss = new Set(laeufe.map((d) => d.kuss.toFixed(3)));
  const schmiegen = new Set(laeufe.map((d) => d.schmiegen.toFixed(3)));
  assert.ok(kuss.size >= 2, [...kuss].join(" "));
  assert.ok(schmiegen.size >= 2, [...schmiegen].join(" "));
  for (const d of laeufe) {
    assert.ok(d.kuss >= 0.5 - 2 * DT && d.kuss <= 1 + 2 * DT, String(d.kuss));
    assert.ok(d.schmiegen >= 3 - 2 * DT, String(d.schmiegen));
  }
});

test("schritt legt nichts an", () => {
  const f = paar(), b = new Begegnung(30);
  const puffer = { ziel: b.ziel, zielV: b.zielV, yaw: b.yaw, hatYaw: b.hatYaw };
  const e = ein({ stimmung: "ruhig" });
  assert.equal(b.schritt(DT, e, f), b);
  fuehre(b, f, 20, e);
  e.stimmung = "hoehepunkt"; e.zustand = "tanzen";
  fuehre(b, f, 30, e, () => { e.schlag = !e.schlag; });
  for (const [k, v] of Object.entries(puffer)) assert.equal(b[k], v, `Puffer ${k} ersetzt`);
  for (let i = 0; i < 6; i++) assert.ok(Number.isFinite(b.ziel[i]) && Number.isFinite(b.zielV[i]));
  const t0 = process.hrtime.bigint();
  for (let k = 0; k < 6000; k++) b.schritt(DT, e, f);
  const ms = Number(process.hrtime.bigint() - t0) / 1e6 / 6000;
  assert.ok(ms < 0.01, ms + " ms");
});

// Körper-Halbbreite aus den Fisch3D-Punkten: 0.1165·groesse; Pochen und Seufzer machen sie ≈ 1.16× breiter.
const HALBBREITE_JE = 0.1165, BREITER = 1.16;

test("Schmiegen: Ziele und Fische in z weit genug auseinander (keine Überlappung, auch gepocht)", () => {
  const minAbstand = BREITER * HALBBREITE_JE * (GROSS + KLEIN);
  for (const seed of [8, 9, 21, 22, 23]) {
    const f = paar(), b = new Begegnung(seed), e = ein({ stimmung: "ruhig" });
    let minZiel = Infinity, minFisch = Infinity, n = 0;
    fuehre(b, f, 20, e, (bb) => {
      if (bb.phase !== "schmiegen") return;
      n++;
      minZiel = Math.min(minZiel, Math.abs(bb.ziel[2] - bb.ziel[5]));
      if (bb.nebenher) minFisch = Math.min(minFisch, Math.abs(f[0].lage.z - f[1].lage.z));
    });
    assert.ok(n > 0, `Saat ${seed}: kein Schmiegen`);
    assert.ok(minZiel >= minAbstand, `Saat ${seed}: Ziele ${minZiel} < ${minAbstand}`);
    assert.ok(minFisch >= minAbstand, `Saat ${seed}: Fische ${minFisch} < ${minAbstand}`);
  }
});

// ---------- Laichen ----------

const PLATZ = { x: 0.4, y: 0, z: -0.95 };
const laichEin = (werte = {}) => ein(Object.assign({ laichen: true, platz: PLATZ, still: false }, werte));

function laichLauf(seed, e = laichEin(), jeBild) {
  const b = new Begegnung(seed), fische = paar();
  const folge = [];
  let ende = -1, gelegtVor = 0, monoton = true, tief = Infinity;
  fuehre(b, fische, 60, e, (bb, t) => {
    const p = bb.modus === "laichen" ? bb.phase : bb.modus;
    if (folge[folge.length - 1] !== p) folge.push(p);
    if (bb.gelegt < gelegtVor - 1e-12) monoton = false;
    gelegtVor = bb.gelegt;
    for (let i = 0; i < 2; i++) tief = Math.min(tief, fische[i].lage.y - 0.24 * fische[i].groesse);
    if (jeBild) jeBild(bb, t, fische, e);
    if (folge.length > 1 && bb.modus === "keine") { ende = t; return true; }
  });
  return { b, fische, folge, ende, monoton, tief };
}

test("Laichen: startet nur mit ein.laichen, hat Vorrang vor dem Kuscheln", () => {
  const b = new Begegnung(3), f = paar();
  b.schritt(DT, ein({ stimmung: "ruhig" }), f);
  assert.equal(b.modus, "kuscheln");
  const c = new Begegnung(3);
  c.schritt(DT, laichEin({ stimmung: "ruhig" }), paar());
  assert.equal(c.modus, "laichen");
  assert.equal(c.phase, "anflug");
  assert.equal(c.aktiv, true);
  assert.equal(c.ausweichenAus, true);
});

test("Laichen: Phasenfolge anflug, putzen, legen, loesen; gelegt wächst monoton bis 1", () => {
  for (const seed of [1, 2, 3]) {
    const l = laichLauf(seed, laichEin(), (bb, t, f, e) => { if (bb.phase !== "anflug") e.laichen = false; });
    assert.deepEqual(l.folge, ["anflug", "putzen", "legen", "loesen", "keine"]);
    assert.ok(l.monoton);
    assert.ok(Math.abs(l.b.gelegt - 1) < 1e-9, "gelegt " + l.b.gelegt);
    assert.ok(l.ende > 12 && l.ende < 30, "Dauer " + l.ende);
    assert.ok(l.tief >= 0.05 - 1e-9, "Fisch zu tief: " + l.tief);
  }
});

test("Laichen: beim Putzen senkt der kleine die Nase, beim Legen schauen beide in Fahrtrichtung", () => {
  let neig = 0, gleich = true;
  laichLauf(4, laichEin(), (bb) => {
    if (bb.phase === "putzen") neig = Math.min(neig, bb.neig[1]);
    if (bb.phase === "legen" && (bb.yaw[0] !== bb.yaw[1] || !bb.hatYaw[0] || !bb.hatYaw[1])) gleich = false;
    if (bb.phase === "legen") assert.ok(Math.hypot(bb.ziel[3] - bb.ziel[0], bb.ziel[5] - bb.ziel[2]) >= 1.25, "Fische überlappen in der Bahn");
  });
  assert.ok(neig <= -0.25);
  assert.ok(gleich);
});

test("Laichen: Flucht im Legen bricht ab, gelegt bleibt stehen", () => {
  const e = laichEin();
  const l = laichLauf(5, e, (bb) => { if (bb.phase === "legen" && bb.gelegt > 0.4) { e.flucht = true; e.laichen = false; } });
  assert.equal(l.b.modus, "keine");
  assert.ok(l.b.gelegt > 0.4 && l.b.gelegt < 1);
  assert.equal(l.b.aktiv, false);
});

test("Laichen: nächster Start setzt gelegt auf 0", () => {
  const e = laichEin();
  const l = laichLauf(5, e, (bb) => { if (bb.phase === "legen" && bb.gelegt > 0.4) e.flucht = true; });
  e.flucht = false;
  l.b.schritt(DT, e, l.fische);
  assert.equal(l.b.modus, "laichen");
  assert.equal(l.b.gelegt, 0);
});

test("Laichen: bleiben die Fische fern, zählt das Legen nicht und es löst sich nach 30 s", () => {
  const b = new Begegnung(6), f = paar(), e = laichEin();
  let t = 0;
  for (; t < 60 && !(b.modus === "keine" && t > 1); t += DT) { b.schritt(DT, e, f); e.laichen = false; }   // Fische stehen still
  assert.equal(b.modus, "keine");
  assert.equal(b.gelegt, 0);
  assert.ok(t > 30 && t < 50, "Ende nach " + t);
});

test("Laichen: aus ruhen nur bei Stille; Versteck bricht ab", () => {
  const b = new Begegnung(7), f = paar();
  b.schritt(DT, laichEin({ zustand: "ruhen", still: false }), f);
  assert.equal(b.modus, "keine");
  b.schritt(DT, laichEin({ zustand: "ruhen", still: true }), f);
  assert.equal(b.modus, "laichen");
  b.schritt(DT, laichEin({ zustand: "tanzen", laichen: false }), f);
  assert.equal(b.modus, "laichen", "Musik bricht nicht ab");
  b.schritt(DT, laichEin({ zustand: "ruhen", still: false, laichen: false }), f);
  assert.equal(b.modus, "keine");
});

test("Laichen: schräge Bahn (platz.dx, dz) – beide ziehen mit der Mitte über den Platz und bleiben auf der Bahn", () => {
  const P = { x: 1.15, y: 0, z: -0.4, dx: 0.82, dz: 0.57 }, d = Math.hypot(P.dx, P.dz), ux = P.dx / d, uz = P.dz / d;
  const nah = [Infinity, Infinity];
  let quer = 0;
  const l = laichLauf(8, laichEin({ platz: P }), (bb, t, f) => {
    if (bb.phase !== "legen") return;
    for (let i = 0; i < 2; i++) {
      const rx = bb.ziel[3 * i] - P.x, rz = bb.ziel[3 * i + 2] - P.z;
      nah[i] = Math.min(nah[i], Math.hypot(rx, rz));
      quer = Math.max(quer, Math.abs(rx * uz - rz * ux));
      assert.ok(Math.abs(Math.cos(bb.yaw[i]) * uz + Math.sin(bb.yaw[i]) * ux) < 1e-9, "Blick nicht entlang der Bahn");
    }
  });
  assert.ok(Math.abs(l.b.gelegt - 1) < 1e-9);
  assert.ok(nah[0] < 0.02 && nah[1] < 0.02, "Mitte über dem Platz: " + nah.join());
  assert.ok(quer < 1e-9);
});

test("Laichen: aus dem Tanz nur, wenn es dringend ist", () => {
  const b = new Begegnung(9), f = paar();
  b.schritt(DT, laichEin({ zustand: "tanzen" }), f);
  assert.equal(b.modus, "keine");
  b.schritt(DT, laichEin({ zustand: "tanzen", dringend: true }), f);
  assert.equal(b.modus, "laichen");
});
