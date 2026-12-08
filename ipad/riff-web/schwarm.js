// schwarm.js – ein kleiner Fischschwarm für das Panorama: hält zusammen, zieht über die ganze Breite,
// spritzt beim Knall auseinander und folgt der Regie (Sammeln im Aufbau, Auseinanderstieben bei der Rückkehr).
// Läuft im Browser (window.Riff3D) und unter Node (require) für die Tests.
//
// new Schwarm(seed, welt, { anzahl = 3, groesse = 0.6, palette, heimX = 0 }, dichte = 1)
//   fische: Fisch3D[]   (Farbe aus opt.palette)
//   schritt(dt, k, ein)   ein = { taktAn, takt, schlaege, bpm, musik, knall, regie, monitore }
//   zeichne(raster, kamera, t), neueDichte(d)
//
// BEWEGUNG (eigener Bewegungskern mit der Welt): Zusammenhalt 0.8, Ausrichtung 0.6, Trennung 0.3, Wandern 0.6,
//   Heimzug 1 um eine Mitte, die mit 0.15/s über die Breite wandert und an den Rändern umkehrt. Tempo 0.6,
//   bei schnellen Tracks 0.9; Schwanzschlag im Takt.
// GLEICHTAKT: mit Musik (taktAn, bpm) schlagen alle Fische im selben Moment auf dem Schlag, wie die Clownfische.
// KNALL: jeder bekommt einen Stoß von der Schwarmmitte weg, 1.5 s lang kein Zusammenhalt.
// WELLE: erreicht die Front einen Fisch, hüpft er (Stoß 1.5 nach oben).
// REGIE: Aufbau → Ring um den Sammelpunkt des Monitors (0.5 über dem der Clownfische); Rückkehr → Stoß davon weg,
//   danach frei und schnell, solange `wild` anhält; Stille → sie treiben nur noch.
(function (wurzel) {
  "use strict";

  const R3 = typeof require === "function"
    ? Object.assign({}, require("./bewegung.js"), require("./fisch3d.js"), require("./regie.js"), require("./riff.js"))
    : wurzel.Riff3D;
  const zufallsquelle = R3.zufallsquelle || (wurzel.Riff && wurzel.Riff.zufallsquelle);

  const TEMPO = 0.6, TEMPO_SCHNELL = 0.9, TEMPO_STILLE = 0.1, TEMPO_SAMMELN = 1.5, TEMPO_WILD = 2.4, KRAFT = 2.5;
  const TRENNUNG = 0.3;   // klein: mit dem Nachbarradius 3 wirkt die Trennung weit
  const HEIM_V = 0.15, HEIM_R = 2.5, HEIM_Y = 1.7, HEIM_Z = 0.3, HEIM_RAND = 2.5;
  const SCHRECK_S = 1.5, SCHRECK_STOSS = 2.2, SCHRECK_TEMPO = 2.2;
  const PUNKT_HOEHER = 0.5, LENK = { gewicht: 2.5, stoss: 3, ring: 0.9 };
  const TAU_YAW = 0.25, TAU_PITCH = 0.4, ZWEI_PI = 2 * Math.PI;
  const klemme = (x, lo, hi) => (x < lo ? lo : x > hi ? hi : x);
  const ZUG_PHASE = 4;      // wie verhalten.js: so schnell rastet der Schwanzschlag auf den Takt ein
  const WELLE_HUPF = 1.5;   // Stoß nach oben, wenn die Welle den Fisch erreicht
  // Welle (regie.welleX): die Front hat x in diesem Bild erreicht (sie läuft von links nach rechts)
  const erreicht = (x, w, v) => w === w && x <= w && (v !== v || x > v);
  const winkel = (a) => Math.atan2(Math.sin(a), Math.cos(a));

  class Schwarm {
    constructor(seed, welt, opt = {}, dichte = 1) {
      const o = opt || {}, n = o.anzahl > 0 ? Math.round(o.anzahl) : 3;
      this.seed = seed; this.welt = welt;
      this.groesse = o.groesse > 0 ? o.groesse : 0.6;
      this.palette = o.palette || null;
      const z = this.zufall = zufallsquelle((seed >>> 0) || 1);
      const grenze = Math.max(0, welt.X_MAX - HEIM_RAND);
      this.heimX = klemme(+o.heimX || 0, -grenze, grenze);
      this.heimRichtung = z() < 0.5 ? -1 : 1;
      const b = this.bewegung = new R3.Bewegung(welt);
      this.fische = []; this.ids = [];
      this.eigen = new Float64Array(n);
      for (let i = 0; i < n; i++) {
        const f = new R3.Fisch3D(this.groesse, seed * 7 + i, dichte, { palette: this.palette });
        const x = this.heimX + 0.5 * (i - (n - 1) / 2), y = HEIM_Y + 0.25 * (i % 2), zz = HEIM_Z + 0.2 * ((i % 3) - 1);
        const id = b.neuesTier({ x, y, z: zz, maxTempo: TEMPO, maxKraft: KRAFT, halb: 0.24 * this.groesse, nachbar: 3,
          wander: { radius: 0.5, abstand: 1.0, zittern: 3 } });
        b.gewicht(id, "welt", 1, 0.01); b.welt(id, false);
        f.lage.x = x; f.lage.y = y; f.lage.z = zz; f.lage.yaw = this.heimRichtung > 0 ? 0 : Math.PI;
        f.schwimm.phase = z() * ZWEI_PI;
        // eigener Rhythmus ohne Musik: Schwanzfrequenz × 0.92…1.08 (aus der Startphase, ohne neuen Zufall)
        this.eigen[i] = 0.92 + 0.16 * f.schwimm.phase / ZWEI_PI;
        this.fische.push(f); this.ids.push(id);
      }
      this.schreck = 0; this.imAufbau = false; this.welleVorher = NaN; this.doppelt = false;
      this.punkt = { x: this.heimX, y: 1.5 + PUNKT_HOEHER, z: 0.5 };
    }

    schritt(dt, k, ein) {
      dt = Number.isFinite(dt) ? klemme(dt, 0, 0.1) : 0;
      if (dt <= 0) return this;
      const e = ein || {}, b = this.bewegung, n = this.ids.length, reg = e.regie || null, welt = this.welt;
      const welle = reg ? reg.welleX : NaN, welleVor = this.welleVorher;
      this.welleVorher = welle;
      const aufbau = !!reg && reg.abschnitt === "aufbau", rueckkehr = !!reg && reg.rueckkehr;
      const stille = reg ? reg.abschnitt === "stille" : (k && k.stille > 4);
      const wild = reg ? reg.wild : 0, schnell = !!reg && reg.schnell;

      let mx = 0, my = 0, mz = 0;
      for (let i = 0; i < n; i++) { const l = b.lage(this.ids[i]); mx += l.x; my += l.y; mz += l.z; }
      mx /= n; my /= n; mz /= n;

      // Knall: auseinander (im Aufbau und kurz nach der Rückkehr ist er der Drop, kein Schreck)
      if (e.knall && !aufbau && !rueckkehr && wild <= 0.5) {
        this.schreck = SCHRECK_S;
        for (let i = 0; i < n; i++) {
          const l = b.lage(this.ids[i]);
          let dx = l.x - mx, dy = l.y - my, dz = l.z - mz, d = Math.hypot(dx, dy, dz);
          if (d < 1e-3) { dx = Math.cos(2.1 * i); dy = 0.2; dz = Math.sin(2.1 * i); d = Math.hypot(dx, dy, dz); }
          b.stoss(this.ids[i], SCHRECK_STOSS * dx / d, SCHRECK_STOSS * Math.abs(dy) / d, SCHRECK_STOSS * dz / d);
        }
      } else if (this.schreck > 0) this.schreck -= dt;

      // Heimmitte wandert über die Breite (nicht in Stille und Aufbau)
      const grenze = Math.max(0, welt.X_MAX - HEIM_RAND);
      if (!stille && !aufbau) {
        this.heimX += this.heimRichtung * HEIM_V * (schnell ? 1.5 : 1) * dt;
        if (this.heimX > grenze) { this.heimX = grenze; this.heimRichtung = -1; }
        else if (this.heimX < -grenze) { this.heimX = -grenze; this.heimRichtung = 1; }
      }

      if (aufbau && !this.imAufbau) {
        R3.sammelpunkt(mx, e.monitore || OHNE, this.punkt);
        this.punkt.y += PUNKT_HOEHER;
      }
      const warImAufbau = this.imAufbau;
      this.imAufbau = aufbau;

      const erschrocken = this.schreck > 0, frei = 1 - klemme(wild, 0, 1);
      let tempo = stille ? TEMPO_STILLE : schnell ? TEMPO_SCHNELL : TEMPO;
      if (aufbau) tempo = TEMPO_SAMMELN;
      else if (erschrocken) tempo = SCHRECK_TEMPO;
      if (!aufbau && TEMPO_WILD * wild > tempo) tempo = TEMPO_WILD * wild;
      for (let i = 0; i < n; i++) {
        const id = this.ids[i];
        if (aufbau || (rueckkehr && warImAufbau)) R3.lenke(b, id, reg, this.punkt, LENK);
        if (aufbau) {
          b.gewicht(id, "wander", 0.1, 0.5); b.gewicht(id, "heim", 0, 0.5);
          b.gewicht(id, "zusammenhalt", 0.2, 0.5); b.gewicht(id, "ausrichtung", 0, 0.5);
        } else {
          if (!rueckkehr) b.gewicht(id, "ablauf", 0, 0.3);
          const ruhig = stille ? 0.3 : 1;
          b.gewicht(id, "wander", (0.6 + 0.4 * wild) * ruhig, 0.5);
          b.gewicht(id, "heim", erschrocken ? 0.2 : frei, 0.5);
          b.gewicht(id, "zusammenhalt", erschrocken ? 0 : 0.8 * frei, erschrocken ? 0.05 : 0.5);
          b.gewicht(id, "ausrichtung", erschrocken ? 0 : 0.6 * frei, 0.5);
        }
        b.gewicht(id, "trennung", TRENNUNG, 0.3);
        b.heim(id, this.heimX, HEIM_Y, HEIM_Z, HEIM_R, 0.4, 1.5);
        b.tempo(id, tempo, erschrocken || wild > 0 ? 3 * KRAFT : KRAFT);
        if (!aufbau && erreicht(b.lage(id).x, welle, welleVor)) b.stoss(id, 0, WELLE_HUPF, 0);
      }
      b.schritt(dt);

      // Fische: Lage, Blick in Schwimmrichtung, Schwanzschlag im Takt
      const aY = 1 - Math.exp(-dt / TAU_YAW), aP = 1 - Math.exp(-dt / TAU_PITCH);
      // Gleichtakt (wie verhalten.js): mit Musik schlagen alle Fische auf dem Schlag, Ziel π/2 + 2π·vielfach·takt;
      // vielfach 2 bei ≤ 90 BPM, 1 ab 100 BPM, dazwischen bleibt es (Hysterese)
      if (e.bpm > 0) { if (e.bpm <= 90) this.doppelt = true; else if (e.bpm >= 100) this.doppelt = false; }
      const vielfach = this.doppelt ? 2 : 1, gleich = !!e.taktAn && e.bpm > 0 && !stille;
      const zug = gleich ? Math.min(1, ZUG_PHASE * dt) : 0, takt = +e.takt || 0;
      const hz = stille ? 0.7 : gleich ? klemme(vielfach * e.bpm / 60, 0.6, 3) : e.bpm > 0 ? klemme(e.bpm / 60, 0.6, 3) : 1.4;
      const hoehe = k ? +k.hoehe || 0 : 0;
      for (let i = 0; i < n; i++) {
        const f = this.fische[i], L = f.lage, l = b.lage(this.ids[i]), sw = f.schwimm;
        L.x = l.x; L.y = l.y; L.z = l.z;
        const vh = Math.hypot(l.vx, l.vz), v = Math.hypot(vh, l.vy);
        if (vh > 0.03) L.yaw = winkel(L.yaw + winkel(Math.atan2(-l.vz, l.vx) - L.yaw) * aY);
        L.pitch += (klemme(Math.atan2(l.vy, vh > 0.05 ? vh : 0.05), -0.5, 0.5) - L.pitch) * aP;
        sw.hz += ((gleich ? hz : hz * this.eigen[i]) - sw.hz) * aY;
        sw.effort += (klemme(0.4 + 0.8 * v, 0.3, 2) - sw.effort) * aY;
        sw.phase += ZWEI_PI * sw.hz * dt;
        if (zug > 0) sw.phase += winkel(0.5 * Math.PI + ZWEI_PI * vielfach * takt - sw.phase) * zug;
        if (sw.phase > ZWEI_PI) sw.phase -= ZWEI_PI; else if (sw.phase < 0) sw.phase += ZWEI_PI;
        f.glanz += (0.25 + 0.75 * hoehe - f.glanz) * aY;
      }
      return this;
    }

    zeichne(raster, kamera, t) {
      for (let i = 0; i < this.fische.length; i++) this.fische[i].zeichne(raster, kamera, t);
    }

    // Neue Punktdichte: Fische neu anlegen, Lage und Schwimmen übernehmen.
    neueDichte(d) {
      for (let i = 0; i < this.fische.length; i++) {
        const alt = this.fische[i], f = new R3.Fisch3D(this.groesse, this.seed * 7 + i, d, { palette: this.palette });
        Object.assign(f.lage, alt.lage); Object.assign(f.schwimm, alt.schwimm); f.glanz = alt.glanz;
        this.fische[i] = f;
      }
    }
  }
  const OHNE = [];

  const API = { Schwarm };
  if (typeof module !== "undefined" && module.exports) module.exports = API;
  else wurzel.Riff3D = Object.assign(wurzel.Riff3D || {}, API);
})(typeof window !== "undefined" ? window : this);
