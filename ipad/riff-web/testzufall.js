// testzufall.js – Nur für Tests: ersetzt Math.random durch eine Zufallsquelle mit Seed, damit Yuka
// (würfelt mit Math.random) wiederholbar läuft. Wird nicht ausgeliefert (nicht in sw.js).
"use strict";
const { zufallsquelle } = require("./riff.js");

function festerZufall(seed) {
  const orig = Math.random;
  const z = zufallsquelle(seed >>> 0 || 1);
  Math.random = () => z();
  return () => { Math.random = orig; };
}

module.exports = { festerZufall };
