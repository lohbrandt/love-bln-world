// jagd.js – Fisch-Börse Stufe 2: ein Raubfisch und ein Angler holen Fische aus dem Riff.
// Läuft im Browser (window.Riff3D) und unter Node (require) für die Tests.
//
// new Jagd(seed, welt, dichte = 1, opt = { schnell, sichtX })
//   opt.sichtX  halbe sichtbare Breite in Welteinheiten (die Szene misst sie mit ihrer Kamera; ohne Angabe welt.X_MAX).
//               Das Einzelbild zeigt nur etwa ±1.8 um die Anemone: Raubfisch und Haken richten sich danach.
//   schritt(dt, ein) → { gefressen: { art: "erwachsen" | "jung", nr, platz } | null, geangelt: nr | null }
//     ein = { erwachsene: [{ nr, lage, mut }], junge: [{ platz, lage }], anemone: { x, y, z }, knall }
//     Beide Meldungen stehen genau ein Bild lang da; das Ergebnis und gefressen sind immer dieselben Objekte.
//     Die Szene nimmt das Tier dann aus dem Bestand (leben.beende "raubfisch" / "angler"). Wen sie nicht anbietet
//     (die letzten zwei Erwachsenen), den kann die Jagd nicht holen.
//   koeder  → { x, y, z } solange der Haken hängt und wartet, sonst null (mutige Singles steuern ihn an: boerse.js)
//   haengeAn(koerper)  der Körper des Geangelten fährt mit der Schnur hinauf (nach der Meldung geangelt aufrufen)
//   zeichne(raster, kamera, t), neueDichte(d)
//
// RAUBFISCH (raub: { aktiv, uhr, fisch })
//   Alle 180…360 s kommt er von einem Rand: Fisch3D der Größe 2.6 im Farbband qualle (tiefes bis helles Blau; wasser wäre auf dunklem Grund kaum zu sehen – die Palette ist
//   mit 128 Farben voll, ein eigenes Band gibt es nicht), Höhe 1.2…2.0, Start 2.2 außerhalb des Sichtbaren. Tempo so,
//   dass er das Bild in 9…12 s quert (0.7…2.4 je Sekunde; ein breites Panorama dauert länger).
//   Er schwenkt auf das Opfer (1.4-faches Tempo, mindestens 1.6).
//   Opfer: beim Eintritt gewürfelt, Gewicht je Tier = Abstand zur Anemone − 0.6 (darunter ist es sicher), Junge × 0.7.
//   Bei Abstand unter 0.35 ist es gefressen. Flieht es in die Anemone
//   (Abstand unter 0.6), ist es fort (Kescher) oder dauert die Jagd länger als 20 s, zieht er ohne Beute weiter.
//   Ein Knall verscheucht ihn: er dreht zum nahen Rand ab (1.8-faches Tempo) und frisst nichts mehr.
// ANGLER (angel: { zustand: "fort" | "senkt" | "wartet" | "hebt", uhr, fang })
//   Alle 480…900 s senkt sich eine Schnur (Zeichen |, Haken J) in 4 s auf Höhe 1.5…2.1 (2.4 ist schon der obere
//   Bildrand), 0.6…3.5 neben der Anemone und nie außerhalb des Sichtbaren.
//   Sie wartet bis 12 s. Kommt ein Erwachsener auf unter 0.5 an den Haken, beißt er an; Schnur und Fisch fahren in
//   3 s nach oben aus dem Bild. Beißt keiner, fährt sie leer hoch.
// opt.schnell: die Pausen zwischen den Besuchen sind zehnmal kürzer (die Besuche selbst nicht).
// ZUFALL: eigene Quelle (Seed + 6007). LEISTUNG: alle Puffer im Konstruktor; schritt und zeichne legen nichts an.
(function (wurzel) {
  "use strict";

  const R3 = typeof require === "function"
    ? Object.assign({}, require("./riff.js"), require("./raster.js"), require("./fisch3d.js"), require("./welt.js"))
    : wurzel.Riff3D;
  const zufallsquelle = R3.zufallsquelle || (wurzel.Riff && wurzel.Riff.zufallsquelle);

  const SCHNELL = 10, ZWEI_PI = 2 * Math.PI;
  const RAUB_PAUSE = [180, 360], RAUB_GROESSE = 2.6, RAUB_BAND = "qualle", RAUB_Y = [1.2, 2.0], RAUB_Z = 0.5, RAUB_QUER = [9, 12];
  const RAUB_V = [0.7, 2.4], RAUB_JAGD = 1.4, RAUB_JAGD_MIN = 1.6, RAUB_VOR = 2.2, RAUB_FLUCHT = 1.8, RAUB_WENDE = 3, RAUB_BISS = 0.35, RAUB_GEDULD = 20, RAND = 3.5;
  const SICHER = 0.6, JUNG_GEWICHT = 0.7;
  const ANGEL_PAUSE = [480, 900], ANGEL_Y = [1.5, 2.1], ANGEL_X = [0.6, 3.5], ANGEL_Z = 0.3;
  const SENKEN = 4, WARTEN = 12, HEBEN = 3, BISS = 0.5, UEBER = 0.6, HINAUS = 2, SCHNUR_SCHRITT = 0.12;
  const G_SCHNUR = R3.GLYPHEN.indexOf("|"), G_HAKEN = R3.GLYPHEN.indexOf("J");

  class Jagd {
    constructor(seed, welt, dichte = 1, opt = {}) {
      const W = this.welt = welt || { X_MAX: 6, Z_MIN: -2.8, Z_MAX: 2.5, Y_MAX: 2.4 };
      this.seed = seed >>> 0;
      this.tempo = opt && opt.schnell ? SCHNELL : 1;
      this.zufall = zufallsquelle(this.seed + 6007);
      this.dichte = dichte;
      const sicht = opt && opt.sichtX > 0 ? Math.min(opt.sichtX, W.X_MAX) : W.X_MAX;
      this.rand = Math.min(W.X_MAX + RAND, sicht + RAUB_VOR);
      this.angelX = Math.max(ANGEL_X[0] + 0.3, Math.min(ANGEL_X[1], sicht - 0.3));
      const z = this.zufall;
      this.raub = { aktiv: false, uhr: z.zwischen(RAUB_PAUSE[0], RAUB_PAUSE[1]) / this.tempo, fisch: this.neuerRaubfisch(),
        x: 0, y: 0, z: 0, hx: 1, hy: 0, hz: 0, v: 1.5, hoehe: 1.6, ziel: 1, zeit: 0, satt: false, flieht: false,
        opferArt: "", opferNr: -1, opferPlatz: -1 };
      this.angel = { zustand: "fort", uhr: z.zwischen(ANGEL_PAUSE[0], ANGEL_PAUSE[1]) / this.tempo, t: 0, x: 0, yZiel: 2, fang: null };
      this.haken = { x: 0, y: 0, z: ANGEL_Z };
      this.oben = W.Y_MAX + UEBER;
      this.gefressen = { art: "", nr: -1, platz: -1 };
      this.ergebnis = { gefressen: null, geangelt: null };
      const n = this.schnurMax = Math.ceil((this.oben + HINAUS) / SCHNUR_SCHRITT) + 2;
      this.sP = new Float32Array(n * 3); this.sSx = new Float32Array(n); this.sSy = new Float32Array(n); this.sTz = new Float32Array(n);
    }

    neuerRaubfisch() { return new R3.Fisch3D(RAUB_GROESSE, this.seed + 6011, this.dichte, { palette: RAUB_BAND }); }

    get koeder() { return this.angel.zustand === "wartet" ? this.haken : null; }

    haengeAn(koerper) { if (this.angel.zustand === "hebt") this.angel.fang = koerper || null; }

    neueDichte(d) {
      this.dichte = d;
      const alt = this.raub.fisch, f = this.neuerRaubfisch();
      Object.assign(f.lage, alt.lage); Object.assign(f.schwimm, alt.schwimm);
      this.raub.fisch = f;
    }

    // Opfer würfeln: Gewicht = Abstand zur Anemone − 0.6, Junge × 0.7.
    waehleOpfer(e) {
      const r = this.raub, a = e.anemone, E = e.erwachsene || [], Jg = e.junge || [];
      r.opferArt = ""; r.opferNr = -1; r.opferPlatz = -1;
      if (!a) return;
      let summe = 0;
      for (let i = 0; i < E.length; i++) summe += gewicht(E[i].lage, a, 1);
      for (let i = 0; i < Jg.length; i++) summe += gewicht(Jg[i].lage, a, JUNG_GEWICHT);
      if (!(summe > 0)) return;
      let w = this.zufall() * summe;
      for (let i = 0; i < E.length; i++) {
        const g = gewicht(E[i].lage, a, 1);
        if (g > 0 && (w -= g) <= 0) { r.opferArt = "erwachsen"; r.opferNr = E[i].nr; return; }
      }
      for (let i = 0; i < Jg.length; i++) {
        const g = gewicht(Jg[i].lage, a, JUNG_GEWICHT);
        if (g > 0 && (w -= g) <= 0) { r.opferArt = "jung"; r.opferPlatz = Jg[i].platz; return; }
      }
    }

    opferLage(e) {
      const r = this.raub;
      if (r.opferArt === "erwachsen") { const E = e.erwachsene || []; for (let i = 0; i < E.length; i++) if (E[i].nr === r.opferNr) return E[i].lage; }
      else if (r.opferArt === "jung") { const Jg = e.junge || []; for (let i = 0; i < Jg.length; i++) if (Jg[i].platz === r.opferPlatz) return Jg[i].lage; }
      return null;
    }

    schritt(dt, ein) {
      const erg = this.ergebnis, e = ein || {};
      erg.gefressen = null; erg.geangelt = null;
      dt = Number.isFinite(dt) ? (dt > 0.1 ? 0.1 : dt) : 0;
      if (dt <= 0) return erg;
      this.raubSchritt(dt, e, erg);
      this.angelSchritt(dt, e, erg);
      return erg;
    }

    raubSchritt(dt, e, erg) {
      const r = this.raub, z = this.zufall, rand = this.rand;
      if (!r.aktiv) {
        r.uhr -= dt;
        if (r.uhr > 0) return;
        const von = z() < 0.5 ? -1 : 1;
        r.aktiv = true; r.ziel = -von; r.zeit = 0; r.satt = false; r.flieht = false;
        r.x = von * rand; r.y = r.hoehe = z.zwischen(RAUB_Y[0], RAUB_Y[1]); r.z = RAUB_Z;
        r.hx = -von; r.hy = 0; r.hz = 0;
        const v = 2 * rand / z.zwischen(RAUB_QUER[0], RAUB_QUER[1]);
        r.v = v < RAUB_V[0] ? RAUB_V[0] : v > RAUB_V[1] ? RAUB_V[1] : v;
        this.waehleOpfer(e);
      }
      r.zeit += dt;
      if (e.knall === true && !r.flieht) { r.flieht = true; r.satt = true; r.ziel = r.x >= 0 ? 1 : -1; }
      let ziel = null;
      if (!r.satt && r.opferArt) {
        ziel = this.opferLage(e);
        if (!ziel || r.zeit > RAUB_GEDULD || (e.anemone && abstand(ziel, e.anemone) < SICHER)) { ziel = null; r.opferArt = ""; }
      }
      let tx = r.ziel * (rand + 2), ty = r.hoehe, tz = RAUB_Z, tempo = r.v * (r.flieht ? RAUB_FLUCHT : 1);
      if (ziel) { tx = ziel.x; ty = ziel.y; tz = ziel.z; tempo = Math.max(r.v * RAUB_JAGD, RAUB_JAGD_MIN); }
      const dx = tx - r.x, dy = ty - r.y, dz = tz - r.z, d = Math.hypot(dx, dy, dz);
      if (ziel && d < RAUB_BISS) {
        const g = this.gefressen;
        g.art = r.opferArt; g.nr = r.opferNr; g.platz = r.opferPlatz;
        erg.gefressen = g; r.satt = true; r.opferArt = "";
      } else if (d > 1e-6) {
        const a = 1 - Math.exp(-RAUB_WENDE * dt);
        r.hx += (dx / d - r.hx) * a; r.hy += (dy / d - r.hy) * a; r.hz += (dz / d - r.hz) * a;
        const h = Math.hypot(r.hx, r.hy, r.hz) || 1;
        r.hx /= h; r.hy /= h; r.hz /= h;
        // dicht am Opfer nicht vorbeischießen
        const weg = ziel && d < tempo * dt ? d : tempo * dt;
        r.x += r.hx * weg; r.y += r.hy * weg; r.z += r.hz * weg;
      }
      const L = r.fisch.lage, sw = r.fisch.schwimm, hh = Math.hypot(r.hx, r.hz);
      L.x = r.x; L.y = r.y; L.z = r.z;
      if (hh > 0.03) L.yaw = Math.atan2(-r.hz, r.hx);
      const p = Math.atan2(r.hy, hh > 0.05 ? hh : 0.05);
      L.pitch = p > 0.5 ? 0.5 : p < -0.5 ? -0.5 : p;
      sw.hz = ziel || r.flieht ? 1.8 : 1.1; sw.effort = ziel || r.flieht ? 1.3 : 0.8;
      sw.phase += ZWEI_PI * sw.hz * dt; if (sw.phase > ZWEI_PI) sw.phase -= ZWEI_PI;
      if (r.zeit > 1 && r.x * r.ziel > rand) {
        r.aktiv = false; r.opferArt = "";
        r.uhr = z.zwischen(RAUB_PAUSE[0], RAUB_PAUSE[1]) / this.tempo;
      }
    }

    angelSchritt(dt, e, erg) {
      const a = this.angel, z = this.zufall, H = this.haken;
      if (a.zustand === "fort") {
        a.uhr -= dt;
        if (a.uhr > 0) return;
        const ax = e.anemone ? e.anemone.x : 0;
        a.zustand = "senkt"; a.t = 0; a.fang = null;
        a.x = ax + (z() < 0.5 ? -1 : 1) * z.zwischen(ANGEL_X[0], this.angelX);
        a.yZiel = z.zwischen(ANGEL_Y[0], ANGEL_Y[1]);
        H.x = a.x; H.z = ANGEL_Z; H.y = this.oben;
        return;
      }
      a.t += dt;
      if (a.zustand === "senkt") {
        const t = a.t / SENKEN;
        H.y = this.oben + (a.yZiel - this.oben) * (t < 1 ? t : 1);
        if (t >= 1) { a.zustand = "wartet"; a.t = 0; }
      } else if (a.zustand === "wartet") {
        const E = e.erwachsene || [];
        for (let i = 0; i < E.length; i++) {
          if (abstand(E[i].lage, H) < BISS) { erg.geangelt = E[i].nr; a.zustand = "hebt"; a.t = 0; return; }
        }
        if (a.t >= WARTEN) { a.zustand = "hebt"; a.t = 0; }
      } else {
        const t = a.t / HEBEN, s = t < 1 ? t * t : 1;
        H.y = a.yZiel + (this.oben + HINAUS - a.yZiel) * s;
        const f = a.fang;
        if (f) {      // der Fisch hängt kopfüber am Haken und zappelt
          const L = f.lage;
          L.x = H.x; L.y = H.y - 0.25; L.z = H.z; L.pitch = 1.2; L.yaw += 6 * dt;
          f.schwimm.phase += ZWEI_PI * 4 * dt; if (f.schwimm.phase > ZWEI_PI) f.schwimm.phase -= ZWEI_PI;
        }
        if (t >= 1) {
          a.zustand = "fort"; a.fang = null;
          a.uhr = z.zwischen(ANGEL_PAUSE[0], ANGEL_PAUSE[1]) / this.tempo;
        }
      }
    }

    zeichne(raster, kamera, t) {
      if (this.raub.aktiv) this.raub.fisch.zeichne(raster, kamera, t);
      const a = this.angel;
      if (a.zustand === "fort") return;
      const H = this.haken, P = this.sP;
      let n = 0;
      for (let y = H.y; y <= this.oben + HINAUS && n < this.schnurMax; y += SCHNUR_SCHRITT, n++) { P[n * 3] = H.x; P[n * 3 + 1] = y; P[n * 3 + 2] = H.z; }
      kamera.projiziere(P, n, this.sSx, this.sSy, this.sTz);
      const farbe = R3.farbe("plankton", 0.75), hell = R3.farbe("weiss", 0.9);
      for (let i = 1; i < n; i++) raster.setze(this.sSx[i], this.sSy[i], this.sTz[i], G_SCHNUR, farbe, R3.ART_LEER);
      if (n > 0) raster.setze(this.sSx[0], this.sSy[0], this.sTz[0] - 0.2, G_HAKEN, hell, R3.ART_LEER);
      if (a.fang) a.fang.zeichne(raster, kamera, t);
    }
  }

  function abstand(p, q) { return Math.hypot(p.x - q.x, p.y - q.y, p.z - q.z); }
  function gewicht(lage, anemone, faktor) { const g = (abstand(lage, anemone) - SICHER) * faktor; return g > 0 ? g : 0; }

  const API = { Jagd };
  if (typeof module !== "undefined" && module.exports) module.exports = API;
  else wurzel.Riff3D = Object.assign(wurzel.Riff3D || {}, API);
})(typeof window !== "undefined" ? window : this);
