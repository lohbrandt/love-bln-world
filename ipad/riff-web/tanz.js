// tanz.js – Paartanz für zwei Tiere (Clownfische, Seepferdchen): Figuren im Takt, gespiegelt zur Mitte.
// Läuft im Browser (window.Riff3D) und unter Node (require) für die Tests.
//
// EIN- UND AUSGABE
//   schritt(dt, takt, mitte, staerke): takt = { taktAn, takt, schlaege, bpm } (wie qualleEin), mitte =
//   { x, y, z, vx, vy, vz } (wandert, z. B. ein eigenes Yuka-Tier), staerke 0…1.4 (Höhepunkt 1.4: weiter).
//   Liefert soll (x, y, z je Tier), sollV (Ableitung von soll) und yaw (Blick je Tier, yaw 0 → +x, +90° → −z).
//
// GEOMETRIE
//   Tier 0 = mitte + (d/2)·(cos φ, ·, sin φ), Tier 1 gespiegelt (mitte − …); beide auf Höhe mitte.y + oy.
//   So gilt immer soll0 + soll1 = 2·mitte in x und z.
//
// FIGUREN (d in Körperlängen L, b = Schläge seit Figurbeginn, N = 4 oder 8 Schläge)
//   kreisen     d 0.8, φ dreht (eine Runde je 4/tempo Schläge, Bahntempo ≤ 1.5/s), Blick auf der Bahn
//   seite       d 0.6, quer zur Richtung θ, beide schauen in Richtung θ, Höhe wippt ±0.06 auf dem Schlag
//   vorzurueck  d 1.0 + 0.2·cos(π b) (nah: Nasen stupsen): auf jedem Schlag ein Wendepunkt (nah/fern), Blick zueinander
//   spirale     d 0.7, φ dreht wie kreisen, Höhe sin²(π b/N)·0.35 (aufrecht 0.3)
//   trennen     d 0.8 + 1.2·sin(π b/N), N immer 8, Blick zueinander; zurück auf der nächsten Eins
//   Mit taktAn wechselt die Figur nur auf der Eins ((schlaege − 1) % 4 = 0), sobald N Schläge um sind;
//   ohne Takt nach N s (eigene Uhr 1 Schlag/s). Die Schlaguhr läuft stetig (Phase weich zum Raster gezogen),
//   darum springt beim Abreißen des Takts nichts. Neue Figur: 2 s Überblendung (smoothstep) von d, φ
//   (kürzester Winkel), oy und Blickgewicht; währenddessen heißt die alte `vorher`. Während einer
//   Überblendung wechselt nichts (bei schnellem Takt wartet die Figur bis zur nächsten Eins).
//   aufrecht (Seepferdchen): yaw höchstens ±0.6 vom Blick zueinander.
//
// `schritt` legt nichts an; alle Puffer entstehen im Konstruktor.
(function (wurzel) {
  "use strict";

  const zufallsquelle = typeof require === "function" ? require("./riff.js").zufallsquelle
    : (wurzel.Riff3D && wurzel.Riff3D.zufallsquelle) || wurzel.Riff.zufallsquelle;

  const FIGUREN = ["kreisen", "seite", "vorzurueck", "spirale", "trennen"];
  const KREISEN = 0, SEITE = 1, VORZURUECK = 2, SPIRALE = 3, TRENNEN = 4;
  const BLICK = [0.3, 0, 1, 0.3, 1];         // Anteil „Blick zueinander“ je Figur (Rest: Blick in Laufrichtung; seite: fest in Richtung θ)
  const BLEND_S = 2, BAHN_MAX = 1.5, ZUG = 3, AUFRECHT_MAX = 0.6;
  const ZWEI_PI = 2 * Math.PI;
  const winkel = (a) => Math.atan2(Math.sin(a), Math.cos(a));
  const klemme = (x, lo, hi) => (x < lo ? lo : x > hi ? hi : x);

  class Paartanz {
    constructor(seed, opt = {}) {
      this.laenge = opt.laenge > 0 ? opt.laenge : 1;
      this.tempo = opt.tempo > 0 ? opt.tempo : 1;
      this.aufrecht = !!opt.aufrecht;
      this.zufall = zufallsquelle((seed >>> 0) || 1);
      this.soll = new Float64Array(6);
      this.sollV = new Float64Array(6);
      this.yaw = new Float64Array(2);
      this.lauf = new Float64Array(2);        // Blick in Laufrichtung (bleibt bei Stillstand)
      this.pos = 0;                            // stetige Schlaguhr
      this.letzterSchlag = -1;
      this.zeitFigur = 0;
      // zwei Plätze: neu (aktuell) und alt (blendet aus)
      this.fig = new Int8Array([KREISEN, -1]);
      this.start = new Float64Array(2);       // pos bei Figurbeginn
      this.theta = new Float64Array(2);
      this.phi = new Float64Array(2);         // laufender Winkel (kreisen, spirale)
      this.dauer = new Float64Array([4, 4]);  // N Schläge
      this.einsSeit = 0;                      // Schläge seit Figurbeginn, gezählt an echten Schlägen
      this.blend = 1;                         // 0…1 seit dem Wechsel
      this.figur = FIGUREN[KREISEN];
      this.vorher = "";
      this.erst = true;
      this.dphi = 0;                          // Winkelabstand neu − alt, stetig nachgeführt (kein Umklappen bei ±π)
      this.theta[0] = this.zufall() * ZWEI_PI; this.phi[0] = this.theta[0];
      this.f = new Float64Array(4);           // Arbeitsplatz: d, φ, oy, blick
      this.g = new Float64Array(4);
    }

    wechsle() {
      const r = this.zufall;
      let neu = Math.floor(r() * (FIGUREN.length - 1));
      if (neu >= this.fig[0]) neu++;
      this.fig[1] = this.fig[0]; this.start[1] = this.start[0]; this.theta[1] = this.theta[0];
      this.phi[1] = this.phi[0]; this.dauer[1] = this.dauer[0];
      this.fig[0] = neu; this.start[0] = this.pos; this.dauer[0] = neu === TRENNEN || r() < 0.5 ? 8 : 4;   // trennen immer 8 Schläge (sonst zu schnell)
      this.theta[0] = this.phi[1] + (r() - 0.5) * 1.2;    // in der Nähe der bisherigen Lage
      this.phi[0] = this.theta[0];
      this.blend = 0; this.einsSeit = 0; this.zeitFigur = 0; this.dphi = winkel(this.phi[0] - this.phi[1]);
      this.figur = FIGUREN[neu]; this.vorher = FIGUREN[this.fig[1]];
    }

    // Form der Figur im Platz k: schreibt d, φ, oy, blick nach aus.
    form(k, dt, rate, weite, aus) {
      const L = this.laenge * weite, fig = this.fig[k], b = this.pos - this.start[k], N = this.dauer[k];
      let d = 0.8 * L, oy = 0;
      if (fig === KREISEN || fig === SPIRALE) {
        d = (fig === KREISEN ? 0.8 : 0.7) * L;
        const om = Math.min(ZWEI_PI * this.tempo * rate / 4, BAHN_MAX / (0.5 * d));
        this.phi[k] += om * dt;
        if (fig === SPIRALE) {
          const s = Math.sin(Math.PI * klemme(b / N, 0, 1));
          oy = (this.aufrecht ? 0.3 : 0.35 * weite) * s * s;
        }
      } else if (fig === SEITE) {
        d = 0.6 * L; this.phi[k] = this.theta[k] + Math.PI / 2; oy = 0.06 * Math.sin(Math.PI * b);
      } else if (fig === VORZURUECK) {
        d = L * (1.0 + 0.2 * Math.cos(Math.PI * b)); this.phi[k] = this.theta[k];
      } else {
        d = L * (0.8 + 1.2 * Math.sin(Math.PI * klemme(b / N, 0, 1))); this.phi[k] = this.theta[k];
      }
      aus[0] = d; aus[1] = this.phi[k]; aus[2] = this.aufrecht && oy > 0.4 ? 0.4 : oy; aus[3] = BLICK[fig];
    }

    schritt(dt, takt, mitte, staerke) {
      dt = Number.isFinite(dt) ? klemme(dt, 0, 0.1) : 0;
      const t = takt || {}, m = mitte || {};
      const mit = t.taktAn === true && t.bpm > 0;
      const rate = mit ? t.bpm / 60 : 1;
      const weite = klemme(Number.isFinite(staerke) ? staerke : 1, 0.7, 1.4);
      // Schlaguhr: stetig, Phase weich zum Raster
      this.pos += rate * dt;
      if (mit) {
        const ziel = (t.schlaege - 1) + (t.takt || 0);
        const fehler = winkel(ZWEI_PI * (ziel - this.pos)) / ZWEI_PI;
        this.pos += fehler * Math.min(1, ZUG * dt);
      }
      // Wechsel: auf der Eins (mit Takt) oder nach Zeit
      this.zeitFigur += dt;
      if (mit) {
        if (t.schlaege !== this.letzterSchlag) {
          if (this.letzterSchlag >= 0) this.einsSeit++;
          this.letzterSchlag = t.schlaege;
          if ((t.schlaege - 1) % 4 === 0 && this.einsSeit >= this.dauer[0] && this.blend >= 1) this.wechsle();
        }
      } else {
        this.letzterSchlag = -1;
        if (this.zeitFigur >= this.dauer[0] && this.blend >= 1) this.wechsle();   // 1 Schlag/s: N Schläge = N s
      }
      if (this.blend < 1) {
        this.blend = Math.min(1, this.blend + dt / BLEND_S);
        if (this.blend >= 1) { this.vorher = ""; this.fig[1] = -1; }
      }

      const f = this.f, g = this.g;
      this.form(0, dt, rate, weite, f);
      if (this.fig[1] >= 0) {
        this.form(1, dt, rate, weite, g);
        const u = this.blend, w = u * u * (3 - 2 * u);
        f[0] = g[0] + (f[0] - g[0]) * w;
        this.dphi += winkel(f[1] - g[1] - this.dphi);
        f[1] = g[1] + this.dphi * w;
        f[2] = g[2] + (f[2] - g[2]) * w;
        f[3] = g[3] + (f[3] - g[3]) * w;
      }
      // seite: beide schauen in Richtung θ (yaw −θ); der Anteil blendet mit der Figur ein und aus
      let fest = 0, richtung = 0;
      const neuAnteil = this.fig[1] >= 0 ? this.blend * this.blend * (3 - 2 * this.blend) : 1;
      if (this.fig[0] === SEITE) { fest = neuAnteil; richtung = -this.theta[0]; }
      else if (this.fig[1] === SEITE) { fest = 1 - neuAnteil; richtung = -this.theta[1]; }
      const h = 0.5 * f[0], cx = Math.cos(f[1]) * h, cz = Math.sin(f[1]) * h;
      const mx = +m.x || 0, my = +m.y || 0, mz = +m.z || 0;
      const s = this.soll, v = this.sollV;
      const x0 = mx + cx, z0 = mz + cz, x1 = mx - cx, z1 = mz - cz, y = my + f[2];
      if (this.erst || dt <= 0) {
        v[0] = v[3] = +m.vx || 0; v[1] = v[4] = +m.vy || 0; v[2] = v[5] = +m.vz || 0;
        this.erst = false;
      } else {
        v[0] = (x0 - s[0]) / dt; v[1] = (y - s[1]) / dt; v[2] = (z0 - s[2]) / dt;
        v[3] = (x1 - s[3]) / dt; v[4] = (y - s[4]) / dt; v[5] = (z1 - s[5]) / dt;
      }
      s[0] = x0; s[1] = y; s[2] = z0; s[3] = x1; s[4] = y; s[5] = z1;

      // Blick: zueinander und in Laufrichtung, gemischt nach Figur; in seite fest in Richtung θ
      for (let i = 0; i < 2; i++) {
        const j = 3 * i, o = 3 - j;
        const zu = Math.atan2(-(s[o + 2] - s[j + 2]), s[o] - s[j]);
        if (Math.hypot(v[j], v[j + 2]) > 0.05) this.lauf[i] = Math.atan2(-v[j + 2], v[j]);
        else if (this.lauf[i] === 0) this.lauf[i] = zu;
        let yaw = this.lauf[i] + winkel(zu - this.lauf[i]) * f[3];
        if (fest > 0) yaw += winkel(richtung - yaw) * fest;
        if (this.aufrecht) yaw = zu + klemme(winkel(yaw - zu), -AUFRECHT_MAX, AUFRECHT_MAX);
        this.yaw[i] = winkel(yaw);
      }
      return this;
    }
  }

  const API = { FIGUREN, Paartanz };
  if (typeof module !== "undefined" && module.exports) module.exports = API;
  else wurzel.Riff3D = Object.assign(wurzel.Riff3D || {}, API);
})(typeof window !== "undefined" ? window : this);
