// Tests für leben.js (Erbgut, Bestand, Dates, Register, Speichern der Fisch-Börse).
// Aufruf: node --test ipad/riff-web/*.test.js
const test = require("node:test");
const assert = require("node:assert/strict");
const L = require("./leben.js");
const { zufallsquelle } = require("./riff.js");

const MITTE = () => L.klemmeErbgut({});

test("klemme holt Werte in die Grenzen, rundet Streifen, füllt Lücken mit der Mitte", () => {
  const e = L.klemmeErbgut({ laenge: 99, streifen: 1.6, farbe: NaN });
  assert.equal(e.laenge, 1.6);
  assert.equal(e.streifen, 2);
  assert.equal(e.farbe, 0.5);
  assert.equal(e.hoechstalter, 3000);
  assert.deepEqual(Object.keys(e).sort(), Object.keys(L.GRENZEN).sort());
  assert.equal(L.klemmeErbgut(null).mut, 0.5);
});

test("mische bleibt in den Grenzen; gleiche Eltern: Mittel am Elternwert, seltene Sprünge", () => {
  const z = zufallsquelle(11), a = MITTE();
  let summe = 0, weit = 0;
  for (let i = 0; i < 2000; i++) {
    const k = L.mische(a, a, z);
    for (const m of Object.keys(L.GRENZEN)) {
      assert.ok(k[m] >= L.GRENZEN[m][0] && k[m] <= L.GRENZEN[m][1], m);
    }
    assert.equal(k.streifen, Math.round(k.streifen));
    const d = Math.abs(k.farbe - 0.5);
    assert.ok(d <= 0.25 + 1e-9);
    if (d > 0.1) weit++;
    summe += k.farbe;
  }
  assert.ok(Math.abs(summe / 2000 - 0.5) < 0.03);
  assert.ok(weit >= 20 && weit <= 160, "Sprünge: " + weit);
});

test("mische nimmt den Wert von Elter A, von Elter B oder die Mitte", () => {
  const z = zufallsquelle(12);
  const a = Object.assign(MITTE(), { farbe: 0.2 }), b = Object.assign(MITTE(), { farbe: 0.8 });
  const n = [0, 0, 0];
  for (let i = 0; i < 2000; i++) {
    const f = L.mische(a, b, z).farbe;
    if (Math.abs(f - 0.2) < 0.1) n[0]++; else if (Math.abs(f - 0.5) < 0.1) n[1]++; else if (Math.abs(f - 0.8) < 0.1) n[2]++;
  }
  for (const k of n) assert.ok(k >= 400, n.join(" "));
});

test("zufallsErbgut liegt in den Grenzen und streut", () => {
  const z = zufallsquelle(13);
  const farben = new Set();
  for (let i = 0; i < 50; i++) {
    const e = L.zufallsErbgut(z);
    assert.deepEqual(e, L.klemmeErbgut(e));
    farben.add(Math.floor(e.farbe * 5));
  }
  assert.equal(farben.size, 5);
});

test("zufallsName vergibt keinen Namen zweimal", () => {
  const z = zufallsquelle(14), vergeben = new Set();
  for (let i = 0; i < 500; i++) {
    const n = L.zufallsName(z, vergeben);
    assert.ok(typeof n === "string" && n.length > 0 && n.length <= 24);
    assert.ok(!vergeben.has(n));
    vergeben.add(n);
  }
  assert.ok(L.FISCHNAMEN.length >= 120);
  assert.equal(new Set(L.FISCHNAMEN).size, L.FISCHNAMEN.length);
});

test("HINWEIS nennt den Urheber", () => {
  assert.equal(L.HINWEIS, "@lohbrandt · gebaut mit Claude Code");
});

// ---------- Bestand, Altern, Enden, Register ----------

const lauf = (l, sek, lage, jeSchritt) => {
  for (let i = 0, n = Math.round(sek / 0.1); i < n; i++) {
    const e = l.schritt(0.1, lage);
    if (jeSchritt) jeSchritt(e);
  }
};

