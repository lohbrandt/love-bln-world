// Tests für pflege.js: Pflegen, Altern, Sterben und Sehnsucht des Fischs zu Hause (Tamagotchi).
// Gezählt wird nur in ganzen Tagen. Aufruf: node --test src/web/*.test.js
const test = require("node:test");
const assert = require("node:assert/strict");
const P = require("./pflege.js");

const A = "fisch-aaaaaaaa.json", B = "fisch-bbbbbbbb.json", C = "fisch-cccccccc.json";

test("tag(datum) gibt den Kalendertag des Geräts als JJJJ-MM-TT, ohne Uhrzeit", () => {
  assert.equal(P.tag(new Date(2026, 11, 19, 23, 59, 58)), "2026-12-19");
  assert.equal(P.tag(new Date(2027, 0, 3, 0, 0, 1)), "2027-01-03");
});

test("tageZwischen zählt ganze Kalendertage, auch über Monats- und Jahresgrenzen", () => {
  assert.equal(P.tageZwischen("2026-12-19", "2026-12-19"), 0);
  assert.equal(P.tageZwischen("2026-12-19", "2027-01-02"), 14);
  assert.equal(P.tageZwischen("2026-03-28", "2026-03-30"), 2);
});

test("ein neuer Fisch kommt satt und mit frischem Wasser an und ist 0 Tage aus dem Club", () => {
  const s = P.ankunft({}, A, "2026-12-19");
  assert.deepEqual(s[A], { seit: "2026-12-19", futter: "2026-12-19", wasser: "2026-12-19" });
  const z = P.zustand(s[A], "2026-12-19");
  assert.equal(z.stufe, "gut");
  assert.equal(z.tageSeitClub, 0);
  assert.equal(z.sehnsucht, 0);
});

test("ankunft lässt einen bekannten Fisch unverändert (er verjüngt sich nur im Club)", () => {
  const s = P.ankunft({ [A]: { seit: "2026-12-01", futter: "2026-12-10", wasser: "2026-12-09" } }, A, "2026-12-19");
  assert.deepEqual(s[A], { seit: "2026-12-01", futter: "2026-12-10", wasser: "2026-12-09" });
});

test("gespeichert werden höchstens die zwei Fische eines Sticks: der älteste Eintrag fällt weg", () => {
  let s = P.ankunft({}, A, "2026-12-01");
  s = P.ankunft(s, B, "2026-12-05");
  s = P.ankunft(s, C, "2026-12-19");
  assert.deepEqual(Object.keys(s).sort(), [B, C]);
});

test("nach einem Tag ohne Füttern oder Wasser braucht der Fisch Pflege; Füttern und Wasser wechseln helfen", () => {
  let s = P.ankunft({}, A, "2026-12-19");
  let z = P.zustand(s[A], "2026-12-20");
  assert.equal(z.stufe, "bedarf");
  assert.deepEqual([z.hunger, z.durst], [1, 1]);
  s = P.pflege(s, A, "futter", "2026-12-20");
  z = P.zustand(s[A], "2026-12-20");
  assert.deepEqual([z.hunger, z.durst, z.stufe], [0, 1, "bedarf"]);
  s = P.pflege(s, A, "wasser", "2026-12-20");
  assert.equal(P.zustand(s[A], "2026-12-20").stufe, "gut");
});

test("ab 3 Tagen ohne Pflege ist er schwach und bleibt es; an fehlender Pflege stirbt er nie (Steffen)", () => {
  const e = { seit: "2026-12-01", futter: "2026-12-01", wasser: "2026-12-20" };
  assert.equal(P.zustand(e, "2026-12-03").stufe, "bedarf");
  assert.equal(P.zustand(e, "2026-12-04").stufe, "schwach");
  const lange = P.zustand(e, "2027-03-01");
  assert.equal(lange.stufe, "schwach");
  assert.equal(lange.todesgrund, null);
});

test("nach 1 Jahr (365 Tagen) ohne Club stirbt er an Altersschwäche, auch bei bester Pflege", () => {
  const e = { seit: "2026-01-01", futter: "2027-01-01", wasser: "2027-01-01" };
  assert.equal(P.zustand(e, "2026-12-31").stufe, "gut");
  const z = P.zustand(e, "2027-01-01");
  assert.equal(z.stufe, "tot");
  assert.equal(z.todesgrund, "alter");
});

test("ein toter Fisch lässt sich nicht mehr pflegen (der Eintrag bleibt, wie er ist)", () => {
  const s = { [A]: { seit: "2026-01-01", futter: "2026-01-01", wasser: "2026-01-01" } };
  assert.deepEqual(P.pflege(s, A, "futter", "2027-06-01"), s);
});

