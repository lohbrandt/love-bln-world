// seepferde.js – Seepferdchen-Paar: hält sich mit dem Schwanz an der Koralle fest, löst sich bei Musik und
// tanzt aufrecht miteinander (Paartanz aus tanz.js), hakt ab und zu die Schwänze ein. Bewegung mit Yuka
// (bewegung.js, eigene Instanz). Höhe 0.85 bzw. 0.75; Zuhause wählbar (Standard: Koralle bei (−2.3, 1.4)). Läuft im Browser (window.Riff3D) und unter Node (require) für die Tests.
//
// ABLAUF (phase)
//   halten   Schwanz eingerollt an der Koralle (Höhe 0.55·h, mindestens 0.45, je Tier 0.2 seitlich), Schaukeln ±0.05 bei 0.3 Hz.
//            3 s Musik → loesen.
//   loesen   1.5 s: schwanzRoll → 0.3, Aufstieg um 0.3 → tanzen.
//   tanzen   Paarmitte = eigenes Yuka-Tier, wandert langsam (≤ 0.25/s) zwischen Zuhause- und Nachbarkorallen,
//            Höhe um 0.8·h + 0.3. Auf jeder 8. Eins (alle 32 Schläge) mit p 0.5 einhaken: beide zur Mitte
//            (Mittenabstand → ≤ 0.13, höchstens 2 s), dann 1 Schlag halten, schwanzRoll 0.8.
//            6 s ohne Musik oder Knall → zurueck.
//   zurueck  zur nächsten Koralle (Knall: Tempo 3×, schwanzRoll sofort ≥ 0.5), angekommen → halten.
//   balz folgt der Musik (τ 3 s), licht pulst leicht auf dem Schlag.
//
// TANZEN WIE MENSCHEN (nur mit Takt: taktAn und bpm > 0)
//   zucken = takt: auf jedem Schlag zucken die Schultern, die Welle läuft in einem halben Schlag bis in die
//   Schwanzspitze (seepferd3d.js). zuckStaerke → 1 (τ 0.5 s), ohne Takt oder im zurueck → 0.
//   kopf = 0.3·cos(π·(schlaege − 1 + takt))·zuckStaerke: wackelt je Schlag abwechselnd links und rechts.
//   Im tanzen rollt der Schwanz auf dem Schlag ein und danach aus: 0.25 + (Eins 1.15, sonst 0.85)·exp(−takt/0.3), geglättet
//   mit τ 0.09 s (rollt schnell ein, schnappt nicht); eingehakt mindestens 0.8. Reißt der Takt ab, frieren takt und
//   schlaege ein und alles klingt aus. Übergang zum ruhigen Rollen weich (τ 0.3 s).
//
// EIN: schritt(dt, k, ein) mit ein = { taktAn, takt, schlaege, bpm, musik, knall } (wie qualleEin der Szene).
// `schritt` legt nichts an.
(function (wurzel) {
  "use strict";

  const R3 = typeof require === "function"
    ? Object.assign({}, require("./bewegung.js"), require("./tanz.js"), require("./seepferd3d.js"), require("./riff.js"), require("./regie.js"))
    : wurzel.Riff3D;
  const zufallsquelle = R3.zufallsquelle || (wurzel.Riff && wurzel.Riff.zufallsquelle);
  const { Bewegung, Paartanz, Seepferd3D, RIFF } = R3;

  const ZUHAUSE_X = -2.3, ZUHAUSE_Z = 1.4, NACHBAR_R = 2.0;
  const GROSS = 0.85, KLEIN = 0.75, TANZ_L = 0.75, HALB = 0.3, HALT_MIN = 0.45;   // Höhe der Tiere, Tanzlänge
  const SEITE = 0.2, VORN = 0.08, HALT_Y = 0.55, SCHAUKEL = 0.05, SCHAUKEL_HZ = 0.3;
  const MUSIK_WARTEN = 3, LOESEN_S = 1.5, LOESEN_HOCH = 0.3, STILLE_S = 6;
  const TEMPO = 0.5, KRAFT = 2, KNALL_FAKTOR = 3, ANKUNFT = 0.2;
  const MITTE_TEMPO = 0.25, MITTE_R = 0.8;
  const HAKEN_JE = 32, HAKEN_P = 0.5, HAKEN_NAH = 0.13, HAKEN_ANFLUG = 2, HAKEN_ROLL = 0.8;
  const ZUCK_TAU = 0.5, KOPF_MAX = 0.3, TANZROLL_TAU = 0.3, ROLL_AN = 0.09;
  const BALZ_TAU = 3, ROLL_TAU = 0.4, YAW_TAU = 0.3, PITCH_TAU = 0.5, PITCH_MAX = 0.25;
  const WAND = 0.35;   // Haltepunkte innerhalb der weichen Wand von bewegung.js (RAND 0.3)
  const SAMMEL_TEMPO = 1.2, WIRBEL_S = 1.2, WIRBEL_STOSS = 1.6, LENK_PAAR = { gewicht: 2, stoss: 1, ring: 0.45 };   // Regie (Panorama)
  const ZWEI_PI = 2 * Math.PI;
  const klemme = (x, lo, hi) => (x < lo ? lo : x > hi ? hi : x);
  const winkel = (a) => Math.atan2(Math.sin(a), Math.cos(a));

  const WELLE_TAU = 0.3;   // s, so klingt das Aufleuchten der Welle ab

  class SeepferdPaar {
    constructor(seed, korallen, dichte = 1, zuhause, welt) {
      this.welleVorher = NaN; this.welleLicht = new Float64Array(2);   // Regie: Welle
      this.welt = welt || RIFF;   // Weltmaße (welt.js); ohne Angabe das Einzelbild
      const hx = zuhause && Number.isFinite(zuhause.x) ? zuhause.x : ZUHAUSE_X, hz = zuhause && Number.isFinite(zuhause.z) ? zuhause.z : ZUHAUSE_Z;
      this.seed = seed;
      this.zufall = zufallsquelle((seed >>> 0) || 1);
      this.korallen = korallen && korallen.length ? korallen : [{ x: hx, z: hz, h: 0.9 }];
      let heim = 0, best = Infinity;
      this.korallen.forEach((c, i) => { const d = Math.hypot(c.x - hx, c.z - hz); if (d < best) { best = d; heim = i; } });
      this.zuhause = heim;
      // Tanzbereich: Mitte von Zuhause und Nachbarkorallen
      const z0 = this.korallen[heim];
      let sx = 0, sz = 0, sh = 0, n = 0;
      for (const c of this.korallen) {
        if (Math.hypot(c.x - z0.x, c.z - z0.z) > NACHBAR_R) continue;
        sx += c.x; sz += c.z; sh += c.h; n++;
      }
      this.tanzX = sx / n; this.tanzZ = Math.min(sz / n, this.welt.Z_MAX - 0.3); this.tanzY = 0.8 * (sh / n) + 0.3;

      this.tiere = [
        new Seepferd3D(seed * 3 + 1, dichte, { groesse: GROSS, palette: ["anemone_orange", "koralle"] }),
        new Seepferd3D(seed * 3 + 2, dichte, { groesse: KLEIN, palette: ["anemone_rosa", "koralle"] }),
      ];
      this.paartanz = new Paartanz(seed + 11, { laenge: TANZ_L, tempo: 0.5, aufrecht: true });
      const b = this.bewegung = new Bewegung(this.welt);
      this.koralle = heim;
      this.ids = [0, 0];
      for (let i = 0; i < 2; i++) {
        this.haltePunkt(i, 0);
        const id = b.neuesTier({ x: this.hp[0], y: this.hp[1], z: this.hp[2], maxTempo: TEMPO, maxKraft: KRAFT, masse: 1, halb: HALB });
        b.gewicht(id, "ablauf", 1, 0.01); b.gewicht(id, "welt", 1, 0.01); b.welt(id, false);
        this.ids[i] = id;
        const t = this.tiere[i];
        t.lage.x = this.hp[0]; t.lage.y = this.hp[1]; t.lage.z = this.hp[2]; t.lage.yaw = i === 0 ? 0 : Math.PI;
        t.form.schwanzRoll = 1;
      }
      const m = this.mitteId = b.neuesTier({ x: this.tanzX, y: this.tanzY, z: this.tanzZ, maxTempo: MITTE_TEMPO, maxKraft: 0.6,
        masse: 1, halb: 0.1, ohneKoerper: true, wander: { radius: 0.5, abstand: 1.0, zittern: 2 } });
      b.gewicht(m, "wander", 1, 0.01); b.gewicht(m, "heim", 1, 0.01); b.gewicht(m, "welt", 1, 0.01);
      b.heim(m, this.tanzX, this.tanzY, this.tanzZ, MITTE_R, 0.3);
      b.welt(m, false);

      this.phase = "halten";
      this.zeit = 0; this.musikZeit = 0; this.stilleZeit = 0; this.phasenZeit = 0;
      this.eingehakt = false; this.hakenZeit = 0; this.hakenHalt = 0; this.letzterSchlag = -1;
      this.hp = this.hp || new Float64Array(6);
      this.rollZiel = 1;
      this.rollGlatt = new Float64Array([1, 1]);   // ruhiges Rollen (τ ROLL_TAU), darüber das Takt-Rollen
      this.tanzRoll = new Float64Array(2);        // Anteil des Takt-Rollens 0…1
      this.rollTakt = new Float64Array([1, 1]);   // Takt-Rollen, geglättet (τ ROLL_AN): rollt schnell, aber nicht in einem Bild ein
      this.taktHalt = 0; this.schlaegeHalt = 0;   // letzter Takt: reißt er ab, frieren Zucken und Kopf ein und klingen aus
      this.punkt = { x: 0, y: 0, z: 0 };   // Sammelpunkt im Aufbau (Regie)
    }

    // Haltepunkt von Tier i an der Koralle `this.koralle` zur Zeit t (Lage und Geschwindigkeit nach this.hp).
    haltePunkt(i, t) {
      if (!this.hp) this.hp = new Float64Array(6);
      const c = this.korallen[this.koralle], s = i === 0 ? -1 : 1, w = ZWEI_PI * SCHAUKEL_HZ, ph = w * t + 1.3 * i;
      this.hp[0] = klemme(c.x + s * SEITE, -this.welt.X_MAX + WAND, this.welt.X_MAX - WAND);
      this.hp[1] = Math.max(HALT_Y * c.h, HALT_MIN) + SCHAUKEL * Math.sin(ph);
      this.hp[2] = klemme(c.z + VORN, this.welt.Z_MIN + WAND, this.welt.Z_MAX - WAND);
      this.hp[3] = 0; this.hp[4] = SCHAUKEL * w * Math.cos(ph); this.hp[5] = 0;
    }

    naechsteKoralle(x, z) {
      let beste = 0, best = Infinity;
      for (let i = 0; i < this.korallen.length; i++) {
        const c = this.korallen[i], d = Math.hypot(c.x - x, c.z - z);
        if (d < best) { best = d; beste = i; }
      }
      return beste;
    }

    zurueck(knall) {
      const b = this.bewegung, a = b.lage(this.ids[0]), c = b.lage(this.ids[1]);
      this.koralle = this.naechsteKoralle(0.5 * (a.x + c.x), 0.5 * (a.z + c.z));
      this.phase = "zurueck"; this.phasenZeit = 0; this.eingehakt = false; this.hakenZeit = 0; this.hakenHalt = 0;
      this.eile(knall);
    }

    // Aufbau: beide ziehen auf einen kleinen Ring um den Sammelpunkt ihres Monitors (eine halbe Einheit unter den Fischen).
    sammle(e) {
      this.phase = "sammeln"; this.phasenZeit = 0; this.eingehakt = false; this.hakenZeit = 0; this.hakenHalt = 0;
      R3.sammelpunkt(this.korallen[this.zuhause].x, e.monitore || [], this.punkt);
      this.punkt.y -= 0.5;
      for (let i = 0; i < 2; i++) this.bewegung.tempo(this.ids[i], SAMMEL_TEMPO, 2 * KRAFT);
    }

    // Rückkehr des Basses: das Paar stiebt nach links und rechts oben auseinander und treibt WIRBEL_S lang frei.
    wirble() {
      const b = this.bewegung;
      this.phase = "wirbel"; this.phasenZeit = 0; this.rollZiel = 0;
      for (let i = 0; i < 2; i++) {
        b.tempo(this.ids[i], 2 * WIRBEL_STOSS, 2 * KRAFT);
        b.gewicht(this.ids[i], "ablauf", 0, 0.01);
        b.stoss(this.ids[i], (i === 0 ? -1 : 1) * WIRBEL_STOSS, 0.35 * WIRBEL_STOSS, 0);
      }
    }

    // Nach Sammeln und Wirbel: Tempo und Ablauf-Gewicht wie sonst.
    gewohnt() {
      for (let i = 0; i < 2; i++) {
        this.bewegung.tempo(this.ids[i], TEMPO, KRAFT);
        this.bewegung.gewicht(this.ids[i], "ablauf", 1, 0.2);
      }
    }

    // Tempo der Rückkehr: beim Knall schnell und der Schwanz sofort halb eingerollt.
    eile(knall) {
      const f = knall ? KNALL_FAKTOR : 1;
      for (let i = 0; i < 2; i++) {
        this.bewegung.tempo(this.ids[i], TEMPO * f, KRAFT * f);
        if (knall) {
          this.rollGlatt[i] = Math.max(0.5, this.tiere[i].form.schwanzRoll); this.tanzRoll[i] = 0;
          this.tiere[i].form.schwanzRoll = this.rollGlatt[i];
        }
      }
    }

    schritt(dt, k, ein) {
      dt = Number.isFinite(dt) ? klemme(dt, 0, 0.1) : 0;
      if (dt <= 0) return this;
      const e = ein || {}, b = this.bewegung, musik = !!e.musik;
      this.zeit += dt; this.phasenZeit += dt;
      this.musikZeit = musik ? this.musikZeit + dt : 0;
      this.stilleZeit = musik ? 0 : this.stilleZeit + dt;

      // Regie (nur Panorama): im Aufbau zum Sammelpunkt des Monitors, bei der Rückkehr des Basses ein Wirbel
      // auseinander, danach wieder Tanz. Ein Knall ist dabei der Drop, kein Schreck.
      const reg = e.regie || null, aufbau = !!reg && reg.abschnitt === "aufbau";
      if (this.phase === "sammeln" && reg && reg.rueckkehr) this.wirble();
      else if (this.phase === "sammeln" && !aufbau) { this.gewohnt(); this.zurueck(false); }
      else if (this.phase === "sammeln") { /* bleibt */ }
      else if (this.phase === "wirbel") {
        if (this.phasenZeit >= WIRBEL_S) {
          this.gewohnt();
          this.phase = "tanzen"; this.phasenZeit = 0; this.stilleZeit = 0;
          const a = b.lage(this.ids[0]), c = b.lage(this.ids[1]);
          b.setzeLage(this.mitteId, 0.5 * (a.x + c.x), 0.5 * (a.y + c.y), 0.5 * (a.z + c.z));
        }
      } else if (aufbau) this.sammle(e);
      else if (e.knall && this.phase === "zurueck") this.eile(true);   // Knall auf dem langsamen Rückweg: ab jetzt schnell
      else if (e.knall && this.phase !== "halten") this.zurueck(true);
      else if (this.phase === "halten" && this.musikZeit >= MUSIK_WARTEN) { this.phase = "loesen"; this.phasenZeit = 0; }
      else if (this.phase === "loesen" && this.phasenZeit >= LOESEN_S) {
        this.phase = "tanzen"; this.phasenZeit = 0;
        const a = b.lage(this.ids[0]), c = b.lage(this.ids[1]);
        b.setzeLage(this.mitteId, 0.5 * (a.x + c.x), 0.5 * (a.y + c.y), 0.5 * (a.z + c.z));
      } else if (this.phase === "tanzen" && this.stilleZeit >= STILLE_S) this.zurueck(false);

      // Ziele je Phase
      if (this.phase === "halten" || this.phase === "loesen" || this.phase === "zurueck") {
        const hoch = this.phase === "loesen" ? LOESEN_HOCH * Math.min(1, this.phasenZeit / LOESEN_S) : 0;
        let da = 0;
        for (let i = 0; i < 2; i++) {
          this.haltePunkt(i, this.zeit);
          const h = this.hp;
          b.folge(this.ids[i], "ablauf", h[0], h[1] + hoch, h[2], h[3], h[4], h[5]);
          const l = b.lage(this.ids[i]);
          da = Math.max(da, Math.hypot(l.x - h[0], l.y - h[1], l.z - h[2]));
        }
        this.rollZiel = this.phase === "loesen" ? 0.3 : 1;
        if (this.phase === "zurueck" && da <= ANKUNFT) {
          this.phase = "halten"; this.phasenZeit = 0; this.musikZeit = 0;
          for (let i = 0; i < 2; i++) b.tempo(this.ids[i], TEMPO, KRAFT);
        }
      } else if (this.phase === "sammeln") {
        for (let i = 0; i < 2; i++) R3.lenke(b, this.ids[i], reg, this.punkt, LENK_PAAR);
        this.rollZiel = 0.3 + 0.5 * reg.spannung;
      } else if (this.phase === "tanzen") {
        this.tanze(dt, e);
      }
      b.schritt(dt);

      // Form und Lage der Tiere
      const aR = 1 - Math.exp(-dt / ROLL_TAU), aB = 1 - Math.exp(-dt / BALZ_TAU);
      const welle = e.regie ? e.regie.welleX : NaN, welleVor = this.welleVorher, aW = Math.exp(-dt / WELLE_TAU);
      this.welleVorher = welle;
      const aY = 1 - Math.exp(-dt / YAW_TAU), aP = 1 - Math.exp(-dt / PITCH_TAU);
      const schlag = e.taktAn ? (1 - (e.takt || 0)) : 0;
      const mitTakt = !!e.taktAn && e.bpm > 0;
      if (mitTakt) { this.taktHalt = +e.takt || 0; this.schlaegeHalt = +e.schlaege || 0; }
      const takt = this.taktHalt, schlaegeN = this.schlaegeHalt, aA = 1 - Math.exp(-dt / ROLL_AN);
      const eins = (schlaegeN - 1) % 4 === 0, zuckt = mitTakt && this.phase !== "zurueck";
      const tanzt = mitTakt && this.phase === "tanzen";
      const aZ = 1 - Math.exp(-dt / ZUCK_TAU), aT = 1 - Math.exp(-dt / TANZROLL_TAU);
      for (let i = 0; i < 2; i++) {
        const t = this.tiere[i], f = t.form, l = b.lage(this.ids[i]), L = t.lage;
        L.x = l.x; L.y = l.y; L.z = l.z;
        const v = Math.hypot(l.vx, l.vz);
        let yawZiel = L.yaw;
        if (this.phase === "tanzen") yawZiel = this.paartanz.yaw[i];
        else if ((this.phase === "zurueck" || this.phase === "sammeln" || this.phase === "wirbel") && v > 0.05) yawZiel = Math.atan2(-l.vz, l.vx);
        else if (this.phase === "halten") yawZiel = i === 0 ? 0 : Math.PI;
        L.yaw = winkel(L.yaw + winkel(yawZiel - L.yaw) * aY);
        L.pitch += (klemme(0.4 * v, 0, PITCH_MAX) - L.pitch) * aP;
        const rz = this.eingehakt ? HAKEN_ROLL : this.rollZiel;
        this.rollGlatt[i] += (rz - this.rollGlatt[i]) * aR;
        // Tanzen wie Menschen: Zucken, Kopfwackeln, Schwanz rollt im Takt
        this.tanzRoll[i] += ((tanzt ? 1 : 0) - this.tanzRoll[i]) * aT;
        const formel = 0.25 + (eins ? 1.15 : 0.85) * Math.exp(-takt / 0.3);
        const tz = this.eingehakt ? Math.max(HAKEN_ROLL, formel) : formel;
        this.rollTakt[i] += (tz - this.rollTakt[i]) * aA;
        f.schwanzRoll = this.rollGlatt[i] + (this.rollTakt[i] - this.rollGlatt[i]) * this.tanzRoll[i];
        f.zuckStaerke += ((zuckt ? 1 : 0) - f.zuckStaerke) * aZ;
        f.zucken = takt;
        f.kopf = KOPF_MAX * Math.cos(Math.PI * (schlaegeN - 1 + takt)) * f.zuckStaerke;
        f.balz += ((musik ? 1 : 0) - f.balz) * aB;
        f.flosse += dt * (5 + 8 * v);
        // Welle: erreicht die Front das Tier, leuchtet es auf (klingt mit τ 0.3 s ab)
        if (welle === welle && L.x <= welle && (welleVor !== welleVor || L.x > welleVor)) this.welleLicht[i] = 1;
        else this.welleLicht[i] *= aW;
        f.licht = Math.max(0.3 * schlag * schlag * f.balz, this.welleLicht[i]);
      }
      return this;
    }

    tanze(dt, e) {
      const b = this.bewegung, pt = this.paartanz;
      pt.schritt(dt, e, b.lage(this.mitteId), 1);
      this.rollZiel = 0.3;
      // Einhaken: auf jeder 8. Eins mit p 0.5
      if (e.taktAn && e.schlaege !== this.letzterSchlag) {
        this.letzterSchlag = e.schlaege;
        if ((e.schlaege - 1) % HAKEN_JE === 0 && !this.eingehakt && this.zufall() < HAKEN_P) {
          this.eingehakt = true; this.hakenZeit = 0; this.hakenHalt = 0;
        }
      }
      const a = b.lage(this.ids[0]), c = b.lage(this.ids[1]);
      if (this.eingehakt) {
        this.hakenZeit += dt;
        const d = Math.hypot(a.x - c.x, a.y - c.y, a.z - c.z);
        if (d <= HAKEN_NAH || this.hakenZeit >= HAKEN_ANFLUG) this.hakenHalt += dt;
        const schlagS = e.bpm > 0 ? 60 / e.bpm : 0.5;
        if (this.hakenHalt >= schlagS) { this.eingehakt = false; }
        else {
          const mx = 0.5 * (a.x + c.x), my = 0.5 * (a.y + c.y), mz = 0.5 * (a.z + c.z);
          const ux = d > 1e-6 ? (a.x - c.x) / d : 1, uz = d > 1e-6 ? (a.z - c.z) / d : 0, h = 0.04;
          b.folge(this.ids[0], "ablauf", mx + ux * h, my, mz + uz * h, 0, 0, 0);
          b.folge(this.ids[1], "ablauf", mx - ux * h, my, mz - uz * h, 0, 0, 0);
          return;
        }
      }
      const s = pt.soll, v = pt.sollV;
      b.folge(this.ids[0], "ablauf", s[0], s[1], s[2], v[0], v[1], v[2]);
      b.folge(this.ids[1], "ablauf", s[3], s[4], s[5], v[3], v[4], v[5]);
    }

    // Neue Punktdichte: Tiere neu anlegen, Lage und Form übernehmen.
    neueDichte(d) {
      for (let i = 0; i < 2; i++) {
        const alt = this.tiere[i];
        const t = new Seepferd3D(this.seed * 3 + 1 + i, d, { groesse: alt.groesse, palette: alt.palette });
        Object.assign(t.lage, alt.lage); Object.assign(t.form, alt.form);
        this.tiere[i] = t;
      }
    }

    zeichne(raster, kamera) {
      this.tiere[0].zeichne(raster, kamera);
      this.tiere[1].zeichne(raster, kamera);
    }
  }

  const API = { SeepferdPaar };
  if (typeof module !== "undefined" && module.exports) module.exports = API;
  else wurzel.Riff3D = Object.assign(wurzel.Riff3D || {}, API);
})(typeof window !== "undefined" ? window : this);