test("Start: fünf Erwachsene mit verschiedenen Namen, Generation 0, zugewandert", () => {
  const l = new L.Leben(5);
  assert.equal(l.erwachsene.length, 5);
  assert.equal(l.junge.length, 0);
  assert.equal(new Set(l.erwachsene.map((w) => w.name)).size, 5);
  assert.equal(new Set(l.erwachsene.map((w) => w.nr)).size, 5);
  for (const w of l.erwachsene) {
    assert.equal(w.generation, 0); assert.equal(w.elterA, null); assert.equal(w.stufe, "erwachsen");
    assert.ok(w.alter >= 0 && w.alter <= 300); assert.equal(w.ende, null);
    assert.deepEqual(w.erbgut, L.klemmeErbgut(w.erbgut));
  }
  assert.equal(l.register.lebend, 5);
});

test("ein Zeitsprung altert höchstens um 0.1 s", () => {
  const l = new L.Leben(5), vorher = l.erwachsene.map((w) => w.alter);
  const e = l.schritt(7200);
  l.erwachsene.forEach((w, i) => assert.ok(Math.abs(w.alter - vorher[i] - 0.1) < 1e-9));
  assert.ok(Math.abs(l.zeit - 0.1) < 1e-9);
  assert.equal(e.faellig.length, 0);
});

test("jeder wird spätestens nach 90 Minuten genau einmal fällig", () => {
  const l = new L.Leben(6), start = l.erwachsene.map((w) => w.nr), zahl = new Map();
  lauf(l, 5400, undefined, (e) => { for (const w of e.faellig) zahl.set(w.nr, (zahl.get(w.nr) || 0) + 1); });
  for (const nr of start) assert.equal(zahl.get(nr), 1);
});

test("Schnellmodus: fällig nach höchstens 540 s", () => {
  const l = new L.Leben(6, { schnell: true }), start = new Set(l.erwachsene.map((w) => w.nr));
  lauf(l, 540, undefined, (e) => { for (const w of e.faellig) start.delete(w.nr); });
  assert.equal(start.size, 0);
});

test("unter drei Erwachsenen wandert einer zu, nie mehr als acht", () => {
  const l = new L.Leben(7);
  for (const w of l.erwachsene.slice(2)) l.beende(w, "raubfisch");
  assert.equal(l.erwachsene.length, 2);
  let neu = 0;
  lauf(l, 10, undefined, (e) => { neu += e.zugewandert.length; assert.ok(l.erwachsene.length <= 8); });
  assert.equal(neu, 1);
  assert.equal(l.erwachsene.length, 3);
  while (l.wandertZu()) { /* füllen */ }
  assert.equal(l.erwachsene.length, 8);
  assert.equal(l.wandertZu(), null);
});

test("Geburt: gemischtes Erbgut, nächste Generation, höchstens sechs Junge", () => {
  const l = new L.Leben(8), a = l.erwachsene[0], b = l.erwachsene[1];
  const k = l.geburt(a, b);
  assert.equal(k.stufe, "jung"); assert.equal(k.generation, 1);
  assert.equal(k.elterA, a.nr); assert.equal(k.elterB, b.nr); assert.equal(k.alter, 0);
  for (let i = 0; i < 5; i++) assert.ok(l.geburt(a, b));
  assert.equal(l.geburt(a, b), null);
  assert.equal(l.junge.length, 6);
  assert.equal(l.register.geboren, 6);
  const enkel = (() => { l.beende(l.junge[5], "wanderschaft"); return l.geburt(k, a); })();
  assert.equal(enkel.generation, 2);
  assert.equal(l.register.hoechsteGeneration, 2);
});

test("wirdErwachsen nur, solange Platz ist", () => {
  const l = new L.Leben(9), a = l.erwachsene[0], b = l.erwachsene[1];
  const k1 = l.geburt(a, b), k2 = l.geburt(a, b);
  l.wandertZu(); l.wandertZu();
  assert.equal(l.wirdErwachsen(k1), true);
  assert.equal(k1.stufe, "erwachsen");
  assert.equal(l.erwachsene.length, 8);
  assert.equal(l.wirdErwachsen(k2), false);
  assert.equal(k2.stufe, "jung");
});