test("unbekannte Pflege oder unbekannter Fisch ändern nichts", () => {
  const s = P.ankunft({}, A, "2026-12-19");
  assert.deepEqual(P.pflege(s, A, "streicheln", "2026-12-20"), s);
  assert.deepEqual(P.pflege(s, B, "futter", "2026-12-20"), s);
});

test("Sehnsucht: ab 7 Tagen ohne Club sehnt er sich, ab 28 Tagen sehr", () => {
  const e = (seit) => ({ seit, futter: "2026-12-19", wasser: "2026-12-19" });
  assert.equal(P.zustand(e("2026-12-13"), "2026-12-19").sehnsucht, 0);
  assert.equal(P.zustand(e("2026-12-12"), "2026-12-19").sehnsucht, 1);
  assert.equal(P.zustand(e("2026-11-21"), "2026-12-19").sehnsucht, 2);
});

test("Wochenende ist Freitag, Samstag und Sonntag", () => {
  assert.equal(P.zustand({ seit: "2026-12-01", futter: "2026-12-18", wasser: "2026-12-18" }, "2026-12-17").wochenende, false);
  for (const t of ["2026-12-18", "2026-12-19", "2026-12-20"])
    assert.equal(P.zustand({ seit: "2026-12-01", futter: t, wasser: t }, t).wochenende, true, t);
});

test("Lust zu tanzen: voll bei guter Pflege, weniger bei Schwäche und Sehnsucht, null wenn tot", () => {
  const z = (seit, futter, heute) => P.zustand({ seit, futter, wasser: futter }, heute).lust;
  assert.equal(z("2026-12-19", "2026-12-19", "2026-12-19"), 1);
  assert.ok(z("2026-12-01", "2026-12-15", "2026-12-19") < z("2026-12-01", "2026-12-19", "2026-12-19"), "schwach < gepflegt");
  assert.ok(z("2026-12-01", "2026-12-19", "2026-12-19") < 1, "Sehnsucht dämpft");
  assert.ok(z("2026-12-01", "2026-12-19", "2026-12-19") > 0);
  assert.equal(z("2025-01-01", "2026-12-19", "2026-12-19"), 0);
});

test("daempfe(klang, lust) macht den Tanz leiser, ohne das Original zu ändern", () => {
  const k = { pegel: 0.8, bass: 0.6, mitte: 0.4, hoehe: 0.2, schlag: 1, knall: true, bpm: 124, stille: 0 };
  const d = P.daempfe(k, 0.5);
  assert.deepEqual(d, { pegel: 0.4, bass: 0.3, mitte: 0.2, hoehe: 0.1, schlag: 0.5, knall: false, bpm: 124, stille: 0 });
  assert.equal(k.pegel, 0.8);
  assert.equal(P.daempfe(k, 1), k, "bei voller Lust unverändert");
});

test("lade: gespeicherter Zustand ist Eingabe von außen, Kaputtes wird verworfen", () => {
  const roh = JSON.stringify({
    [A]: { seit: "2026-12-01", futter: "2026-12-02", wasser: "2026-12-03" },
    [B]: { seit: "gestern", futter: "2026-12-02", wasser: "2026-12-03" },
    "../boese": { seit: "2026-12-01", futter: "2026-12-02", wasser: "2026-12-03" },
    [C]: { seit: "2026-12-01", futter: "2026-12-02", wasser: "2026-12-03", uhrzeit: "23:59" },
  });
  assert.deepEqual(P.lade(roh), {
    [A]: { seit: "2026-12-01", futter: "2026-12-02", wasser: "2026-12-03" },
    [C]: { seit: "2026-12-01", futter: "2026-12-02", wasser: "2026-12-03" },
  });
  assert.deepEqual(P.lade("kein json"), {});
  assert.deepEqual(P.lade(null), {});
  assert.deepEqual(P.lade("[1,2]"), {});
});

test("lade behält höchstens zwei Einträge", () => {
  const e = (t) => ({ seit: t, futter: t, wasser: t });
  const s = P.lade(JSON.stringify({ [A]: e("2026-12-01"), [B]: e("2026-12-05"), [C]: e("2026-12-03") }));
  assert.deepEqual(Object.keys(s).sort(), [B, C]);
});

test("Texte gibt es in allen sechs Sprachen mit denselben Schlüsseln", () => {
  const schluessel = Object.keys(P.TEXTE.de).sort();
  for (const s of ["de", "en", "fr", "es", "zh", "ru"]) assert.deepEqual(Object.keys(P.TEXTE[s]).sort(), schluessel, s);
});

