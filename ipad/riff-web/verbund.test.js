// Tests für verbund.js (mehrere Fenster: wer leitet, wer ist da, Bild und Tasten verteilen).
// Aufruf: node --test ipad/riff-web/*.test.js
const test = require("node:test");
const assert = require("node:assert/strict");
const { Verbund } = require("./verbund.js");

// Kanal-Paar im Speicher: was einer sendet, bekommen alle anderen (nicht er selbst)
function netz() {
  const alle = [];
  return () => {
    const k = { onmessage: null, gesendet: 0, postMessage(m) { k.gesendet++; for (const a of alle) if (a !== k && a.onmessage) a.onmessage(m); } };
    alle.push(k);
    return k;
  };
}
function waehler() {
  let loese;
  const w = { onduplicate: null, awaitLeadership: () => new Promise((r) => { loese = r; }), gewinne: () => { loese(); return new Promise((r) => setImmediate(r)); } };
  return w;
}
function paar() {
  const kanal = netz(), bildNetz = netz();
  const wa = waehler(), wb = waehler(), ka = kanal(), kb = kanal(), ba = bildNetz(), bb = bildNetz();
  return { A: new Verbund(ka, wa, "a", ba), B: new Verbund(kb, wb, "b", bb), wa, wb, ka, kb, ba, bb };
}
const RECHT_A = { x: 0, y: 0, breite: 2560, hoehe: 1440, skala: 1, versatz: 0 };
const RECHT_B = { x: 2560, y: 180, breite: 1920, hoehe: 1080, skala: 1.1, versatz: 2 };
const bild = () => ({ spalten: 3, zeilen: 2, zeichen: Uint8Array.from([1, 2, 3, 4, 5, 6]), farbe: Uint8Array.from([9, 8, 7, 6, 5, 4]),
  art: Uint8Array.from([0, 1, 0, 1, 0, 1]), glut: 0.4, licht: 0.7, teile: [{ id: "a", spalte0: 0, spalten: 3, zeile0: 0, zeilen: 2 }] });

test("zwei Fenster melden sich: beide kennen beide, mit Lage und Feinabgleich", () => {
  const { A, B } = paar();
  A.melde(RECHT_A, 0); B.melde(RECHT_B, 0);
  B.aufraeumen(500);        // jedes Fenster zählt mit der eigenen Uhr: gesehen = Uhr des Empfängers
  A.melde(RECHT_A, 500);
  assert.equal(A.fenster.size, 2); assert.equal(B.fenster.size, 2);
  assert.deepEqual(A.fenster.get("b"), { id: "b", x: 2560, y: 180, breite: 1920, hoehe: 1080, skala: 1.1, versatz: 2, gesehen: 0 });
  assert.equal(B.fenster.get("a").gesehen, 500);
  assert.equal(A.fenster.get("a").gesehen, 500);
});

test("vor der Wahl leitet niemand und sendet kein Bild; nach der Wahl genau ein Rückruf", async () => {
  const { A, B, wa, ba } = paar();
  let leiter = 0, bekommen = 0;
  A.aufLeiter(() => leiter++);
  B.aufBild(() => bekommen++);
  assert.equal(A.istLeiter, false);
  A.sendeBild(bild());
  assert.equal(ba.gesendet, 0); assert.equal(bekommen, 0);
  await wa.gewinne();
  assert.equal(A.istLeiter, true); assert.equal(B.istLeiter, false);
  assert.equal(leiter, 1);
});

test("Bild des Leiters: die anderen bekommen dieselben Bytes, er selbst nicht", async () => {
  const { A, B, wa } = paar();
  const beiA = [], beiB = [];
  A.aufBild((b) => beiA.push(b)); B.aufBild((b) => beiB.push(b));
  await wa.gewinne();
  const b = bild();
  A.sendeBild(b);
  assert.equal(beiA.length, 0); assert.equal(beiB.length, 1);
  const e = beiB[0];
  assert.deepEqual([e.spalten, e.zeilen, e.glut, e.licht], [3, 2, 0.4, 0.7]);
  assert.deepEqual(Array.from(e.zeichen), [1, 2, 3, 4, 5, 6]);
  assert.deepEqual(Array.from(e.farbe), [9, 8, 7, 6, 5, 4]);
  assert.deepEqual(Array.from(e.art), [0, 1, 0, 1, 0, 1]);
  assert.deepEqual(e.teile, b.teile);
});