test("Register zählt jedes Ende genau einmal und nennt die Art", () => {
  const l = new L.Leben(10), [a, b, c, d] = l.erwachsene;
  l.beende(a, "raubfisch"); l.beende(a, "angler"); l.beende(b, "angler"); l.beende(c, "mitgenommen"); l.beende(d, "wanderschaft");
  const r = l.register;
  assert.equal(r.gestorben, 4); assert.equal(r.lebend, 1);
  assert.equal(a.ende, "raubfisch");
  assert.equal(r.eintraege.length, 5);
  assert.throws(() => l.beende(l.erwachsene[0], "langeweile"));
});

test("Register behält höchstens 400 Einträge, die Zähler bleiben", () => {
  const l = new L.Leben(11), a = l.erwachsene[0], b = l.erwachsene[1];
  for (let i = 0; i < 500; i++) l.beende(l.geburt(a, b), "wanderschaft");
  const r = l.register;
  assert.equal(r.eintraege.length, 400);
  assert.equal(r.geboren, 500); assert.equal(r.gestorben, 500); assert.equal(r.lebend, 5);
  assert.equal(r.eintraege.filter((w) => w.ende === null).length, 5);
  assert.ok(r.eintraege[0].nr > r.eintraege[1].nr);
});

// ---------- Speeddating ----------

const FREI = { brutFrei: true, gesperrt: false };

test("innerhalb von 16 s beginnt ein Date; es dauert 60 bis 90 s", () => {
  const l = new L.Leben(21);
  let beginn = -1, ende = -1, t = 0;
  lauf(l, 120, FREI, (e) => { t += 0.1; if (e.dateNeu && beginn < 0) beginn = t; if (e.dateEnde && ende < 0) ende = t; });
  assert.ok(beginn > 4.9 && beginn <= 16, "Beginn " + beginn);
  assert.ok(ende - beginn >= 59.9 && ende - beginn <= 90.1, "Dauer " + (ende - beginn));
});

test("ein Date hat zwei verschiedene lebende Erwachsene und merkt sich, ob es laicht", () => {
  const l = new L.Leben(22);
  lauf(l, 16, { brutFrei: false, gesperrt: false });
  const d = l.date;
  assert.ok(d && d.paar[0] !== d.paar[1]);
  assert.ok(l.erwachsene.includes(d.paar[0]) && l.erwachsene.includes(d.paar[1]));
  assert.equal(d.laichtHier, false);
  assert.ok(d.rest > 0 && d.rest <= 90);
});

test("über 40 Dates kommt jeder dran, nie dasselbe Paar zweimal hintereinander, Paarungen werden gezählt", () => {
  const l = new L.Leben(23, { schnell: true });
  for (const w of l.erwachsene) w.erbgut.hoechstalter = 1e9;
  const paare = [];
  for (let g = 0; g < 2000 && paare.length < 40; g++) lauf(l, 1, FREI, (e) => { if (e.dateNeu) paare.push(l.date.paar.map((w) => w.nr).sort().join("+")); });
  assert.equal(paare.length, 40);
  for (let i = 1; i < paare.length; i++) assert.notEqual(paare[i], paare[i - 1]);
  for (const w of l.erwachsene) assert.ok(w.paarungen >= 1, w.name);
  const summe = l.erwachsene.reduce((s, w) => s + w.paarungen, 0);
  assert.ok(summe >= 78 && summe <= 80);
});

test("mit genau zwei Erwachsenen paaren sich immer dieselben", () => {
  const l = new L.Leben(24, { schnell: true });
  for (const w of l.erwachsene.slice(3)) l.beende(w, "angler");
  for (const w of l.erwachsene) w.erbgut.hoechstalter = 1e9;
  l.beende(l.erwachsene[2], "angler");
  l.zuletztZugewandert = 1e9;      // hier soll keiner zuwandern
  let n = 0;
  lauf(l, 60, FREI, (e) => { if (e.dateNeu) n++; });
  assert.ok(n >= 3);
  assert.equal(l.erwachsene.length, 2);
});

