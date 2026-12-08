// Tests für register.js (Geburten- und Sterberegister der Fisch-Börse als Zeilen, Schalter der Börse, Speichern).
// Aufruf: node --test ipad/riff-web/*.test.js
const test = require("node:test");
const assert = require("node:assert/strict");
const R = require("./register.js");
const L = require("./leben.js");

function bestand() {
  const l = new L.Leben(41), [a, b, c, d, e] = l.erwachsene;
  for (let i = 0; i < 600; i++) l.schritt(0.1);
  const k1 = l.geburt(a, b), k2 = l.geburt(a, b);
  for (let i = 0; i < 6000; i++) l.schritt(0.1);
  l.beende(k2, "raubfisch"); l.beende(c, "angler"); l.beende(d, "mitgenommen"); l.beende(e, "wanderschaft");
  a.paarungen = 2; b.paarungen = 1;
  return { l, a, b, c, d, e, k1, k2 };
}

test("Kopf nennt lebend, geboren, gestorben und die höchste Generation", () => {
  const { l } = bestand();
  assert.equal(R.registerZeilen(l.register, l.zeit).kopf, "lebend 3 · geboren 2 · gestorben 4 · Generation 1");
});

test("Zeilen: Lebende zuerst, Eltern mit Namen, Art des Endes in Worten", () => {
  const { l, a, b, c, d, e, k1, k2 } = bestand();
  const z = R.registerZeilen(l.register, l.zeit).zeilen;
  assert.equal(z.length, 7);
  const von = (w) => z.findIndex((s) => s.startsWith("#" + w.nr + " " + w.name + " "));
  for (const w of [a, b, k1]) assert.ok(von(w) >= 0 && von(w) < 3, w.name);
  for (const w of [c, d, e, k2]) assert.ok(von(w) >= 3, w.name);
  assert.equal(z[von(k1)], `#${k1.nr} ${k1.name} · Gen 1 · von #${a.nr} ${a.name} und #${b.nr} ${b.name} · geboren vor 10 min · lebt`);
  assert.ok(z[von(a)].includes(" · Gen 0 · zugewandert · ") && z[von(a)].endsWith(" · 2 Paarungen · lebt"), z[von(a)]);
  assert.ok(z[von(b)].endsWith(" · 1 Paarung · lebt"));
  assert.ok(z[von(k2)].endsWith(" · Raubfisch nach 10 min"), z[von(k2)]);
  assert.ok(z[von(c)].includes(" · Angler nach "));
  assert.ok(z[von(d)].includes(" · mitgenommen nach "));
  assert.ok(z[von(e)].includes(" · Wanderschaft nach "));
});

test("ein Rückkehrer steht als zurückgekehrt da; fehlt ein Elter im Register, bleibt die Nummer", () => {
  const { l, a } = bestand();
  const z1 = l.wandertZu(L.ausDatei(L.alsDatei(a)));
  const kind = l.geburt(a, z1);
  l.eintraege.splice(l.eintraege.indexOf(a), 1);
  const z = R.registerZeilen(l.register, l.zeit).zeilen;
  assert.ok(z.some((s) => s.startsWith("#" + z1.nr + " ") && s.includes(" · zurückgekehrt · ")));
  assert.ok(z.some((s) => s.startsWith("#" + kind.nr + " ") && s.includes(` · von #${a.nr} und #${z1.nr} ${z1.name} · `)));
});

test("höchstens 40 Zeilen; Namen bleiben Text", () => {
  const l = new L.Leben(42), a = l.erwachsene[0];
  a.name = "<b>x</b>";
  for (let i = 0; i < 80; i++) l.beende(l.geburt(a, l.erwachsene[1]), "wanderschaft");
  const { zeilen } = R.registerZeilen(l.register, l.zeit);
  assert.equal(zeilen.length, 40);
  assert.ok(zeilen.some((s) => s.includes("#" + a.nr + " <b>x</b> ")));
  const el = { children: [], set textContent(v) { this.children = []; this.text = v; }, appendChild(k) { this.children.push(k); } };
  const dok = { createElement: (art) => ({ art, set textContent(v) { this.text = v; }, set innerHTML(v) { throw new Error("kein HTML"); } }) };
  R.zeigeRegister(el, l.register, l.zeit, dok);
  assert.equal(el.children.length, 42);
  assert.equal(el.children[41].text, L.HINWEIS);
  assert.ok(el.children.some((k) => k.text && k.text.includes("<b>x</b>")));
});

test("kaputtes Register macht keinen Fehler", () => {
  for (const r of [null, undefined, {}, { eintraege: 5 }, { eintraege: [null, 3, {}] }]) {
    const e = R.registerZeilen(r, 0);
    assert.equal(typeof e.kopf, "string");
    assert.ok(Array.isArray(e.zeilen));
  }
});

test("Schalter: Börse immer an, ?boerse=0 aus, ?boerse schnell; Stand aus dem Speicher", () => {
  const sp = { getItem: (k) => (k === "riff.boerse" ? "STAND" : null) };
  assert.deepEqual(R.boerseOptionen("", sp), { boerse: true, boerseSchnell: false, stand: "STAND" });
  assert.deepEqual(R.boerseOptionen("?laichen&boerse", sp), { boerse: true, boerseSchnell: true, stand: "STAND" });
  assert.deepEqual(R.boerseOptionen("?boerse=0", sp), { boerse: false, boerseSchnell: false, stand: null });
  assert.deepEqual(R.boerseOptionen("?boerse", { getItem: () => { throw new Error("gesperrt"); } }), { boerse: true, boerseSchnell: true, stand: null });
  assert.deepEqual(R.boerseOptionen("?boerse", null), { boerse: true, boerseSchnell: true, stand: null });
});

test("merke schreibt den Bestand in den Speicher und verträgt einen vollen Speicher", () => {
  const l = new L.Leben(43), ablage = {};
  assert.equal(R.merke({ leben: l }, { setItem: (k, v) => { ablage[k] = v; } }), true);
  assert.equal(L.Leben.laden(ablage["riff.boerse"], 1).erwachsene[0].name, l.erwachsene[0].name);
  assert.equal(R.merke({ leben: l }, { setItem: () => { throw new Error("voll"); } }), false);
  assert.equal(R.merke({}, { setItem: () => {} }), false);
  assert.equal(R.merke(null, null), false);
});