test("Bild kommt auch als Ereignis mit .data an (eingebautes BroadcastChannel)", () => {
  const { B, bb } = paar();
  let n = 0;
  B.aufBild((b) => { n++; assert.equal(b.spalten, 3); });
  bb.onmessage({ data: Object.assign({ typ: "bild" }, bild()) });
  assert.equal(n, 1);
});

test("Taste eines Fensters kommt bei den anderen an", () => {
  const { A, B } = paar();
  const tasten = [];
  A.aufTaste((t) => tasten.push(t));
  B.sendeTaste("d");
  assert.deepEqual(tasten, ["d"]);
});

test("aufraeumen: wer über 3 s nichts meldet, fällt weg; das eigene Fenster bleibt", () => {
  const { A, B } = paar();
  A.melde(RECHT_A, 0); B.melde(RECHT_B, 0);
  assert.equal(A.aufraeumen(2900), false);
  assert.equal(A.aufraeumen(3100), true);
  assert.equal(A.fenster.size, 1);
  assert.ok(A.fenster.has("a"), "das eigene Fenster ist weg");
  assert.equal(A.aufraeumen(3200), false);
});

test("zweiter Leiter (onduplicate): aufDoppelt genau einmal", () => {
  const { A, wa } = paar();
  let n = 0;
  A.aufDoppelt(() => n++);
  wa.onduplicate();
  assert.equal(n, 1);
});

test("unbekannte, leere oder kaputte Nachrichten: kein Fehler, kein Rückruf", () => {
  const { A, ka, ba } = paar();
  let n = 0;
  A.aufBild(() => n++); A.aufTaste(() => n++);
  for (const m of [null, undefined, 5, "x", {}, { typ: "anderes" }, { typ: "fenster" }, { typ: "fenster", id: "z", x: "links" }, { typ: "taste" }, { typ: "bild", spalten: 2 }, { data: null }]) {
    ka.onmessage(m); ba.onmessage(m);
  }
  assert.equal(n, 0);
  assert.equal(A.fenster.size, 0);
});

test("ohne eigenen Bildkanal läuft das Bild über den Kanal der Meldungen", async () => {
  const kanal = netz(), wa = waehler();
  const A = new Verbund(kanal(), wa, "a"), B = new Verbund(kanal(), waehler(), "b");
  let n = 0;
  B.aufBild(() => n++);
  await wa.gewinne();
  A.sendeBild(bild());
  assert.equal(n, 1);
});

test("Bild trägt die Sendezeit (gesendet, Uhrzeit des Leiters in ms) zu den Zuschauern", async () => {
  const { A, B, wa } = paar();
  const beiB = [];
  B.aufBild((b) => beiB.push(b));
  await wa.gewinne();
  A.sendeBild(Object.assign(bild(), { gesendet: 12345 }));
  assert.equal(beiB[0].gesendet, 12345);
});

// --- Leiterwechsel ohne totes Fenster (Durchsicht, Important 1) ---
function dreier(uhr) {
  const kanal = netz(), bildNetz = netz(), w = [waehler(), waehler(), waehler()];
  const V = ["a", "b", "c"].map((id, i) => new Verbund(kanal(), w[i], id, bildNetz(), uhr));
  return { V, w };
}

test("abmelden: die anderen streichen das Fenster sofort", async () => {
  const { A, B } = paar();
  A.melde(RECHT_A, 0); B.melde(RECHT_B, 0);
  assert.ok(B.fenster.has("a"));
  A.abmelden();
  assert.equal(B.fenster.has("a"), false);
});

test("gesehen ist die Ankunftszeit nach der Uhr des Empfängers (nicht seine letzte Meldung)", () => {
  let t = 0;
  const { V: [A, B] } = dreier(() => t);
  B.melde(RECHT_B, 0);
  t = 900;
  A.melde(RECHT_A, 123);
  assert.equal(B.fenster.get("a").gesehen, 900);
});

test("Übernahme: wer sich seit der Übernahme nicht gemeldet hat, fällt nach 1.2 s heraus; erst dann ist der Leiter bereit", async () => {
  let t = 0;
  const { V: [A, B, C], w } = dreier(() => t);
  t = 900; A.melde(RECHT_A, 900); C.melde(RECHT_B, 900);
  t = 1000; B.melde({ x: 4480, y: 0, breite: 1920, hoehe: 1080 }, 1000);
  await w[1].gewinne();                 // A ist ohne Abschied verschwunden, B übernimmt bei t = 1000
  assert.equal(B.istLeiter, true);
  assert.equal(B.bereit, false);
  t = 1500; C.melde(RECHT_B, 1500);
  t = 2100; assert.equal(B.aufraeumen(2100), false); assert.equal(B.bereit, false);
  t = 2300;
  assert.equal(B.aufraeumen(2300), true);
  assert.equal(B.bereit, true);
  assert.deepEqual([...B.fenster.keys()].sort(), ["b", "c"]);
});