test("wer im Date endet, beendet das Date; der andere bleibt Single ohne Paarung", () => {
  const l = new L.Leben(25);
  lauf(l, 20, FREI);
  const [a, b] = l.date.paar;
  l.beende(a, "mitgenommen");
  assert.equal(l.date, null);
  const e = l.schritt(0.1, FREI);
  assert.equal(e.dateEnde, true);
  assert.equal(b.paarungen, 0);
  assert.equal(l.schritt(0.1, FREI).dateEnde, false);
});

test("gesperrt verlängert das Date, höchstens um 40 s", () => {
  const l = new L.Leben(26);
  let beginn = -1, ende = -1, t = 0;
  lauf(l, 160, { brutFrei: true, gesperrt: true }, (e) => { t += 0.1; if (e.dateNeu && beginn < 0) beginn = t; if (e.dateEnde && ende < 0) ende = t; });
  assert.ok(ende - beginn > 99.9 && ende - beginn <= 130.1, "Dauer " + (ende - beginn));
});

test("wer Platz 1 bekommt, ist gewürfelt", () => {
  const l = new L.Leben(27, { schnell: true });
  for (const w of l.erwachsene) w.erbgut.hoechstalter = 1e9;
  let n = 0, klein = 0;
  for (let g = 0; g < 9000 && n < 200; g++) lauf(l, 1, FREI, (e) => { if (e.dateNeu) { n++; if (l.date.paar[1].nr < l.date.paar[0].nr) klein++; } });
  assert.equal(n, 200);
  assert.ok(klein >= 0.4 * n && klein <= 0.6 * n, klein + " von " + n);
});

test("ein frisch Erwachsener wird erst nach 60 s gewählt, solange andere da sind", () => {
  const l = new L.Leben(28);
  const k = l.geburt(l.erwachsene[0], l.erwachsene[1]);
  l.wirdErwachsen(k);
  let dabei = false;
  lauf(l, 55, FREI, (e) => { if (e.dateNeu && l.date.paar.includes(k)) dabei = true; });
  assert.equal(dabei, false);
});

// ---------- Speichern, Laden, Fischdatei ----------

test("sichern und laden: dieselben Fische, Alter und Zähler", () => {
  const l = new L.Leben(31);
  lauf(l, 30, FREI);
  l.beende(l.erwachsene[4], "raubfisch");
  const m = L.Leben.laden(l.sichern(), 99);
  assert.deepEqual(m.erwachsene.map((w) => [w.nr, w.name, w.alter, w.generation]), l.erwachsene.map((w) => [w.nr, w.name, w.alter, w.generation]));
  assert.deepEqual(m.erwachsene.map((w) => w.erbgut), l.erwachsene.map((w) => w.erbgut));
  assert.equal(m.register.gestorben, 1); assert.equal(m.register.lebend, 4);
  assert.equal(m.register.eintraege.length, 5);
  assert.ok(Math.abs(m.zeit - l.zeit) < 1e-9);
  assert.equal(m.date, null);
  const neu = m.wandertZu();
  assert.ok(!l.eintraege.some((w) => w.nr === neu.nr));
  lauf(m, 20, FREI);
  assert.ok(m.date);
});

test("kaputter oder fremder Stand: frischer Bestand statt Fehler", () => {
  const leer = JSON.stringify({ art: "riff-boerse", version: 1, zeit: 5, naechsteNr: 9, wesen: [], register: {} });
  const v2 = new L.Leben(32).sichern().replace('"version":1', '"version":2');
  for (const text of ["", "{", '{"art":"x"}', "null", "[]", v2, leer, undefined, 42]) {
    const l = L.Leben.laden(text, 32);
    assert.equal(l.erwachsene.length, 5, String(text).slice(0, 20));
    assert.equal(l.zeit, 0);
  }
});

