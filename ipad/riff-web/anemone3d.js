// anemone3d.js – Rote Anemone aus Federketten (Verlet) für die 3D-Fassung des Riffs.
// Läuft im Browser (window.Riff3D) und unter Node (require) für die Tests.
// Koordinaten: siehe raum.js (Ursprung = Mitte des Hügels, y oben, größeres z = weiter hinten).
//
// AUFBAU
//   Hügel: Ellipsoid mit den Halbachsen (1.1, 0.36, 0.8). Darauf wurzeln `arme` Arme,
//   jeder mit `glieder` Gliedern (also glieder+1 Punkte, Punkt 0 ist die feste Wurzel).
//   Alle Punkte liegen in vorab angelegten Float32Arrays, schritt und zeichne legen nichts an.
//
// EINSTELLUNGEN (opt, alle wahlfrei; ohne opt genau wie früher: rot, Stoß je Schlag, 3/2/1 Zellen)
//   x, z        Lage auf dem Sand. Der Versatz steckt in allen Weltpunkten (pos, alt, Hügel, Mitte);
//               spitzen()/punkte() liefern Weltkoordinaten, Fischkugeln bleiben in Weltkoordinaten.
//               Radiale Bezüge (Stoß) rechnen relativ zur eigenen Mitte.
//   palette     Farbband aus raster.js ("anemone", "anemone_rosa", …). Spitze: "anemone" nimmt wie
//               bisher das Band "spitze", jede andere Palette ihr eigenes helles Ende.
//   dicke       Faktor auf die Zellbreiten 5 / 3.5 / 2 (Wurzel u < 0.35 / Mitte u < 0.75 / Spitze),
//               gerundet, mindestens 2 / 1 / 1. Ohne dicke: die alten Breiten 3/2/1 (klein 2/1/1).
//   art         "stoss" (bisher: radialer Stoß je Schlag) oder "wiegen" (siehe unten).
//   zeichenArt  Art der Rasterzellen (ART_ANEMONE, Schmuck: ART_SCHMUCK).
//   phase       eigener Phasenversatz des Wiegens (rad), ausschlag: Faktor auf die Wiegekraft.
//
// WIEGEN (art "wiegen"): kein Stoß je Schlag, Eigenwelle auf 40 %, Strömung und Bass weich geglättet
//   (sonst zuckt der Schlaganteil der Strömung). Ein Phasen-Oszillator `wiegPhase` macht eine volle
//   Schwingung je 2 Schläge und läuft mit π·bpm/60 rad/s (ohne bpm 0.8π = 0.4 Hz). Mit Taktraster
//   (taktAn) wird er weich (glaetten 0.5 s, höchstens 0.15 rad je 1/60 s, also unabhängig von der Bildrate) zur Sollphase
//   π·(schlaege + takt) + π/2 + vorlauf(ω) + phase gezogen: ohne Vorlauf läge der Höhepunkt der Kraft
//   (sin = ±1) auf dem Schlag. vorlauf(ω) = π/8 (⅛ Schlag) plus der mit ω wachsende Nachlauf der weichen
//   Arme (ω auf 60…180 BPM geklemmt); so liegt der Höhepunkt der Auslenkung vor dem Schlag (gemessen mit
//   der echten Kette Szene3D → Verhalten, 60 Bilder/s: 60 BPM 113 ms, 120 BPM 76 ms, 180 BPM 85 ms):
//   die Anemone tanzt vor, die Fische folgen. schlaege muss zu takt passen (szene3d zählt den schon
//   geplanten, noch nicht erreichten Schlag nicht mit), sonst springt die Sollphase um π. Ohne Raster gibt
//   ein roher Schlag (Flanke über 0.99) +0.1 rad Anschub. Einrasten und Ausfallen springen also nie.
//   Wiegekraft seitlich (x, z halb): sin(wiegPhase)·(0.35 + 0.65·bass)·ausschlag·KRAFT·skala·0.5,
//   wie die Strömung zur Spitze hin stärker.
//
// SCHRITT (feste Unterschritte von 1/60 s mit Restzeit, dt vorher auf 0.1 begrenzt)
//   Die Kette rechnet immer mit h = 1/60 s, wie bei der Messung des Vorlaufs: kürzere Bilder sammeln die
//   Zeit, bis ein Unterschritt voll ist (bei 120 Bildern/s jedes zweite Bild), der Rest geht ins nächste Bild.
//   Mit h als Variable hinge die Kette von der Bildrate ab (die Lagefeder steif·h·60 wirkt im Verlet wie
//   steif·60/h: bei 120 Bildern/s rund 11 % weniger Ausschlag und 20 ms mehr Vorlauf), und auch eine
//   auf h umgerechnete Feder träfe die 60-Hz-Kette nicht (Glieder und Feder je Unterschritt von der Wurzel her).
//   Oszillator, Glättung, Zusammenziehen und Leuchten laufen weiter je Bild mit dem echten dt.
//   Strömung, Wiegen und eigene Welle → Feder zur Ruhelage am Elterglied (Wurzel 0.20 … Spitze 0.012)
//   → Fischkugeln → Gliedlänge halten → Fischkugeln (die letzte Wahl gewinnt: nie im Fisch).
(function (wurzel) {
  "use strict";

  const R3 = typeof require === "function"
    ? Object.assign({}, require("./raum.js"), require("./raster.js"), { zufallsquelle: require("./riff.js").zufallsquelle })
    : Object.assign({}, wurzel.Riff3D, { zufallsquelle: (wurzel.Riff3D && wurzel.Riff3D.zufallsquelle) || wurzel.Riff.zufallsquelle });

  const HALB_X = 1.1, HALB_Y = 0.36, HALB_Z = 0.8;     // Hügel
  const H = 1 / 60;                                    // fester Unterschritt der Kette
  const DT_MAX = 0.1;
  const STEIF_WURZEL = 0.20, STEIF_SPITZE = 0.012;     // Anteil der Abweichung, der je 1/60 s zurückgeholt wird
  const DAEMPFUNG = 0.96;                              // Geschwindigkeitsrest je 1/60 s
  const KRAFT = 18;                                    // Strömungskraft in Welteinheiten/s² je Einheit Stärke
  const KONTAKT_ZEIT = 0.6;                            // so lange leuchtet eine berührte Spitze voll
  const KUERZUNG = 0.35;                               // zusammenziehen = 1 kürzt die Gliedlänge um 35 %
  // Vorlauf der Wiegekraft vor dem Schlag (rad der 2-Schlag-Schwingung): ⅛ Schlag (π/8) plus der Nachlauf
  // der weichen Arme, der mit der Wiegefrequenz ω stark wächst (≈ ω³; abgestimmt mit der echten Kette
  // Szene3D → Verhalten → Anemone bei 60…180 BPM, Skala 0.65; ein linearer Anteil brachte nichts).
  const VORLAUF = Math.PI / 8, TRAEG_3 = 0.0016;
  // Nur im gemessenen Bereich 60…180 BPM: außerhalb wird ω geklemmt (die Kubik liefe sonst davon,
  // bei 200 BPM fast ein halber Schlag Vorlauf).
  const OMEGA_MIN = Math.PI * 60 / 60, OMEGA_MAX = Math.PI * 180 / 60;
  const vorlauf = (omega) => {
    const w = omega < OMEGA_MIN ? OMEGA_MIN : omega > OMEGA_MAX ? OMEGA_MAX : omega;
    return VORLAUF + TRAEG_3 * w * w * w;
  };
  const WIEG_GRUND = 0.8 * Math.PI;                    // rad/s ohne bekannte bpm (0.4 Hz)
  const WIEG_ZUG = 0.5, WIEG_KORR_MAX = 0.15;          // Nachziehen zur Sollphase: Zeitkonstante (s), Höchstkorrektur je 1/60 s
  const WIEG_EIGEN = 0.4;                              // Anteil der Eigenwelle beim Wiegen
  const WIEG_GLATT = 0.4;                              // Glättung von Strömung und Bass beim Wiegen (s)
  const ZWEI_PI = 2 * Math.PI;
  const UM_REICHWEITE = 2.5;                           // Armpunkte bis 2.5·r von der Kugelmitte werden angezogen
  const UM_HUELLE = 0.03;                              // Sollabstand über der Kugelhaut
  const UM_ZUG = 0.6;                                  // Stärke (· KRAFT · skala · umarmen)
  const UM_VERSTAERKUNG = 1;                           // Abgleich der Anziehung (Positionsschritt statt Kraft)
  const UM_BREMSE = 0.3;                               // Geschwindigkeitsverlust je Unterschritt an der Hülle
  const UM_AN = 0.3, UM_AUS = 0.5;                     // Glättung des Umarmens: Anstieg / Loslassen (s)
  const UM_DAEMPF = 0.5;                               // Eigenwelle und Wiegen nahe der Kugel auf 50 %
  const MAX_UM = 8;                                    // Fischkugeln mit eigenem Umarmen-Zustand
  const HUEGEL_RINGE = 26, HUEGEL_SEKTOREN = 140;      // dicht genug auch von schräg oben (Kamera geneigt)

  const G_LINKS = R3.GLYPHEN.indexOf("("), G_RECHTS = R3.GLYPHEN.indexOf(")");
  const G_SPITZE = R3.GLYPHEN.indexOf("*");
  const G_FUELL = [R3.GLYPHEN.indexOf("8"), R3.GLYPHEN.indexOf("0"), R3.GLYPHEN.indexOf("o")];
  const G_SENKRECHT = R3.strichzeichen(0, 1);

  const endlich = (x, ersatz) => (Number.isFinite(x) ? x : ersatz);
  const klemme = (x, lo, hi) => (x < lo ? lo : x > hi ? hi : x);
  const glaetten = (dt, tau) => 1 - Math.exp(-dt / tau);
  const winkel = (d) => { d %= ZWEI_PI; return d > Math.PI ? d - ZWEI_PI : d < -Math.PI ? d + ZWEI_PI : d; };

  class Anemone3D {
    constructor(seed, arme = 40, glieder = 12, skala = 1, opt = {}) {
      const z = R3.zufallsquelle(seed);
      skala = skala > 0.1 ? (skala < 2 ? skala : 2) : 1;
      this.skala = skala;
      opt = opt || {};
      const versX = this.ox = endlich(opt.x, 0), versZ = this.oz = endlich(opt.z, 0);
      this.palette = R3.FARBEN[opt.palette] ? opt.palette : "anemone";
      this.zeichenArt = opt.zeichenArt !== undefined ? opt.zeichenArt : R3.ART_ANEMONE;
      this.wiegen = opt.art === "wiegen";
      this.wiegVersatz = endlich(opt.phase, 0);
      this.ausschlag = klemme(endlich(opt.ausschlag, 1), 0, 3);
      this.wiegPhase = winkel(Math.PI / 2 + vorlauf(WIEG_GRUND) + this.wiegVersatz);
      if (this.wiegPhase < 0) this.wiegPhase += ZWEI_PI;
      this.wiegBpm = 0;                                // letzte bekannte bpm
      this.schlagVorher = 0;
      this.stromGlatt = -1;                            // < 0: noch nicht gesetzt
      this.bassGlatt = 0;
      this.mitte = new Float32Array([versX, 0.2, versZ]);
      const HX = this.hx = HALB_X * skala, HY = this.hy = HALB_Y * skala, HZ = this.hz = HALB_Z * skala;
      this.huegelHoehe = HY;
      this.duenn = skala < 0.8;                        // kleine Anemone: Arme stehen steiler (ohne dicke: 2/1/1 Zellen)
      // Zellbreite je Glied (Wurzel → Spitze)
      this.breite = new Uint8Array(glieder);
      const dicke = endlich(opt.dicke, NaN);
      for (let i = 0; i < glieder; i++) {
        const u = i / glieder;
        if (dicke > 0) {
          const b = u < 0.35 ? 5 : u < 0.75 ? 3.5 : 2, min = u < 0.35 ? 2 : 1;
          this.breite[i] = Math.max(min, Math.round(dicke * b));
        } else {
          this.breite[i] = this.duenn ? (u < 0.5 ? 2 : 1) : u < 0.5 ? 3 : u < 0.8 ? 2 : 1;
        }
      }
      this.arme = arme;
      this.G = this.glieder = glieder;
      const N = this.N = glieder + 1;
      const n = this.n = arme * N;
      this.pos = new Float32Array(n * 3);
      this.alt = new Float32Array(n * 3);
      this.ruhe = new Float32Array(n * 3);             // Ruherichtung je Glied (Einheitsvektor, vom Eltern zum Glied)
      this.laenge = new Float32Array(arme);            // Gliedlänge je Arm (Ruhe)
      this.rhythmus = new Float32Array(arme);
      this.phase = new Float32Array(arme);
      this.kontakt = new Float32Array(arme);           // Restzeit des vollen Leuchtens
      this.steif = new Float32Array(N);
      this.farbBasis = new Uint8Array(N);              // Anemonenfarbe nach Höhe entlang des Arms
      this._spitzen = new Float32Array(arme * 3);
      this.sx = new Float32Array(n);
      this.sy = new Float32Array(n);
      this.sz = new Float32Array(n);
      this.msx = new Float32Array(1); this.msy = new Float32Array(1); this.msz = new Float32Array(1);
      this.beruehrungen = 0;
      this.zus = 0;                                    // geglättetes zusammenziehen
      this.t = 0;
      this.umGlatt = new Float32Array(MAX_UM);         // geglättetes umarmen je Fischkugel
      this.nah = new Float32Array(arme);               // 0…1: Arm nahe einer umarmten Kugel (dämpft Wiegen)
      this._nahZiel = 0;
      this.rest = 0;                                   // noch nicht gerechnete Zeit (< H)
      this.hoehe = 0;

      for (let i = 0; i < N; i++) {
        const u = i / glieder;
        this.steif[i] = STEIF_WURZEL + (STEIF_SPITZE - STEIF_WURZEL) * Math.pow(u, 0.6);
        this.farbBasis[i] = R3.farbe(this.palette, 0.28 + 0.62 * u);
      }

      for (let a = 0; a < arme; a++) {
        const u = z();
        const breite = 0.06 + 1.12 * Math.pow(u, 1.15);
        const rho = Math.min(0.97, breite / HALB_X);
        const w = z.zwischen(0, 2 * Math.PI);
        const wx = HX * rho * Math.cos(w), wz = HZ * rho * Math.sin(w);
        const wy = HY * Math.sqrt(1 - rho * rho);
        // Flächennormale des Ellipsoids, mit der Senkrechten gemischt: Arme stehen auf und lehnen nach außen.
        let nx = wx / (HX * HX), ny = wy / (HY * HY), nz = wz / (HZ * HZ);
        const nl = Math.hypot(nx, ny, nz) || 1;
        nx /= nl; ny /= nl; nz /= nl;
        // kleine Anemone: Arme stehen steiler (die geneigte Kamera sieht sie sonst als flaches Polster)
        const lehne = this.duenn ? 0.28 : 0.55;
        let bx = lehne * nx, by = 0.85 + 0.35 * ny, bz = lehne * nz;
        const bl = Math.hypot(bx, by, bz);
        bx /= bl; by /= bl; bz /= bl;
        const aussen = Math.hypot(nx, nz) || 1;
        const ox = nx / aussen, oz = nz / aussen;
        const kruemmung = z.zwischen(0.1, 0.45) * (this.duenn ? 0.6 : 1);
        this.laenge[a] = skala * (0.6 + 0.42 * u) / glieder;
        this.rhythmus[a] = z.zwischen(1.1, 2.6);
        this.phase[a] = z.zwischen(0, 2 * Math.PI);
        const o = a * N * 3;
        this.pos[o] = wx + versX; this.pos[o + 1] = wy; this.pos[o + 2] = wz + versZ;
        for (let i = 1; i < N; i++) {
          const k = i / glieder;
          let dx = bx + ox * kruemmung * k, dy = by - 0.25 * k * k, dz = bz + oz * kruemmung * k;
          const dl = Math.hypot(dx, dy, dz);
          dx /= dl; dy /= dl; dz /= dl;
          const q = o + i * 3;
          this.ruhe[q] = dx; this.ruhe[q + 1] = dy; this.ruhe[q + 2] = dz;
          this.pos[q] = this.pos[q - 3] + dx * this.laenge[a];
          this.pos[q + 1] = this.pos[q - 2] + dy * this.laenge[a];
          this.pos[q + 2] = this.pos[q - 1] + dz * this.laenge[a];
        }
      }
      this.alt.set(this.pos);
      this._huegel(z);
      this._spitzenAktualisieren();
      let hoch = 0;
      for (let a = 0; a < arme; a++) hoch = Math.max(hoch, this._spitzen[a * 3 + 1]);
      this.hoehe = hoch;                               // höchste Spitze in Ruhe (Welteinheiten über dem Boden)
    }

    // Hügelpunkte mit festem Licht: Zeichen und Farbe stehen von Anfang an fest.
    _huegel(z) {
      // Auflösung folgt der Größe (ab Skala 0.65 voll): kleine Schmuck-Anemonen brauchen weniger Hügelpunkte
      const f = Math.min(1, this.skala / 0.65);
      const RINGE = Math.max(8, Math.round(HUEGEL_RINGE * f)), SEKTOREN = Math.max(40, Math.round(HUEGEL_SEKTOREN * f));
      const m = RINGE * SEKTOREN;
      this.hp = new Float32Array(m * 3);
      this.hg = new Uint8Array(m);
      this.hf = new Uint8Array(m);
      this.hsx = new Float32Array(m);
      this.hsy = new Float32Array(m);
      this.hsz = new Float32Array(m);
      const L = R3.LICHT, HX = this.hx, HY = this.hy, HZ = this.hz;
      let k = 0;
      for (let r = 0; r < RINGE; r++) {
        const b = (r + 0.5) / RINGE * (Math.PI / 2);    // Breite: 0 = Rand, π/2 = Spitze
        const versatz = z();                                    // je Ring versetzt: kein Moiré
        for (let s = 0; s < SEKTOREN; s++) {
          const l = (s + versatz) / SEKTOREN * 2 * Math.PI;
          const cx = Math.cos(b) * Math.cos(l), cz = Math.cos(b) * Math.sin(l), cy = Math.sin(b);
          this.hp[k * 3] = HX * cx + this.ox; this.hp[k * 3 + 1] = HY * cy; this.hp[k * 3 + 2] = HZ * cz + this.oz;
          let nx = cx / HX, ny = cy / HY, nz = cz / HZ;
          const nl = Math.hypot(nx, ny, nz);
          const licht = Math.max(0, (nx * L[0] + ny * L[1] + nz * L[2]) / nl);
          const hell = 0.12 + 0.5 * licht;
          // kleine Anemone: Hügel ruhiger (dünnere Zeichen), damit die Arme das Bild bestimmen
          this.hg[k] = R3.rampenzeichen(this.duenn ? 0.02 + 0.22 * licht : 0.25 + 0.55 * licht);
          this.hf[k] = R3.farbe(this.palette, hell);
          k++;
        }
      }
    }

    _spitzenAktualisieren() {
      const N = this.N;
      for (let a = 0; a < this.arme; a++) {
        const q = (a * N + N - 1) * 3;
        this._spitzen[a * 3] = this.pos[q]; this._spitzen[a * 3 + 1] = this.pos[q + 1]; this._spitzen[a * 3 + 2] = this.pos[q + 2];
      }
    }

    // Spitzen aller Arme (xyz hintereinander, arme*3). Das Array bleibt dasselbe Objekt.
    spitzen() { return this._spitzen; }

    // Alle Gliedpunkte (xyz hintereinander, arme*(glieder+1)*3), je Arm Wurzel zuerst.
    punkte() { return this.pos; }

    schritt(dt, antrieb) {
      dt = endlich(dt, 1 / 60);
      dt = dt < 0 ? 0 : dt > DT_MAX ? DT_MAX : dt;
      if (dt === 0) return;
      const a = antrieb || {};
      const strom = klemme(endlich(a.stroemung, 0), 0, 4);
      const schlag = klemme(endlich(a.schlag, 0), 0, 2);
      const zielZus = klemme(endlich(a.zusammenziehen, 0), 0, 1);
      const fisch = a.fisch || null;
      const nf = fisch ? fisch.length : 0;
      // feste Unterschritte: gesammelte Zeit, 1e-9 gegen Rundung (2 × 1/120 ergibt genau einen Unterschritt)
      const zeit = this.rest + dt;
      const teile = Math.floor(zeit / H + 1e-9);
      this.rest = teile > 0 ? Math.max(0, zeit - teile * H) : zeit;
      const h = H, hh = h * h;
      const daempf = DAEMPFUNG;
      const N = this.N, G = this.G, pos = this.pos, alt = this.alt, ruhe = this.ruhe, steif = this.steif;
      const arme = this.arme;

      this.zus += (zielZus - this.zus) * (1 - Math.exp(-dt / 0.25));
      const lf = 1 - KUERZUNG * this.zus;
      const wiegen = this.wiegen;
      let wieg = 0, stromWirk = strom;
      if (wiegen) {
        this._wiegeTakt(dt, a, schlag);
        const g = glaetten(dt, WIEG_GLATT);
        this.stromGlatt = this.stromGlatt < 0 ? strom : this.stromGlatt + (strom - this.stromGlatt) * g;
        this.bassGlatt += (klemme(endlich(a.bass, 0), 0, 1.5) - this.bassGlatt) * g;
        stromWirk = this.stromGlatt;
        wieg = Math.sin(this.wiegPhase) * (0.35 + 0.65 * this.bassGlatt) * this.ausschlag * KRAFT * this.skala * 0.5;
      }
      const ox = this.ox, oz = this.oz;
      for (let f = 0; f < MAX_UM; f++) {
        const ziel = f < nf ? klemme(endlich(fisch[f].umarmen, 0), 0, 1) : 0;
        const u = this.umGlatt[f];
        this.umGlatt[f] = u + (ziel - u) * glaetten(dt, ziel > u ? UM_AN : UM_AUS);
        if (this.umGlatt[f] < 1e-4 && ziel === 0) this.umGlatt[f] = 0;
      }
      const nahZug = glaetten(H, 0.15);

      for (let s = 0; s < teile; s++) {
        this.t += h;
        const t = this.t;
        const kraft = KRAFT * this.skala;               // kleinere Anemone: gleiche Biegung im Verhältnis
        const fx = stromWirk * Math.sin(0.7 * t) * 0.6 * kraft + wieg, fz = stromWirk * Math.cos(0.5 * t) * 0.6 * kraft + 0.5 * wieg;
        const eigen = (0.05 + stromWirk) * kraft * 0.5 * (wiegen ? WIEG_EIGEN : 1);
        const stoss = wiegen ? 0 : schlag * 30 * this.skala;
        for (let k = 0; k < arme; k++) {
          const o = k * N * 3;
          const w = this.rhythmus[k] * t + this.phase[k];
          const dm = 1 - (1 - UM_DAEMPF) * this.nah[k];  // nahe der umarmten Kugel: Welle und Wiegen gedämpft
          const ex = eigen * dm * Math.sin(w), ey = eigen * dm * 0.3 * Math.cos(w * 1.3), ez = eigen * dm * Math.sin(0.8 * w + 1.3);
          const wx = wieg * dm;
          const rx = pos[o] - ox, rz = pos[o + 2] - oz;
          const rl = Math.hypot(rx, rz) || 1;
          const sx = stoss * rx / rl, sz = stoss * rz / rl;
          for (let i = 1; i < N; i++) {
            const q = o + i * 3, p = q - 3;
            const u = i / G;
            // Verlet: Geschwindigkeit aus der letzten Lage, gedämpft, dazu die Kräfte (wirken stärker zur Spitze hin).
            const vx = (pos[q] - alt[q]) * daempf, vy = (pos[q + 1] - alt[q + 1]) * daempf, vz = (pos[q + 2] - alt[q + 2]) * daempf;
            alt[q] = pos[q]; alt[q + 1] = pos[q + 1]; alt[q + 2] = pos[q + 2];
            pos[q] += vx + (fx - wieg + wx + ex + sx) * u * hh;
            pos[q + 1] += vy + ey * u * hh;
            pos[q + 2] += vz + (fz - 0.5 * wieg + 0.5 * wx + ez + sz) * u * hh;
            // Feder zur Ruhelage am (schon bewegten) Elterglied.
            const l = this.laenge[k] * lf;
            const k1 = steif[i];
            pos[q] += (pos[p] + ruhe[q] * l - pos[q]) * k1;
            pos[q + 1] += (pos[p + 1] + ruhe[q + 1] * l - pos[q + 1]) * k1;
            pos[q + 2] += (pos[p + 2] + ruhe[q + 2] * l - pos[q + 2]) * k1;
          }
          this._kontakte(k, fisch, nf);
          // Gliedlänge halten (von der Wurzel zur Spitze, das Kind folgt dem Eltern).
          const l = this.laenge[k] * lf;
          for (let i = 1; i < N; i++) {
            const q = o + i * 3, p = q - 3;
            const dx = pos[q] - pos[p], dy = pos[q + 1] - pos[p + 1], dz = pos[q + 2] - pos[p + 2];
            const d = Math.sqrt(dx * dx + dy * dy + dz * dz);
            if (d > 1e-6) {
              const f = l / d;
              pos[q] = pos[p] + dx * f; pos[q + 1] = pos[p + 1] + dy * f; pos[q + 2] = pos[p + 2] + dz * f;
            } else {
              pos[q] = pos[p]; pos[q + 1] = pos[p + 1] + l; pos[q + 2] = pos[p + 2];
            }
          }
          this._kontakte(k, fisch, nf);
          this.nah[k] += (this._nahZiel - this.nah[k]) * nahZug;
        }
      }
      for (let k = 0; k < arme; k++) if (this.kontakt[k] > 0) this.kontakt[k] = Math.max(0, this.kontakt[k] - dt);
      this._spitzenAktualisieren();
    }

    // Wiege-Oszillator, einmal je Bild: läuft mit π·bpm/60, mit Raster weich zur Sollphase gezogen.
    _wiegeTakt(dt, a, schlag) {
      const bpm = endlich(a.bpm, 0);
      if (bpm >= 20 && bpm <= 300) this.wiegBpm = bpm;
      const omega = this.wiegBpm > 0 ? Math.PI * this.wiegBpm / 60 : WIEG_GRUND;
      let p = this.wiegPhase + omega * dt;
      if (a.taktAn) {
        const takt = klemme(endlich(a.takt, 0), 0, 1), schlaege = endlich(a.schlaege, 0);
        const soll = Math.PI * ((schlaege % 2) + takt) + Math.PI / 2 + vorlauf(omega) + this.wiegVersatz;
        // Zug 1 − exp(−dt/τ) ist für jede Bildrate exakt; die Grenze gilt je Zeit (je 1/60 s), nicht je Bild.
        const grenze = WIEG_KORR_MAX * dt * 60;
        p += klemme(winkel(soll - p) * glaetten(dt, WIEG_ZUG), -grenze, grenze);
      } else if (schlag > 0.99 && this.schlagVorher <= 0.99) {
        p += 0.1;
      }
      this.schlagVorher = schlag;
      p %= ZWEI_PI;
      this.wiegPhase = p < 0 ? p + ZWEI_PI : p;
    }

    // Schiebt die Glieder des Arms k aus allen Fischkugeln und merkt sich Berührungen.
    _kontakte(k, fisch, nf) {
      if (nf === 0) { this._nahZiel = 0; return; }
      const N = this.N, pos = this.pos, alt = this.alt, o = k * N * 3;
      let beruehrt = false, nah = 0;
      for (let f = 0; f < nf; f++) {
        const F = fisch[f];
        const cx = F.x, cy = F.y, cz = F.z, r = F.r + 0.02;
        if (!(r > 0.02)) continue;
        // Umarmen: Anziehung zur Hülle, zur Spitze stärker; die Sperre darunter gewinnt.
        const um = f < MAX_UM ? this.umGlatt[f] : 0;
        if (um > 0) {
          const reich = UM_REICHWEITE * F.r, huelle = F.r + UM_HUELLE;
          const zug = UM_ZUG * KRAFT * this.skala * um * UM_VERSTAERKUNG * H;
          for (let i = 1; i < N; i++) {
            const q = o + i * 3;
            const dx = pos[q] - cx, dy = pos[q + 1] - cy, dz = pos[q + 2] - cz;
            const d = Math.sqrt(dx * dx + dy * dy + dz * dz);
            if (d > reich || d < 1e-5) continue;
            nah = um;
            const m = klemme(zug * (i / this.G) * (d - huelle) / d, -0.5, 0.5);
            pos[q] -= dx * m; pos[q + 1] -= dy * m; pos[q + 2] -= dz * m;
            // Reibung an der Hülle: ein Teil der Geschwindigkeit geht verloren, die Arme liegen ruhig an.
            const bremse = UM_BREMSE * um;
            alt[q] += (pos[q] - alt[q]) * bremse; alt[q + 1] += (pos[q + 1] - alt[q + 1]) * bremse; alt[q + 2] += (pos[q + 2] - alt[q + 2]) * bremse;
          }
        }
        for (let i = 1; i < N; i++) {
          const q = o + i * 3;
          const dx = pos[q] - cx, dy = pos[q + 1] - cy, dz = pos[q + 2] - cz;
          const d2 = dx * dx + dy * dy + dz * dz;
          if (d2 < r * r) {
            beruehrt = true;
            const d = Math.sqrt(d2);
            if (d > 1e-5) {
              const m = r / d;
              pos[q] = cx + dx * m; pos[q + 1] = cy + dy * m; pos[q + 2] = cz + dz * m;
            } else {
              pos[q + 1] = cy + r;
            }
          }
        }
      }
      this._nahZiel = nah;
      if (beruehrt) {
        if (this.kontakt[k] <= 0) this.beruehrungen++;
        this.kontakt[k] = KONTAKT_ZEIT;
      }
    }

    zeichne(raster, kamera, glut) {
      const g = klemme(endlich(glut, 0), 0, 1);
      const N = this.N, G = this.G, arme = this.arme;
      const sx = this.sx, sy = this.sy, sz = this.sz;
      kamera.projiziere(this.pos, this.n, sx, sy, sz);
      // Tiefenstufen relativ zur Anemonenmitte (die Kamera schwenkt, ihr z ist relativ zum Fisch)
      kamera.projiziere(this.mitte, 1, this.msx, this.msy, this.msz);
      const art = this.zeichenArt;
      const z0 = this.msz[0];

      // Hügel zuerst (ruhige, dunkle Fläche), Arme gewinnen bei gleicher Tiefe.
      const m = this.hg.length;
      kamera.projiziere(this.hp, m, this.hsx, this.hsy, this.hsz);
      for (let i = 0; i < m; i++) {
        const t = this.hsz[i];
        raster.setze(this.hsx[i], this.hsy[i], t, this.hg[i], R3.dunkler(this.hf[i], tiefeStufen(t - z0, this.skala)), art);
      }

      for (let a = 0; a < arme; a++) {
        const o = a * N;
        for (let i = 0; i < G; i++) {
          const j = o + i, j1 = j + 1;
          const x0 = sx[j], y0 = sy[j], x1 = sx[j1], y1 = sy[j1];
          const dx = x1 - x0, dy = y1 - y0;
          const u = i / G;
          const breite = this.breite[i], rand0 = -(breite - 1) / 2;
          let glyph = R3.strichzeichen(dx, -dy);
          const senkrecht = glyph === G_SENKRECHT;
          const links = breite >= 2 && senkrecht ? G_LINKS : glyph;
          const rechts = breite >= 2 && senkrecht ? G_RECHTS : glyph;
          const fuell = G_FUELL[u < 0.2 ? 0 : u < 0.35 ? 1 : 2];
          let schritte = Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) * 2);
          schritte = schritte < 1 ? 1 : schritte > 80 ? 80 : schritte;
          for (let s = 0; s <= schritte; s++) {
            const f = s / schritte;
            const x = x0 + dx * f, y = y0 + dy * f;
            const z = sz[j] + (sz[j1] - sz[j]) * f - 0.03;
            const farbe = R3.dunkler(this.farbBasis[i], tiefeStufen(z - z0, this.skala));
            if (breite === 1) {
              raster.setze(x, y, z, glyph, farbe, art);
            } else {
              // Rand ( ) außen, Füllzeichen dazwischen (Breite 2: nur Rand)
              for (let c = 0; c < breite; c++) {
                const zeichen = c === 0 ? links : c === breite - 1 ? rechts : fuell;
                raster.setze(x + rand0 + c, y, z, zeichen, farbe, art);
              }
            }
          }
        }
        // Spitze: leuchtet mit glut, nach Berührung 0.6 s lang voll.
        const j = o + G;
        const hell = this.kontakt[a] > 0 ? 1 : 0.4 + 0.6 * g;
        const spitze = this.palette === "anemone" ? R3.farbe("spitze", hell) : R3.farbe(this.palette, 0.8 + 0.2 * hell);
        raster.setze(sx[j], sy[j], sz[j] - 0.06, G_SPITZE, spitze, art);
      }
    }
  }

  // Tiefe relativ zur Anemonenmitte → 0…3 Stufen dunkler: vorne (−0.8·skala) hell, hinten (+0.8·skala) dunkel.
  function tiefeStufen(z, skala) {
    const s = Math.round((z / skala + 0.8) / 1.6 * 3);
    return s < 0 ? 0 : s > 3 ? 3 : s;
  }

  const API = { Anemone3D, vorlauf };
  if (typeof module !== "undefined" && module.exports) module.exports = API;
  else wurzel.Riff3D = Object.assign(wurzel.Riff3D || {}, API);
})(typeof window !== "undefined" ? window : this);