test("der erste Leiter ist nach 1.2 s bereit und streicht niemanden, der sich meldet", async () => {
  let t = 0;
  const { V: [A, B], w } = dreier(() => t);
  A.melde(RECHT_A, 0);
  await w[0].gewinne();
  t = 600; B.melde(RECHT_B, 600);
  t = 1300; A.aufraeumen(1300);
  assert.equal(A.bereit, true);
  assert.ok(A.fenster.has("b"));
});

test("ruhe (Fenster verdeckt): Abschied, Leitung abgegeben, Wähler beendet; ein später Wahlsieg des alten Wählers zählt nicht", async () => {
  const kanal = netz(), wa = waehler(), wb = waehler();
  let tot = 0;
  wa.die = () => { tot++; return Promise.resolve(); };
  const A = new Verbund(kanal(), wa, "a"), B = new Verbund(kanal(), wb, "b");
  A.melde(RECHT_A, 0); B.melde(RECHT_B, 0);
  await wa.gewinne();
  assert.equal(A.istLeiter, true);
  A.ruhe();
  assert.equal(A.istLeiter, false);
  assert.equal(A.bereit, false);
  assert.equal(A.ruht, true);
  assert.equal(tot, 1);
  assert.equal(B.fenster.has("a"), false, "die anderen streichen das ruhende Fenster");
  A.ruhe();
  assert.equal(tot, 1, "zweimal ruhen schadet nicht");

  const wc = waehler(), C = new Verbund(kanal(), wc, "c");
  C.ruhe();                      // ruht, bevor die Wahl entschieden ist
  await wc.gewinne();
  assert.equal(C.istLeiter, false, "wer ruht, wird nicht Leiter");
});

test("wecke (Fenster wieder sichtbar): bewirbt sich mit einem frischen Wähler und kann wieder leiten", async () => {
  const kanal = netz(), wa = waehler(), frisch = waehler();
  const A = new Verbund(kanal(), wa, "a");
  let leiter = 0, geholt = 0;
  A.aufLeiter(() => leiter++);
  A.neuerWaehler = () => { geholt++; return frisch; };
  A.wecke();
  assert.equal(geholt, 0, "wer nicht ruht, behält seinen Wähler");
  A.ruhe();
  A.wecke();
  assert.equal(geholt, 1);
  assert.equal(A.ruht, false);
  await frisch.gewinne();
  assert.equal(A.istLeiter, true);
  assert.equal(leiter, 1);
});

test("Börse: der Stand des Registers geht an alle; Unsinn wird verworfen", () => {
  const { A, B } = paar();
  const staende = [];
  A.aufStand((s) => staende.push(s));
  B.sendeStand({ kopf: "lebend 3", zeilen: ["#1 Ayo", "#2 Mika"] });
  assert.deepEqual(staende, [{ kopf: "lebend 3", zeilen: ["#1 Ayo", "#2 Mika"] }]);
  for (const stand of [5, null, {}, { kopf: 1, zeilen: [] }, { kopf: "x", zeilen: "y" }, { kopf: "x", zeilen: [1] }, { kopf: "x", zeilen: new Array(100).fill("z") }]) {
    A.empfange({ typ: "stand", stand });
  }
  assert.equal(staende.length, 1);
});

test("Börse: Fang, Bringen und Meldung gehen an die anderen; Unsinn wird verworfen", () => {
  const { A, B } = paar();
  const faenge = [], meldungen = [];
  let gebracht = 0;
  A.aufFang((f) => faenge.push(f)); A.aufBring(() => gebracht++); A.aufMeldung((t) => meldungen.push(t));
  B.sendeFang({ spalte: 12.5, zeile: 7 }); B.sendeBring(); B.sendeMeldung("Ayo ist im Kescher");
  assert.deepEqual(faenge, [{ spalte: 12.5, zeile: 7 }]);
  assert.equal(gebracht, 1);
  assert.deepEqual(meldungen, ["Ayo ist im Kescher"]);
  for (const m of [{ typ: "fang", spalte: "x", zeile: 1 }, { typ: "fang", spalte: 1 }, { typ: "fang", spalte: Infinity, zeile: 1 },
    { typ: "meldung", text: 5 }, { typ: "meldung" }, { typ: "meldung", text: "x".repeat(500) }]) A.empfange(m);
  assert.equal(faenge.length, 1);
  assert.equal(meldungen.length, 1);
});