test("Junge werden nicht gespeichert: nach dem Laden ist die Brut frei, sie stehen als Wanderschaft im Register", () => {
  const l = new L.Leben(33), a = l.erwachsene[0], b = l.erwachsene[1];
  for (let i = 0; i < 6; i++) l.geburt(a, b);
  const m = L.Leben.laden(l.sichern(), 33);
  assert.equal(m.junge.length, 0);
  assert.ok(m.geburt(m.erwachsene[0], m.erwachsene[1]));
  assert.equal(m.register.eintraege.filter((w) => w.ende === "wanderschaft").length, 6);
  assert.equal(m.register.gestorben, 6); assert.equal(m.register.geboren, 7);
  assert.equal(l.junge.length, 6);          // das Sichern ändert den laufenden Bestand nicht
});

test("laden klemmt Merkmale, kürzt Namen und verwirft Überzählige", () => {
  const stand = JSON.parse(new L.Leben(34).sichern());
  stand.wesen[0].erbgut.laenge = 99;
  stand.wesen[0].name = "<script>".repeat(60);
  stand.wesen[1].alter = -5;
  stand.wesen[2].alter = 1e12;
  stand.wesen[3] = "kein Fisch";
  for (let i = 0; i < 12; i++) stand.wesen.push(Object.assign({}, stand.wesen[4], { nr: 100 + i }));
  const l = L.Leben.laden(JSON.stringify(stand), 34);
  assert.equal(l.erwachsene.length, 8);
  assert.equal(l.erwachsene[0].erbgut.laenge, 1.6);
  assert.equal(l.erwachsene[0].name.length, 24);
  assert.equal(l.erwachsene[1].alter, 0);
  assert.equal(l.erwachsene[2].alter, l.erwachsene[2].erbgut.hoechstalter);
  assert.equal(new Set(l.erwachsene.map((w) => w.nr)).size, 8);
  lauf(l, 30, FREI);
});

test("Fischdatei: hin und zurück, Fremdes wird abgelehnt oder geklemmt", () => {
  const l = new L.Leben(35), w = l.erwachsene[0];
  w.paarungen = 3;
  const d = L.ausDatei(JSON.parse(JSON.stringify(L.alsDatei(w))));
  assert.equal(d.name, w.name); assert.deepEqual(d.erbgut, w.erbgut); assert.equal(d.alter, w.alter); assert.equal(d.paarungen, 3);
  assert.equal(L.alsDatei(w).art, "riff-fisch"); assert.equal(L.alsDatei(w).version, 1);
  for (const x of [null, 5, "x", [], {}, { art: "riff-fisch", version: 9, erbgut: {} }, { art: "riff-fisch", version: 1 }, { art: "riff-fisch", version: 1, erbgut: 3 }]) {
    assert.equal(L.ausDatei(x), null);
  }
  const fremd = L.ausDatei({ art: "riff-fisch", version: 1, name: "<b>" + "x".repeat(99), erbgut: { laenge: 99, mut: "viel" }, alter: -1, generation: 2.7, paarungen: "x" });
  assert.equal(fremd.name.length, 24); assert.equal(fremd.erbgut.laenge, 1.6); assert.equal(fremd.erbgut.mut, 0.5);
  assert.equal(fremd.alter, 0); assert.equal(fremd.generation, 2); assert.equal(fremd.paarungen, 0);
  assert.equal(L.ausDatei({ art: "riff-fisch", version: 1, erbgut: {} }).name.length > 0, true);
});

test("ein Rückkehrer kommt mit Namen und Erbgut als Single an, nur wenn Platz ist", () => {
  const l = new L.Leben(36), w = l.erwachsene[0], datei = L.alsDatei(w);
  l.beende(w, "mitgenommen");
  const z = l.wandertZu(L.ausDatei(datei));
  assert.equal(z.name, w.name); assert.deepEqual(z.erbgut, w.erbgut); assert.equal(z.alter, w.alter);
  assert.notEqual(z.nr, w.nr); assert.equal(z.stufe, "erwachsen"); assert.equal(z.zurueck, true);
  while (l.wandertZu()) { /* füllen */ }
  assert.equal(l.wandertZu(L.ausDatei(datei)), null);
});
