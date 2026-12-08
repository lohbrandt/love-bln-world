// brut.js – Nachwuchs der Clownfische: Gelege vor der Anemone, Schlüpfen, Jungfische, Auszug.
// Läuft im Browser (window.Riff3D) und unter Node (require) für die Tests.
//
// new Brut(seed, welt, dichte = 1, opt = { schnell })
//   zustand       "leer" | "gelege" | "jung"
//   platz         { x, y, z, dx, dz }: Laichplatz auf dem Sand rechts neben der Anemone, (1.15 ± 0.08, 0, −0.4) – außerhalb
//                 von Hügel und Armen, im Einzelbild und im Panorama im Bild; (dx, dz) = Richtung der Laichbahn
//                 (schräg nach rechts hinten, damit die Fische vorn an der Anemone vorbeiziehen statt hindurch)
//   darfLaichen   leer und die Uhr ist abgelaufen → verhalten.js lässt das Paar laichen (begegnung.js)
//   dringend      die Uhr ist seit 45 s abgelaufen → das Paar laicht auch mitten im Tanz (sonst nie bei Dauermusik)
//   pflege        ein Gelege liegt und reift → die Eltern kommen zum Fächeln
//   eierSichtbar  so viele Eier liegen; junge = Zahl der Jungfische im Riff (höchstens 6)
//   fische[6], aktiv[6], geschluepft[6] (1 in dem Bild, in dem das Junge schlüpft → szene3d.js macht eine Blase)
//   schritt(dt, k, ein)   ein = { taktAn, takt, bpm, knall, laicht, gelegt, eltern: [lage, lage], elternGroesse: [g0, g1] }
//   zeichne(raster, kamera, t), neueDichte(d)
//
// ABLAUF
//   leer    Uhr bis zum Laichen: am Anfang 20…30 s, nach dem Auszug 60…120 s, nach einem Abbruch ohne Eier 20…30 s.
//           Solange ein.laicht, liegen round(40·ein.gelegt) Eier. Endet das Laichen mit gelegt > 0.05 → gelege
//           (auch nach einem Knall: was liegt, bleibt), sonst läuft die Uhr neu.
//   gelege  40 Eier im Oval 0.35 × 0.2 um den Platz, wiegen leicht. Reife 40…60 s: Farbband anemone_orange von 0.5 bis 0.95
//           hell, in den letzten 10 s funkeln einzelne silbrig. Dann schlüpfen 6 Junge über 3…4 s (Stoß 0.8 nach
//           oben), die Eier verlöschen dabei. Sind alle geschlüpft → jung.
//   jung    Jungfische (Fisch3D, Clownfisch-Farben): Größe 0.22, nach 50…70 s Größe 0.35. Eigener Bewegungskern:
//           Heimzug um (0, 1.25, −0.3) Radius 0.8 über den Spitzen, Wandern 0.7, Zusammenhalt 0.3, Trennung 0.3,
//           Tempo 0.9. Schwanz 2.2 Hz, mit Musik im Gleichtakt wie die anderen Fische. Den Eltern weichen sie aus
//           (Schub weg innerhalb 0.3·g + 0.15). Knall: Stoß 1.5 auseinander, 2.5 s Versteck dicht über dem Hügel
//           (Kuppel aus), dann wieder hinauf. Die Arme der Anemone bewegen sie nicht.
//           Auszug: jedes Junge lebt 100…140 s im Riff (2 Minuten ± 20 s, je Tier gewürfelt), dann zieht es aus,
//           abwechselnd links und rechts: Ziel (±(X_MAX + 4), 2.0, z), Tempo 1.4. Aus dem Vorrat genommen wird es erst bei
//           |x| > X_MAX + 3 (der Kern rechnet mit einer um 4.5 breiteren Welt). Sind alle fort → leer.
//   opt.schnell teilt alle Zeiten (Sichtprüfung mit ?laichen, Tests).
//
// FISCH-BÖRSE (nur mit opt.boerse; ohne bleibt alles oben Beschriebene unverändert)
//   setzeErbgut(i, erbgut)  die zwei Körper des Platzes i tragen dieses Erbgut (vor dem Schlüpfen aufrufen).
//   bleibt[i]  die Plätze 0 und 1 eines Geleges ziehen nicht aus. Nach 300 s ist ein Bleibender reif: reif[i] = 1 für
//              ein Bild. Nimmt ihn die Szene in diesem Bild auf (entferne(i), er wird ein erwachsener Single an
//              derselben Stelle), ist er fort; sonst zieht er jetzt aus wie die anderen.
//   entferne(i) nimmt ein Junges sofort aus dem Vorrat (aufgenommen oder gefressen).
//
// ZUFALL: eigene Quelle (Seed + 16381). Yuka würfelt mit Math.random: während neuesTier und bewegung.schritt
//   steht dort eine zweite eigene Quelle (Seed + 16411), danach wieder das Original – die Brut verschiebt
//   also keine andere Zufallsfolge.
// LEISTUNG: alle Puffer im Konstruktor (48 Eier, 6 Jungfische mit je zwei Körpern); schritt und zeichne legen nichts an.
(function (wurzel) {
  "use strict";

  const R3 = typeof require === "function"
    ? Object.assign({}, require("./raum.js"), require("./raster.js"), require("./bewegung.js"), require("./fisch3d.js"), require("./riff.js"))
    : wurzel.Riff3D;
  const zufallsquelle = R3.zufallsquelle || (wurzel.Riff && wurzel.Riff.zufallsquelle);
  const { huegel, RIFF } = R3;

  const EIER = 40, EIER_MAX = 48, JUNGE = 6;
  const PLATZ_X = 1.15, PLATZ_STREU = 0.08, PLATZ_Z = -0.4, BAHN_DX = 0.82, BAHN_DZ = 0.57, DRINGEND = 45, OVAL_X = 0.175, OVAL_Z = 0.1;
  const UHR_ERST = [20, 30], UHR_WIEDER = [60, 120], UHR_ABBRUCH = [20, 30], GELEGT_MIN = 0.05;
  const REIFE = [40, 60], SILBER = 10, SCHLUPF = [3, 4], SCHLUPF_STOSS = 0.8;
  const KLEIN = 0.22, GROSS = 0.35, STUFE = [50, 70], HALB = 0.24 * GROSS;
  const HEIM_X = 0, HEIM_Y = 1.25, HEIM_Z = -0.3, HEIM_R = 0.8, TEMPO = 0.9, KRAFT = 3, HZ = 2.2;
  const ELTERN_R = 0.3, ELTERN_PLUS = 0.15, ELTERN_SCHUB = 12;
  const SCHRECK_S = 2.5, SCHRECK_STOSS = 1.5, SCHRECK_TEMPO = 2.2, SCHRECK_KRAFT = 8;
  const REIF_NACH = 300;
  const LEBEN = [100, 140], AUSZUG_TEMPO = 1.4, AUSZUG_Y = 2.0, WELT_PLUS = 4.5, ZIEL_PLUS = 4, WEG_PLUS = 3;
  const TAU_YAW = 0.2, TAU_PITCH = 0.3, ZUG_PHASE = 4, ZWEI_PI = 2 * Math.PI;
  const GL = (c) => R3.GLYPHEN.indexOf(c);
  const G_EI = GL("o"), G_FUNKE = GL("*");
  const klemme = (x, lo, hi) => (x < lo ? lo : x > hi ? hi : x);
  const winkel = (a) => Math.atan2(Math.sin(a), Math.cos(a));
  // Punktdichte der kleinen Körper: Fläche ~ Größe², etwas dichter, damit die Streifen lesbar bleiben
  const dichteFuer = (d, g) => Math.max(0.02, 1.5 * d * g * g);

  class Brut {
    constructor(seed, welt, dichte = 1, opt = {}) {
      const W = this.welt = welt || RIFF, o = opt || {};
      this.seed = seed >>> 0;
      this.schnell = o.schnell > 0 ? o.schnell : 1;
      this.boerse = !!o.boerse;
      this.erbgut = [null, null, null, null, null, null];
      this.bleibt = new Uint8Array(JUNGE); this.reif = new Uint8Array(JUNGE);
      this.dichteJetzt = dichte;
      const z = this.zufall = zufallsquelle(this.seed + 16381);
      this.yuka = zufallsquelle(this.seed + 16411);
      const bl = Math.hypot(BAHN_DX, BAHN_DZ);
      this.platz = { x: PLATZ_X + z.zwischen(-PLATZ_STREU, PLATZ_STREU), y: 0, z: PLATZ_Z, dx: BAHN_DX / bl, dz: BAHN_DZ / bl };
      this.wartet = 0;                                // s seit Ablauf der Uhr
      this.zustand = "leer";
      this.uhr = this.zeitspanne(UHR_ERST);
      this.legt = false; this.gelegtMax = 0;
      this.zeit = 0;

      // Eier: feste Orte im Oval, Arbeitsstand mit Wiegen
      this.eierSichtbar = 0; this.eierGelegt = 0;
      this.eiP = new Float32Array(3 * EIER_MAX); this.eiW = new Float32Array(3 * EIER_MAX);
      this.eiPhase = new Float32Array(EIER_MAX);
      this.eiSx = new Float32Array(EIER_MAX); this.eiSy = new Float32Array(EIER_MAX); this.eiTz = new Float32Array(EIER_MAX);
      for (let i = 0; i < EIER_MAX; i++) {
        const r = Math.sqrt(z()), a = z.zwischen(0, ZWEI_PI);
        this.eiP[3 * i] = this.platz.x + OVAL_X * r * Math.cos(a);
        this.eiP[3 * i + 1] = 0.02 + 0.03 * z();
        this.eiP[3 * i + 2] = this.platz.z + OVAL_Z * r * Math.sin(a);
        this.eiPhase[i] = z.zwischen(0, ZWEI_PI);
      }
      this.reife = 0; this.reifeDauer = 1;
      this.schlupf = false; this.schlupfUhr = 0; this.schlupfBei = new Float64Array(JUNGE);

      // Jungfische: je zwei Körper (klein, groß), eigener Bewegungskern in einer breiteren Welt
      this.koerper = [[], []];
      this.fische = [];
      this.aktiv = new Uint8Array(JUNGE); this.geschluepft = new Uint8Array(JUNGE);
      this.stufe = new Uint8Array(JUNGE); this.zieht = new Uint8Array(JUNGE); this.seite = new Int8Array(JUNGE);
      this.alter = new Float64Array(JUNGE); this.leben = new Float64Array(JUNGE); this.stufeBei = new Float64Array(JUNGE); this.eigen = new Float64Array(JUNGE);
      this.versteck = new Float64Array(3 * JUNGE);
      this.junge = 0; this.auszugSeite = 1; this.schreck = 0; this.doppelt = false;
      this.xWeg = W.X_MAX + WEG_PLUS;
      this.parkX = W.X_MAX + WELT_PLUS; this.parkZ = W.Z_MAX;
      const weit = { X_MAX: W.X_MAX + WELT_PLUS, Z_MIN: W.Z_MIN, Z_MAX: W.Z_MAX, Y_MAX: W.Y_MAX, panorama: !!W.panorama };
      const b = this.bewegung = new R3.Bewegung(weit);
      this.ids = [];
      const orig = Math.random;
      Math.random = this.yuka;
      try {
        for (let i = 0; i < JUNGE; i++) {
          this.ids.push(b.neuesTier({ x: this.parkX, y: 2, z: this.parkZ, maxTempo: TEMPO, maxKraft: KRAFT, halb: HALB,
            wander: { radius: 0.4, abstand: 0.8, zittern: 6 } }));
        }
      } finally { Math.random = orig; }
      for (let i = 0; i < JUNGE; i++) {
        this.eigen[i] = z.zwischen(0.9, 1.15);
        const vx = (i - 2.5) * 0.14, vz = (i % 2 ? 0.14 : -0.12);
        this.versteck[3 * i] = vx; this.versteck[3 * i + 2] = vz;
        this.versteck[3 * i + 1] = huegel(vx, vz) + HALB + 0.1 + 0.05 * (i % 3);
      }
      this.baue(dichte);
      for (let i = 0; i < JUNGE; i++) this.fische.push(this.koerper[0][i]);
    }

    zeitspanne(b) { return this.zufall.zwischen(b[0], b[1]) / this.schnell; }

    baue(dichte) {
      this.dichteJetzt = dichte;
      for (let i = 0; i < JUNGE; i++) this.baueKoerper(i);
    }

    baueKoerper(i) {
      const d = this.dichteJetzt, opt = this.erbgut[i] ? { erbgut: this.erbgut[i] } : undefined;
      this.koerper[0][i] = new R3.Fisch3D(KLEIN, this.seed * 5 + 100 + i, dichteFuer(d, KLEIN), opt);
      this.koerper[1][i] = new R3.Fisch3D(GROSS, this.seed * 5 + 200 + i, dichteFuer(d, GROSS), opt);
    }

    // Börse: Erbgut des Jungen auf Platz i; nur solange der Platz leer ist (die Körper entstehen neu).
    setzeErbgut(i, erbgut) {
      if (!(i >= 0 && i < JUNGE) || this.aktiv[i]) return;
      this.erbgut[i] = erbgut || null;
      this.baueKoerper(i);
      this.fische[i] = this.koerper[0][i];
    }

    get darfLaichen() { return this.zustand === "leer" && !this.legt && this.uhr <= 0; }
    get dringend() { return this.darfLaichen && this.wartet >= DRINGEND / this.schnell; }
    get pflege() { return this.zustand === "gelege" && !this.schlupf; }

    schritt(dt, k, ein) {
      dt = Number.isFinite(dt) ? klemme(dt, 0, 0.1) : 0;
      if (dt <= 0) return this;
      const e = ein || {};
      this.zeit += dt;
      this.geschluepft.fill(0);
      this.reif.fill(0);

      if (this.zustand === "leer") {
        if (e.laicht) {
          const g = klemme(+e.gelegt || 0, 0, 1);
          this.legt = true; this.wartet = 0;
          if (g > this.gelegtMax) this.gelegtMax = g;
          this.eierSichtbar = Math.round(EIER * this.gelegtMax);
        } else if (this.legt) {
          this.legt = false;
          if (this.gelegtMax > GELEGT_MIN) {
            this.zustand = "gelege"; this.eierSichtbar = Math.max(1, Math.round(EIER * this.gelegtMax));
            this.eierGelegt = this.eierSichtbar;
            this.reife = 0; this.reifeDauer = this.zeitspanne(REIFE); this.schlupf = false;
          } else { this.eierSichtbar = 0; this.uhr = this.zeitspanne(UHR_ABBRUCH); }
          this.gelegtMax = 0;
        } else if (this.uhr > 0) { this.uhr = Math.max(0, this.uhr - dt); this.wartet = 0; }
        else this.wartet += dt;
      } else if (this.zustand === "gelege") {
        if (!this.schlupf) {
          this.reife += dt;
          if (this.reife >= this.reifeDauer) {
            this.schlupf = true; this.schlupfUhr = 0;
            const dauer = this.zeitspanne(SCHLUPF);
            for (let i = 0; i < JUNGE; i++) this.schlupfBei[i] = dauer * i / (JUNGE - 1);
          }
        }
        if (this.schlupf) {
          for (let i = 0; i < JUNGE; i++) if (!this.aktiv[i] && this.schlupfUhr >= this.schlupfBei[i]) this.schluepfe(i);
          this.schlupfUhr += dt;
          this.eierSichtbar = Math.round(this.eierGelegt * (1 - this.junge / JUNGE));
          if (this.junge === JUNGE) {
            this.zustand = "jung"; this.schlupf = false; this.eierSichtbar = 0;
          }
        }
      }

      if (this.junge > 0) this.schwimme(dt, k, e);
      if (this.zustand === "jung" && this.junge === 0) { this.zustand = "leer"; this.uhr = this.zeitspanne(UHR_WIEDER); }
      return this;
    }

    // Ein Junges steigt aus dem Gelege auf.
    schluepfe(i) {
      const b = this.bewegung, id = this.ids[i], n = Math.max(1, this.eierGelegt), q = 3 * ((i * 7 + 3) % n);
      const f = this.koerper[0][i], l = f.lage;
      this.aktiv[i] = 1; this.geschluepft[i] = 1; this.junge++;
      this.bleibt[i] = this.boerse && i < 2 ? 1 : 0;
      this.stufe[i] = 0; this.zieht[i] = 0; this.alter[i] = 0; this.stufeBei[i] = this.zeitspanne(STUFE); this.leben[i] = this.zeitspanne(LEBEN);
      this.fische[i] = f;
      l.x = this.eiP[q]; l.y = HALB + 0.02; l.z = this.eiP[q + 2]; l.yaw = this.zufall.zwischen(-Math.PI, Math.PI); l.pitch = 0.3;
      f.schwimm.phase = this.zufall.zwischen(0, ZWEI_PI); f.schwimm.hz = HZ; f.schwimm.effort = 0.8;
      b.setzeLage(id, l.x, l.y, l.z);
      b.stoss(id, 0, SCHLUPF_STOSS, 0);
      b.gewicht(id, "welt", 1, 0.01);
    }

    // Aus dem Vorrat nehmen: abseits parken, alle Kräfte aus.
    entferne(i) {
      const b = this.bewegung, id = this.ids[i];
      this.aktiv[i] = 0; this.zieht[i] = 0; this.junge--;
      for (let q = 0; q < R3.NAMEN.length; q++) b.gewicht(id, R3.NAMEN[q], 0, 0.01);
      b.setzeLage(id, this.parkX, 2, this.parkZ);
    }

    schwimme(dt, k, e) {
      const b = this.bewegung, W = this.welt;
      let mx = 0, my = 0, mz = 0, n = 0;
      for (let i = 0; i < JUNGE; i++) if (this.aktiv[i] && !this.zieht[i]) { const l = b.lage(this.ids[i]); mx += l.x; my += l.y; mz += l.z; n++; }
      if (n > 0) { mx /= n; my /= n; mz /= n; }
      const knall = e.knall === true;
      if (knall) this.schreck = SCHRECK_S; else if (this.schreck > 0) this.schreck -= dt;
      const erschrocken = this.schreck > 0;
      const eltern = e.eltern, eg = e.elternGroesse;

      for (let i = 0; i < JUNGE; i++) {
        if (!this.aktiv[i]) continue;
        const id = this.ids[i], l = b.lage(id);
        this.alter[i] += dt;
        if (this.stufe[i] === 0 && this.alter[i] >= this.stufeBei[i]) this.wachse(i);
        if (this.bleibt[i] && this.alter[i] >= REIF_NACH / this.schnell) { this.bleibt[i] = 0; this.reif[i] = 1; this.leben[i] = 0; }
        else if (!this.bleibt[i] && !this.zieht[i] && this.alter[i] >= this.leben[i]) { this.zieht[i] = 1; this.seite[i] = this.auszugSeite; this.auszugSeite = -this.auszugSeite; }
        if (this.zieht[i]) {
          b.folge(id, "ablauf", this.seite[i] * (W.X_MAX + ZIEL_PLUS), AUSZUG_Y, l.z, 0, 0, 0);
          b.gewicht(id, "ablauf", 2, 0.8); b.gewicht(id, "heim", 0, 0.8); b.gewicht(id, "wander", 0.2, 0.8);
          b.gewicht(id, "zusammenhalt", 0, 0.5); b.gewicht(id, "trennung", 0, 0.5);
          b.welt(id, true); b.tempo(id, AUSZUG_TEMPO, KRAFT);
        } else if (erschrocken) {
          if (knall) {
            let dx = l.x - mx, dy = l.y - my, dz = l.z - mz, d = Math.hypot(dx, dy, dz);
            if (d < 1e-3) { dx = Math.cos(2.1 * i); dy = 0.2; dz = Math.sin(2.1 * i); d = Math.hypot(dx, dy, dz); }
            b.stoss(id, SCHRECK_STOSS * dx / d, SCHRECK_STOSS * Math.abs(dy) / d, SCHRECK_STOSS * dz / d);
          }
          const q = 3 * i;
          b.folge(id, "ablauf", this.versteck[q], this.versteck[q + 1], this.versteck[q + 2], 0, 0, 0);
          b.gewicht(id, "ablauf", 3, 0.1); b.gewicht(id, "heim", 0, 0.1); b.gewicht(id, "wander", 0, 0.1);
          b.gewicht(id, "zusammenhalt", 0, 0.1); b.gewicht(id, "trennung", 0, 0.1);
          b.welt(id, false); b.tempo(id, SCHRECK_TEMPO, SCHRECK_KRAFT);
        } else {
          b.heim(id, HEIM_X, HEIM_Y, HEIM_Z, HEIM_R, 0.2);
          b.gewicht(id, "ablauf", 0, 0.3); b.gewicht(id, "heim", 1, 0.5); b.gewicht(id, "wander", 0.7, 0.5);
          b.gewicht(id, "zusammenhalt", 0.3, 0.5); b.gewicht(id, "trennung", 0.3, 0.3);
          b.welt(id, true); b.tempo(id, TEMPO, KRAFT);
        }
        // Den Eltern ausweichen (sie rechnen in einem anderen Kern)
        if (eltern && !erschrocken) {
          for (let p = 0; p < eltern.length && p < 2; p++) {
            const E = eltern[p], r = ELTERN_R * (eg ? +eg[p] || 1 : 1) + ELTERN_PLUS;
            const dx = l.x - E.x, dy = l.y - E.y, dz = l.z - E.z, d = Math.hypot(dx, dy, dz);
            if (d < r && d > 1e-6) { const s = ELTERN_SCHUB * (1 - d / r) * dt / d; b.stoss(id, dx * s, dy * s, dz * s); }
          }
        }
      }

      const orig = Math.random;
      Math.random = this.yuka;
      try { b.schritt(dt); } finally { Math.random = orig; }

      // Lage, Blick, Schwanz (im Gleichtakt wie schwarm.js)
      const bpm = +e.bpm || 0;
      if (bpm > 0) { if (bpm <= 90) this.doppelt = true; else if (bpm >= 100) this.doppelt = false; }
      const vielfach = this.doppelt ? 2 : 1, gleich = !!e.taktAn && bpm > 0;
      const zug = gleich ? Math.min(1, ZUG_PHASE * dt) : 0, takt = +e.takt || 0;
      const hzTakt = klemme(vielfach * bpm / 60, 0.6, 3), hoehe = k ? +k.hoehe || 0 : 0;
      const aY = 1 - Math.exp(-dt / TAU_YAW), aP = 1 - Math.exp(-dt / TAU_PITCH);
      for (let i = 0; i < JUNGE; i++) {
        if (!this.aktiv[i]) continue;
        const f = this.fische[i], L = f.lage, l = b.lage(this.ids[i]), sw = f.schwimm;
        L.x = l.x; L.y = l.y; L.z = l.z;
        const vh = Math.hypot(l.vx, l.vz), v = Math.hypot(vh, l.vy);
        if (vh > 0.03) L.yaw = winkel(L.yaw + winkel(Math.atan2(-l.vz, l.vx) - L.yaw) * aY);
        L.pitch += (klemme(Math.atan2(l.vy, vh > 0.05 ? vh : 0.05), -0.5, 0.5) - L.pitch) * aP;
        sw.hz += ((gleich ? hzTakt : HZ * this.eigen[i]) - sw.hz) * aY;
        sw.effort += (klemme(0.5 + 0.8 * v, 0.4, 2) - sw.effort) * aY;
        sw.phase += ZWEI_PI * sw.hz * dt;
        if (zug > 0) sw.phase += winkel(0.5 * Math.PI + ZWEI_PI * vielfach * takt - sw.phase) * zug;
        if (sw.phase > ZWEI_PI) sw.phase -= ZWEI_PI; else if (sw.phase < 0) sw.phase += ZWEI_PI;
        f.glanz += (0.25 + 0.75 * hoehe - f.glanz) * aY;
        if (this.zieht[i] && Math.abs(L.x) > this.xWeg) this.entferne(i);
      }
    }

    // Größerer Körper übernimmt Lage und Schwimmen.
    wachse(i) {
      const alt = this.fische[i], f = this.koerper[1][i];
      Object.assign(f.lage, alt.lage); Object.assign(f.schwimm, alt.schwimm); f.glanz = alt.glanz;
      this.fische[i] = f; this.stufe[i] = 1;
    }

    zeichne(raster, kamera, t) {
      const n = this.eierSichtbar;
      if (n > 0) {
        const P = this.eiP, Wk = this.eiW, zeit = this.zeit;
        for (let i = 0; i < n; i++) {
          const q = 3 * i, w = Math.sin(1.3 * zeit + this.eiPhase[i]);
          Wk[q] = P[q] + 0.008 * w; Wk[q + 1] = P[q + 1] + 0.004 * w; Wk[q + 2] = P[q + 2];
        }
        kamera.projiziere(Wk, n, this.eiSx, this.eiSy, this.eiTz);
        const gelege = this.zustand === "gelege", reif = gelege ? klemme(this.reife / this.reifeDauer, 0, 1) : 0;
        const silber = gelege && this.reifeDauer - this.reife < SILBER / this.schnell;
        const farbe = R3.farbe("anemone_orange", 0.5 + 0.45 * reif), glyph = G_EI;
        const funke = silber ? R3.farbe("plankton", 1) : 0;
        for (let i = 0; i < n; i++) {
          const blitzt = silber && Math.sin(5 * zeit * Math.min(this.schnell, 3) + 7 * this.eiPhase[i]) > 0.75;
          raster.setze(this.eiSx[i], this.eiSy[i], this.eiTz[i], blitzt ? G_FUNKE : glyph, blitzt ? funke : farbe, R3.ART_HINTEN);
        }
      }
      if (this.junge > 0) for (let i = 0; i < JUNGE; i++) if (this.aktiv[i]) this.fische[i].zeichne(raster, kamera, t);
    }

    // Neue Punktdichte: Körper neu anlegen, Lage und Schwimmen übernehmen.
    neueDichte(d) {
      const alt = this.fische.slice();
      this.baue(d);
      for (let i = 0; i < JUNGE; i++) {
        const f = this.koerper[this.stufe[i]][i];
        Object.assign(f.lage, alt[i].lage); Object.assign(f.schwimm, alt[i].schwimm); f.glanz = alt[i].glanz;
        this.fische[i] = f;
      }
    }
  }

  const API = { Brut };
  if (typeof module !== "undefined" && module.exports) module.exports = API;
  else wurzel.Riff3D = Object.assign(wurzel.Riff3D || {}, API);
})(typeof window !== "undefined" ? window : this);