test("meldung: was los ist, warum und was jetzt hilft – als reiner Text mit dem Namen des Fischs", () => {
  const e = (seit, futter, wasser) => ({ seit, futter, wasser });
  assert.match(P.meldung("Ayo", P.zustand(e("2026-12-19", "2026-12-19", "2026-12-19"), "2026-12-19"), "de"), /Ayo ist satt/);
  assert.match(P.meldung("Ayo", P.zustand(e("2026-12-19", "2026-12-19", "2026-12-19"), "2026-12-20"), "de"), /Ayo hat Hunger und braucht frisches Wasser/);
  assert.match(P.meldung("Ayo", P.zustand(e("2026-12-19", "2026-12-20", "2026-12-19"), "2026-12-20"), "de"), /braucht frisches Wasser/);
  assert.match(P.meldung("Ayo", P.zustand(e("2026-12-01", "2026-12-01", "2026-12-01"), "2026-12-05"), "de"), /Ayo ist schwach/);
  assert.match(P.meldung("Ayo", P.zustand(e("2025-12-01", "2026-12-19", "2026-12-19"), "2026-12-19"), "de"), /Ayo ist gestorben.*Jahr.*Club/);
});

test("sehnsucht: am Wochenende wie der Aufkleber, sonst ruhig; ohne Sehnsucht leer", () => {
  const e = (seit, t) => ({ seit, futter: t, wasser: t });
  assert.equal(P.sehnsuchtText("Ayo", P.zustand(e("2026-12-19", "2026-12-19"), "2026-12-19"), "de"), "");
  assert.match(P.sehnsuchtText("Ayo", P.zustand(e("2026-12-01", "2026-12-19"), "2026-12-19"), "de"), /Endlich Wochenende/);
  assert.match(P.sehnsuchtText("Ayo", P.zustand(e("2026-12-01", "2026-12-16"), "2026-12-16"), "de"), /Ayo sehnt sich/);
  assert.match(P.sehnsuchtText("Ayo", P.zustand(e("2026-11-01", "2026-12-16"), "2026-12-16"), "de"), /sehr/);
});

test("der Link zum Tanzen ist ein fester https-Link zum RA-Event-Guide Berlin, ohne Kennung des Fischs", () => {
  assert.equal(P.TANZEN, "https://ra.co/events/de/berlin");
});

test("Zeitgefühl: Clownfische empfinden Zeit verschieden (Erbgut rhythmus); Mitte 0,5 = die festen Werte", () => {
  assert.equal(P.zeitgefuehl({ rhythmus: 0.5 }), 1);
  assert.equal(P.zeitgefuehl({ rhythmus: 0 }), 0.5);
  assert.equal(P.zeitgefuehl({ rhythmus: 1 }), 1.5);
  assert.equal(P.zeitgefuehl({ rhythmus: 9 }), 1.5, "Eingabe vom Stick wird geklemmt");
  assert.equal(P.zeitgefuehl(null), 1);
  assert.equal(P.zeitgefuehl({ rhythmus: "x" }), 1);
});

test("mit kurzem Zeitgefühl sehnt sich ein Fisch früher und wird früher schwach, mit langem später", () => {
  const e = { seit: "2026-12-14", futter: "2026-12-17", wasser: "2026-12-19" };
  assert.equal(P.zustand(e, "2026-12-19").sehnsucht, 0);
  assert.equal(P.zustand(e, "2026-12-19", 0.5).sehnsucht, 1, "kurz: ab 4 Tagen");
  assert.equal(P.zustand(e, "2026-12-19", 0.5).stufe, "schwach", "kurz: ab 2 Tagen");
  assert.equal(P.zustand({ seit: "2026-12-09", futter: "2026-12-15", wasser: "2026-12-19" }, "2026-12-19", 1.5).sehnsucht, 0, "lang: erst ab 11 Tagen");
  assert.equal(P.zustand({ seit: "2026-12-09", futter: "2026-12-15", wasser: "2026-12-19" }, "2026-12-19", 1.5).stufe, "bedarf", "lang: schwach erst ab 5 Tagen");
});

test("das Jahr ist für alle gleich: Zeitgefühl ändert die Lebensdauer nicht", () => {
  const e = { seit: "2026-01-01", futter: "2027-01-01", wasser: "2027-01-01" };
  assert.equal(P.zustand(e, "2027-01-01", 0.5).todesgrund, "alter");
  assert.equal(P.zustand(e, "2026-12-31", 1.5).stufe, "gut");
});

test("ankunft nimmt nur Dateinamen wie auf dem Stick an", () => {
  assert.deepEqual(P.ankunft({}, "../boese.json", "2026-12-19"), {});
});
