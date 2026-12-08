// Tests für die Einbindung von Yuka (yuka.min.js) und den Test-Zufall (testzufall.js).
// Aufruf: node --test ipad/riff-web/*.test.js
const test = require("node:test");
const assert = require("node:assert/strict");
const { festerZufall } = require("./testzufall.js");

test("Yuka lädt in Node und hat die gebrauchten Bausteine", () => {
  const Y = require("./yuka.min.js");
  for (const n of ["Vehicle", "SteeringBehavior", "WanderBehavior", "ArriveBehavior", "SeparationBehavior", "CohesionBehavior", "AlignmentBehavior", "Vector3"])
    assert.equal(typeof Y[n], "function", n);
});

test("festerZufall macht Math.random wiederholbar und stellt es wieder her", () => {
  const orig = Math.random;
  const zurueck = festerZufall(9); const a = [Math.random(), Math.random()]; zurueck();
  const z2 = festerZufall(9); const b = [Math.random(), Math.random()]; z2();
  assert.deepEqual(a, b);
  assert.equal(Math.random, orig);
});

test("sw.js liefert yuka.min.js aus", () => {
  assert.ok(require("./sw.js").DATEIEN.includes("yuka.min.js"));
});
