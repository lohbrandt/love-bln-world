// verhalten.js – Der Equalizer steuert, wie die Fische schwimmen: drei Regler statt harter Zustände,
// die Bewegung selbst rechnet der Yuka-Bewegungskern (bewegung.js) aus gewichteten Verhalten.
// Läuft im Browser (window.Riff3D) und unter Node (require) für die Tests.
//
// REGLER (je 0…1, geglättet; daraus Gewichte, Tempo und Radien)
//   ausflug  Ziel 0.15 + 0.6·mitte + 0.4·pegel (τ 2 s): 0 eng und langsam bei der Anemone, 1 weit und schnell.
//   tanz     1, solange Musik mit Schlägen erkannt ist (mind. 4 Einsätze im Fenster, 2 s Anlauf, Hysterese),
//            sonst 0 (τ 1.2 s): blendet den Paartanz (tanz.js) ein, Wander und Heimzug aus.
//   ruhe     1 bei Stille > 4 s (nicht im Versteck), sonst 0 (τ 1.5 s): enger Heimzug (r 0.8), langsam.
//   Gewichte je Fisch (bewegung.js): wander (1 − tanz)·(0.4 + 0.6·ausflug)·(1 − 0.6·ruhe), heim (1 − tanz),
//   tanz (Fisch 0 und 1), trennung 1 (im Tanz 0.3, beim Schmiegen/Kuscheln aus), welt 1; alle × (1 − Anteil
//   eines Ablaufs). Tempo max(0.25, (0.25 + 1.1·mitte + 1.5·schlag)·(1 − 0.6·ruhe)), im Tanz ≥ 3.5,
//   Kraft BESCHL (6), in der Flucht 14.
//
// ZUHAUSE (Heimzug, kein fester Platz)
//   Die Anemone zieht wie ein Magnet: Heimkugel um (0, Spitzen + 0.45, 0.2) bzw. für Fisch 1 (0.35, Spitzen
//   + 0.35, 0.4). Jeder Fisch wechselt zwischen „draußen“ (Fisch 0
//   7–10 s, Fisch 1 6–10 s) und „daheim“ (Radius 0.9; Fisch 0 3–5 s, Fisch 1 5–9 s, gezählt ab r < 1.4); der Radius folgt
//   weich (τ 1.5 s); weit draußen ist die Kugel in x bis 1.6× gedehnt (die Welt ist breit). Daheim streift der Fisch durch und um die Arme, über der Kuppel.
//
// ABLÄUFE (ein Ziel „ablauf“ je Fisch, Vorrang von oben)
//   flucht    Knall: 2.5 s Sprint zwischen die Arme (Gewicht 3, τ 0.05 – bewusst hart), Kuppel aus.
//   trost     ruhen nach flucht (3…6 s): Fisch 0 und 1 liegen eingeschmiegt (Liegeplätze, Wiegen).
//   kuscheln  Begegnung „kuscheln“ (begegnung.js): ihre Ziele mit Gewicht 2 (τ 0.8).
//   schmiegen Heimkehr: kommt ein Fisch (0 oder 1) daheim nach einem Ausflug (r > 1.6) in r < 1.0 an, schmiegt
//             er sich mit p 1/3 (spätestens bei der 4. freien Heimkehr) und frühestens 40 s nach dem letzten Mal ein: über die Spitzen (Anflug), langsam
//             (≤ 0.5/s) hinab auf den Liegeplatz, 3…6 s liegen (Uhr läuft nur nahe am Platz; umarmen → 1),
//             wiegen x ±0.08 bei 0.4 Hz, yaw ±0.15; dann Aufstieg über die Spitzen und hinaus.
//   frontal   alle 20…35 s Erkunden, wenn Fisch 0 draußen ist: vorn auf die Kamera zu (z −2.5…−2.0,
//             y 1.0…1.8, x ± 0.5…2), bis 0.3 nah oder 6 s.
//   laichen   Begegnung „laichen“ (begegnung.js), sobald ein.brut.laichen und beide frei sind; aus erkunden oder
//             stillem ruhen, mit ein.brut.dringend auch aus dem Tanz (kein Schmiegen, Frontal,
//             Fächeln; im Panorama nicht im Aufbau oder Wild): Ziele am ein.brut.platz mit Gewicht 2, Kuppel und
//             Ausweichen aus, Tempo 0.9 im Anflug, sonst 0.7; Zustand „laichen“, auch aus stillem ruhen, hält
//             gegen Musik. ergebnis.laicht (0|1) und ergebnis.gelegt (0…1) für die Brut.
//   faecheln  solange ein.brut.pflege: alle 12…20 s abwechselnd ein Elternfisch (erkunden oder stilles ruhen, ohne
//             anderen Ablauf) dicht über den Platz (x ∓0.15, 0.24·g + 0.1 hoch), dort 2…4 s mit 2.6 Hz Schwanz,
//             Nase −0.2; höchstens 8 s. `faechelt` = Fisch-Index + 1.
//   boerse    (ein.boerse, Fisch-Börse) Tanzliebe je Platz: Zucken × (0.5 + tanzliebe), Figuren des Paars ×
//             (0.7 + 0.6·Mittel); versatz je Platz in Schlägen: der Schlag kommt so viel später. Ohne Angabe wie bisher.
//             Wechselt ein Platz den Fisch (anderer Körper in `fische`), übernimmt der Kern dessen Lage.
//   folgen    Fisch 1 folgt zeitweise (40 %, 6–12 s) dem großen mit Abstand 1.5, Gewicht 0.6.
//   Wechselt der Zustand (tanzen, Begegnung, flucht), endet das Einschmiegen sofort; umarmen fällt weich.
//
// PAARTANZ
//   Fisch 0 und 1 tanzen um eine eigene, wandernde Paarmitte (Yuka-Tier ohne Bild, Wander + Heimzug
//   r 1.5 + 3·ausflug, über der Kuppel). Ohne Tanz sitzt sie zwischen den Fischen. Figuren aus tanz.js
//   (Körperlänge 1.5), Blick aus der Figur. ergebnis.kameraZiel mischt Fisch 0 und Paarmitte: ohne Tanz
//   Fisch 0, im Tanz die Mitte zwischen beiden (so bleiben der große Fisch und das Paar im Bild).
//
// STIMMUNG UND BEGEGNUNG, POCHEN UND SEUFZER, TAKT: wie bisher (unverändert übernommen).
//   Je Schritt liest `stimmung` Pegel und Schlag-Einsatz, `begegnung` plant das Kuscheln. Am Höhepunkt
//   tanzt das Paar weiter (Figuren 1.4×), ein eigenes Antanzen gibt es nicht mehr.
//   pochen  Einsatz von k.tiefSchlag → 1, Abklingen τ 0.12 s; in flucht 0.
//   seufzer am Blasen-Ausstoß (Hi-Hat) → 1, τ 0.3 s; kurz sinkt der Fisch (Stoß vy −0.15), der Schwanz
//           schlägt langsamer. Die erste Blase ist groß, jeder 3. Seufzer bringt 1–2 kleine dazu.
//   Takt    Raster rastet am ersten Einsatz ein, Einsätze ziehen die Phase nach; jeder 4. Schlag ist die Eins.
//           Shimmy je Schlag mit Versatz und Temperament (Eins nie ausgelassen), Stärke tanzen 1, erkunden
//           1/3, sonst 0; schiebt leicht vorwärts. Im Tanz schlägt der Schwanz mit bpm/60 (≤ 90 BPM doppelt).
//
// RICHTUNG: yaw nach der Bewegung (yaw 0 → +x, +90° → −z), im Tanz nach der Figur, liegend nach dem
// Ruheblick; pitch nach Steig-/Sinkrate (±0.35).
//
// KlangZustand wird nur im Aufruf gelesen; `schritt` gibt ein wiederverwendetes Objekt zurück.
(function (wurzel) {
  "use strict";

  const R3 = typeof require === "function"
    ? Object.assign({ zufallsquelle: require("./riff.js").zufallsquelle, Stimmung: require("./stimmung.js").Stimmung,
      Begegnung: require("./begegnung.js").Begegnung }, require("./bewegung.js"), require("./tanz.js"), require("./regie.js"))
    : Object.assign({}, wurzel.Riff3D, { zufallsquelle: (wurzel.Riff3D && wurzel.Riff3D.zufallsquelle) || wurzel.Riff.zufallsquelle });
  const { huegel, RIFF } = R3;

  const ZUSTAENDE = ["ruhen", "erkunden", "tanzen", "flucht", "kuscheln", "laichen"];
  const MAX_FISCHE = 8;
  const ZWEI_PI = 2 * Math.PI;

  const SPITZE_Y = RIFF.SPITZE_Y, HUEGEL_Y = RIFF.HUEGEL_Y;
  const HALB = 0.24;                                         // halbe Körperhöhe je groesse
  const SCHLAG_SCHWELLE = 0.99, MUSIK_FENSTER = 3, MUSIK_MIN = 4, MUSIK_FENSTER_MAX = 4.5;
  // Regler und Zuhause
  const TAU_AUSFLUG = 2, TAU_TANZ = 1.2, TAU_RUHE = 1.5, TAU_RADIUS = 1.5;
  const HEIM_R = 0.9, AUSFLUG_R = 1.0, AUSFLUG_R_WEIT = 1.5, AUSFLUG_X = 1.5, AUSFLUG_X_WEIT = 3.5, KLEIN_R = 0.7, RUHE_R = 0.8, DRAUSSEN_R = 1.6, DAHEIM_R = 1.0;
  const HOCH_WEITE = 1.4;   // Höhepunkt: Figuren 1.4× weiter (statt Antanzen)
  const PAAR_R = 1.5, PAAR_WEIT = 3, TANZ_L = 1.5, TANZ_TEMPO = 3.5;
  const FOLGE_ABSTAND = 1.5, FOLGE_P = 0.4;
  // Frontal
  const FRONTAL_MIN = 20, FRONTAL_MAX_S = 35, FRONTAL_Z_MIN = -2.5, FRONTAL_Z_MAX = -2.0;
  const FRONTAL_Y_MIN = 1.0, FRONTAL_Y_MAX = 1.8, FRONTAL_X_MIN = 0.5, FRONTAL_X_MAX = 2, FRONTAL_NAH = 0.3, FRONTAL_MAX = 6;
  // Einschmiegen
  const LIEGE_X = 0.25, LIEGE_Z1 = 0.15, LIEGE_UEBER = 0.05;
  const SCHMIEG_MIN = 3, SCHMIEG_MAX = 6, SCHMIEG_V = 0.5, SCHMIEG_NAH = 0.15;
  const SCHMIEG_P = 1 / 3, SCHMIEG_PAUSE = 40, SCHMIEG_SPAETESTENS = 4;
  const WIEG_X = 0.08, WIEG_HZ = 0.4, WIEG_YAW = 0.15, TAU_UMARMEN = 0.4;
  const ANFLUG = 1, LIEGEN = 2, AUFSTIEG = 3;
  // Ablauf-Arten
  // Panorama, Regie: Tempo ×1.25 bei schnellen Tracks, bis ×1.6 nach der Rückkehr des Basses
  const SCHNELL_FAKTOR = 1.25, SCHNELL_KRAFT = 1.5, WILD_FAKTOR = 0.6, WILD_V = 2.6, SAMMEL_V = 1.5, STILLE_HEIM_V = 0.8, WELLE_HUPF = 0.5;
  const LENK_FISCH = { gewicht: 2, stoss: 3, ring: 1.2 }, OHNE_MONITORE = [];
  const KEINER = 0, FOLGT = 1, FRONTAL = 2, SCHMIEGT = 3, KUSCHELT = 4, FLIEHT = 5, FAECHELT = 6;
  // Laichen und Fächeln (Nachwuchs, siehe brut.js)
  const LAICH_V_AN = 0.9, LAICH_V = 0.7;
  const FAECHEL_MIN = 12, FAECHEL_MAX = 20, FAECHEL_S_MIN = 2, FAECHEL_S_MAX = 4, FAECHEL_LAENGSTENS = 8;
  const FAECHEL_X = 0.15, FAECHEL_UEBER = 0.1, FAECHEL_NAH = 0.35, FAECHEL_V_MIN = 0.6, FAECHEL_V_MAX = 0.8;
  const FAECHEL_HZ = 2.6, FAECHEL_EFFORT = 0.6, FAECHEL_NEIG = -0.2;
  // Zeiten
  const FLUCHT_ZEIT = 2.5, STILLE_GRENZE = 4, TANZ_ANLAUF = 2;
  const BESCHL = 6, BESCHL_FLUCHT = 14;
  // Takt
  const NACHZIEHEN = 0.3, VORLAUF = 0.045, ZITTERN = 0.015, EINS = 1.4;
  const SHIMMY_TANZ = 1, SHIMMY_ERKUNDEN = 1 / 3, TAU_SHIMMY_OHNE = 0.12, TAU_SHIMMY_RUHIG = 0.06;
  const SHIMMY_SCHUB = 0.3, TAU_SCHUB = 0.05;
  const BAUCH_TANZ = 0.8, BAUCH_ERKUNDEN = 0.25, BAUCH_RUHE = 0.05, TAU_BAUCH = 0.4;
  const HOEHE_TAU = 0.5, HAT_SCHWELLE = 0.15, HAT_AUS = 0.05, BLAS_PAUSE = 2.2, BLAS_VERZUG = 0.25;
  const ZUG_PHASE = 4;
  // Kuscheln, Pochen, Seufzer
  const KUSCHEL_BAUCH = 0.05, KUSCHEL_HZ = 0.7, KUSCHEL_EFFORT = 0.4, KUSCHEL_V = 0.5, KUSCHEL_V_NAH = 1.0;
  const TIEF_SCHWELLE = 0.99, TAU_POCHEN = 0.12;
  const TAU_SEUFZER = 0.3, SEUFZER_SINKEN = 0.15, SEUFZER_HZ = 0.6, SEUFZER_LANGSAM = 0.3, SEUFZER_JEDER = 3;
  const TAU_YAW = 0.12, YAW_MAX = 6, TAU_PITCH = 0.2, TAU_DREH = 0.15, TAU_BREMS = 0.15, TAU_SCHWANZ = 0.25;

  const num = (x) => (typeof x === "number" && Number.isFinite(x) ? x : 0);
  const klemme = (x, lo, hi) => (x < lo ? lo : x > hi ? hi : x);
  const winkelDiff = (a) => Math.atan2(Math.sin(a), Math.cos(a));
  const glaetten = (dt, tau) => 1 - Math.exp(-dt / tau);

  class Verhalten {
    constructor(seed, welt) {
      this.welt = welt || RIFF;                     // Weltmaße (welt.js); ohne Angabe das Einzelbild
      this.xWeit = this.welt.X_MAX - 1;             // so weit reichen Ziele in x (1 Abstand zur Wand)
      this.zufall = R3.zufallsquelle((seed >>> 0) || 1);
      this.brutZufall = R3.zufallsquelle((seed >>> 0) + 12289);   // Fächeln: eigene Quelle, verschiebt nichts
      this.brut = null;                              // ein.brut des laufenden Schritts
      this.faechelt = 0;                             // 0 keiner, sonst Fisch-Index + 1
      this.faechelUhr = -1; this.faechelRest = 0; this.faechelLang = 0; this.faechelWer = 0; this.faechelNah = false;
      this.zustand = "erkunden";
      this.doppelt = false;
      this.versteckt = false;
      this.fluchtRest = 0;
      this.versteckRest = 0;
      this.tanzSeit = 0;
      this.zusammen = 0;
      this.uhr = 0;
      this.einsaetze = new Float64Array(8);
      this.einsaetze.fill(-1e9);
      this.einsatzPos = 0;
      this.schlagVorher = 0;
      this.musik = false;
      this.einsatz = false;
      this.anzahl = -1;
      this.bpm = 0;
      this.v = new Float64Array(3 * MAX_FISCHE);    // Geschwindigkeit je Fisch (aus dem Bewegungskern)
      this.ziel = new Float64Array(3 * MAX_FISCHE); // aktuelles Ablauf-Ziel je Fisch
      this.dreh = new Float64Array(MAX_FISCHE);
      this.tempoVorher = new Float64Array(MAX_FISCHE);
      this.regler = { ausflug: 0.3, tanz: 0, ruhe: 0 };
      this.bewegung = null;
      this.mitteId = -1;
      this.paartanz = new R3.Paartanz((seed >>> 0) + 17, { laenge: TANZ_L });
      this.taktEin = { taktAn: false, takt: 0, schlaege: 0, bpm: 0 };
      // Zuhause, Ausflüge, Abläufe
      this.daheim = new Uint8Array(MAX_FISCHE);
      this.heimUhr = new Float64Array(MAX_FISCHE);
      this.heimR = new Float64Array(MAX_FISCHE);
      this.heimC = new Float64Array(3 * MAX_FISCHE);   // geglättete Mitte der Heimkugel
      this.heimZ = new Float64Array(3 * MAX_FISCHE);   // Ziel der Mitte: Anemone (daheim) oder Ausflugsziel
      this.warDraussen = new Uint8Array(MAX_FISCHE);
      this.folgt = new Uint8Array(MAX_FISCHE);
      this.folgUhr = new Float64Array(MAX_FISCHE);
      this.art = new Uint8Array(MAX_FISCHE);
      this.ausflugZahl = 0;
      this.frontal = false;
      this.frontalRest = 0;
      this.frontalUhr = 20;                         // s Erkunden bis zum nächsten frontalen Anschwimmen
      this.schmiegPhase = new Uint8Array(MAX_FISCHE);
      this.schmiegt = new Uint8Array(MAX_FISCHE);
      this.schmiegFrei = new Float64Array(MAX_FISCHE);
      this.heimkehren = new Uint8Array(MAX_FISCHE);   // freie Heimkehren ohne Einschmiegen (spätestens die 4. schmiegt)
      this.halt = new Float64Array(MAX_FISCHE);
      this.liege = new Float64Array(3 * MAX_FISCHE);
      this.ruheYaw = new Float64Array(MAX_FISCHE);
      // Taktraster (eigene Zufallsquelle)
      this.taktZufall = R3.zufallsquelle(((seed >>> 0) || 1) * 31 + 7);
      this.schlaege = 0;
      this.taktAn = false;
      this.takt = 0;
      this.rasterGeplant = false;
      this.temperament = new Float64Array(MAX_FISCHE);
      this.versatz = new Float64Array(MAX_FISCHE);
      this.phaseVersatz = new Float64Array(MAX_FISCHE);
      for (let i = 0; i < MAX_FISCHE; i++) {
        this.temperament[i] = this.taktZufall.zwischen(0, 0.2);
        this.versatz[i] = this.taktZufall.zwischen(0, 0.03);
      }
      for (let i = 0; i < MAX_FISCHE; i++) this.phaseVersatz[i] = this.taktZufall.zwischen(-0.3, 0.3);
      // Ohne Musik schwimmt jeder Fisch im eigenen Rhythmus: Fisch 0 ist der Bezug (× 1), die anderen schlagen
      // 4…8 % schneller oder langsamer (aus phaseVersatz, ohne neuen Zufall), so laufen ihre Schwänze auseinander.
      this.eigen = new Float64Array(MAX_FISCHE);
      for (let i = 0; i < MAX_FISCHE; i++) {
        const pv = this.phaseVersatz[i];
        this.eigen[i] = i === 0 ? 1 : 1 + (pv < 0 ? -1 : 1) * (0.04 + 0.04 * Math.abs(pv) / 0.3);
      }
      this.wartet = new Uint8Array(MAX_FISCHE);
      this.warte = new Float64Array(MAX_FISCHE);
      this.plan = new Float64Array(MAX_FISCHE);
      this.schub = new Float64Array(MAX_FISCHE);
      this.hoeheMittel = -1; this.hatAn = false;
      this.blasPause = new Float64Array(MAX_FISCHE);
      this.blasVerzug = new Float64Array(MAX_FISCHE);
      this.seufzerZahl = new Uint8Array(MAX_FISCHE);
      this.ausgeloest = new Uint8Array(MAX_FISCHE);
      this.tiefVorher = 0;
      this.basis = "erkunden";
      this.stimmung = new R3.Stimmung();
      this.reg = null; this.monitore = null; this.welleVorher = NaN;      // Regie (nur Panorama)
      this.imAufbau = new Uint8Array(MAX_FISCHE); this.sammel = new Float64Array(3 * MAX_FISCHE); this.punkt = { x: 0, y: 0, z: 0 };
      this.begegnung = new R3.Begegnung(seed);
      this.begEin = { stimmung: "normal", zustand: "erkunden", schlag: false, flucht: false };
      this.ergebnis = { stroemung: 0.2, zusammenziehen: 0, glut: 0.3, zoom: 1, licht: 0.55, takt: 0,
        blasen: new Uint8Array(MAX_FISCHE), grosseBlase: new Uint8Array(MAX_FISCHE),
        umarmen: new Float64Array(MAX_FISCHE), kameraZiel: new Float64Array(3), laicht: 0, gelegt: 0 };
    }

    // Setzt Fische, die noch im Ursprung liegen, auf Startplätze und baut den Bewegungskern neu.
    aufstellen(fische) {
      const n = Math.min(fische.length, MAX_FISCHE);
      this.bewegung = new R3.Bewegung(this.welt);
      for (let i = 0; i < n; i++) {
        const l = fische[i].lage;
        if (l.x === 0 && l.y === 0 && l.z === 0) {
          l.x = i % 2 ? 1.2 - 0.3 * (i >> 1) : -1.3 + 0.3 * (i >> 1);
          l.y = i % 2 ? 0.8 : 1.0;
          l.z = i % 2 ? 0.3 : -0.2;
          l.yaw = i % 2 ? Math.PI : 0;
        }
        const halb = HALB * fische[i].groesse;
        const id = this.bewegung.neuesTier({ x: l.x, y: Math.max(l.y, huegel(l.x, l.z) + halb), z: l.z, maxTempo: 0.5,
          maxKraft: BESCHL, halb, wander: { radius: 0.8, abstand: 1.6, zittern: 3 } });
        for (const name of ["welt", "heim", "wander", "trennung"]) this.bewegung.gewicht(id, name, 1, 0.01);
        this.dreh[i] = 0; this.tempoVorher[i] = 0;
        this.schmiegPhase[i] = 0; this.schmiegt[i] = 0; this.art[i] = KEINER;
        this.daheim[i] = 0; this.heimUhr[i] = this.zufall.zwischen(4, 8); this.heimR[i] = AUSFLUG_R;
        this.ausflugsziel(i, fische[i]); for (let q = 0; q < 3; q++) this.heimC[3 * i + q] = this.heimZ[3 * i + q];
        this.warDraussen[i] = 0; this.folgt[i] = 0; this.folgUhr[i] = this.zufall.zwischen(2, 6);
      }
      const a = fische[0] ? fische[0].lage : { x: 0, y: 1.2, z: 0 };
      this.mitteId = this.bewegung.neuesTier({ x: a.x, y: 1.4, z: a.z, maxTempo: 0.6, maxKraft: 3, halb: 0.35,
        ohneKoerper: true,
        wander: { radius: 1, abstand: 2, zittern: 2 } });
      for (const name of ["welt", "heim", "wander"]) this.bewegung.gewicht(this.mitteId, name, 1, 0.01);
      this.anzahl = fische.length;
      this.v.fill(0);
    }

    // ein (nur Panorama): { regie, monitore } – die Regie (regie.js) führt die Fische durch den Track:
    // im Aufbau sammeln sie sich am Punkt ihres Monitors, bei der Rückkehr des Basses stieben sie davon,
    // eine Welle lässt sie der Reihe nach zucken; kein Kuscheln, Einschmiegen nur in der Stille.
    schritt(dt, k, fische, ein = null) {
      dt = Number.isFinite(dt) ? klemme(dt, 0, 0.1) : 0;
      k = k || {};
      const pano = !!(ein && this.welt.panorama), reg = pano && ein.regie ? ein.regie : null;
      this.reg = reg; this.monitore = pano && ein.monitore ? ein.monitore : null;
      // Fisch-Börse: ein.boerse = { tanz: [0…1, 0…1] (Tanzliebe je Platz), versatz: [Schläge, Schläge] (schwacher Rhythmus) }
      const bo = this.boerse = ein && ein.boerse && ein.boerse.tanz && ein.boerse.versatz ? ein.boerse : null;
      const pegel = klemme(num(k.pegel), 0, 1), bass = klemme(num(k.bass), 0, 1);
      const mitte = klemme(num(k.mitte), 0, 1), hoehe = klemme(num(k.hoehe), 0, 1);
      const schlag = klemme(num(k.schlag), 0, 2), bpm = Math.max(0, num(k.bpm));
      const stille = Math.max(0, num(k.stille));
      // Im Aufbau und kurz nach der Rückkehr ist ein Knall der Drop, kein Schreck: Freude statt Flucht.
      // Beim Laichen lässt sich das Paar vom Knall nicht vertreiben (sonst käme im lauten Zimmer nie ein Gelege).
      const knall = k.knall === true && !(reg && (reg.abschnitt === "aufbau" || reg.rueckkehr || reg.wild > 0.5))
        && this.begegnung.modus !== "laichen";
      const tiefSchlag = klemme(num(k.tiefSchlag), 0, 2);
      if (fische.length !== this.anzahl) this.aufstellen(fische);
      const n = Math.min(fische.length, MAX_FISCHE), bew = this.bewegung;
      this.uhr += dt;
      this.bpm = bpm;
      // Von außen versetzte Fische (Tests, dichte-Wechsel) übernimmt der Bewegungskern.
      for (let i = 0; i < n; i++) {
        const l = fische[i].lage, b = bew.lage(i);
        if (Math.abs(l.x - b.x) + Math.abs(l.y - b.y) + Math.abs(l.z - b.z) > 1e-9) bew.setzeLage(i, l.x, l.y, l.z);
      }

      // --- Zustand ---
      const basisVorher = this.basis;
      if (knall) { this.fluchtRest = FLUCHT_ZEIT; this.versteckRest = this.zufall.zwischen(SCHMIEG_MIN, SCHMIEG_MAX); this.zusammen = 1; }
      else this.zusammen *= Math.exp(-dt / 1.2);
      this.einsatz = schlag > SCHLAG_SCHWELLE && this.schlagVorher <= SCHLAG_SCHWELLE;
      this.schlagVorher = schlag;
      if (this.einsatz) { this.einsaetze[this.einsatzPos] = this.uhr; this.einsatzPos = (this.einsatzPos + 1) & 7; }
      let jung = 0;
      const fenster = bpm > 0 ? klemme(4.2 * 60 / bpm, MUSIK_FENSTER, MUSIK_FENSTER_MAX) : MUSIK_FENSTER;
      for (let i = 0; i < 8; i++) if (this.uhr - this.einsaetze[i] <= fenster) jung++;
      this.musik = jung >= MUSIK_MIN;
      const musik = this.musik;
      this.tanzSeit = musik ? Math.min(this.tanzSeit + dt, 3) : Math.max(0, this.tanzSeit - dt);
      this.versteckt = false;
      if (this.fluchtRest > 0) { this.zustand = "flucht"; this.fluchtRest -= dt; }
      else if (this.versteckRest > 0) { this.zustand = "ruhen"; this.versteckt = true; this.versteckRest -= dt; }
      else if (stille > STILLE_GRENZE) this.zustand = "ruhen";
      else if (this.tanzSeit >= TANZ_ANLAUF || (basisVorher === "tanzen" && this.tanzSeit > 1.5)) this.zustand = "tanzen";
      else this.zustand = "erkunden";
      this.basis = this.zustand;

      // --- Takt ---
      const basis = this.basis;
      const ruhig = basis === "ruhen" || basis === "flucht";
      if (bpm > 0 && musik) {
        const jeS = bpm / 60;
        if (this.einsatz && !this.taktAn) {
          this.taktAn = true; this.takt = 0; this.rasterGeplant = false; this.schlaege = 0;
          this.schlagPlanen(0, n, ruhig);
        } else if (this.taktAn) {
          if (this.einsatz) {
            const fehler = this.takt > 0.5 ? this.takt - 1 : this.takt;
            this.takt -= NACHZIEHEN * fehler;
          }
          this.takt += jeS * dt;
          if (!this.rasterGeplant && this.takt >= 1 - VORLAUF * jeS) {
            this.rasterGeplant = true;
            this.schlagPlanen((1 - this.takt) / jeS, n, ruhig);
          }
          if (this.takt >= 1) { this.takt -= Math.floor(this.takt); this.rasterGeplant = false; }
        }
      } else {
        this.taktAn = false; this.takt = 0;
        if (this.einsatz) this.schlagPlanen(0, n, ruhig);
      }
      for (let i = 0; i < n; i++) {
        this.ausgeloest[i] = 0;
        if (!this.wartet[i]) continue;
        this.warte[i] -= dt;
        if (this.warte[i] <= 0) { this.wartet[i] = 0; this.ausgeloest[i] = 1; }
      }

      // --- Stimmung und Begegnung ---
      this.stimmung.schritt(dt, k, this.einsatz);
      const be = this.begEin, beg = this.begegnung;
      be.stimmung = pano ? "normal" : this.stimmung.wert; be.zustand = basis;
      be.schlag = n > 0 && this.ausgeloest[0] === 1; be.flucht = knall || basis === "flucht";
      // Laichen: die Brut meldet, dass sie bereit ist; es beginnt, wenn beide Fische frei sind
      const brut = ein && ein.brut ? ein.brut : null;
      this.brut = brut;
      be.still = basis === "ruhen" && !this.versteckt;
      be.platz = brut ? brut.platz : null; be.dringend = !!brut && brut.dringend === true;
      be.laichen = !!brut && brut.laichen === true && n >= 2 && this.schmiegPhase[0] === 0 && this.schmiegPhase[1] === 0
        && !this.frontal && this.faechelt === 0 && !(reg && (reg.abschnitt === "aufbau" || reg.wild > 0));
      beg.schritt(dt, be, fische);
      const laichen = beg.modus === "laichen";
      if (laichen) this.zustand = "laichen";
      else if (beg.modus === "kuscheln" && (basis === "erkunden" || basis === "tanzen")) this.zustand = "kuscheln";
      const z = this.zustand, kuscheln = z === "kuscheln" || laichen;
      const paar = beg.aktiv && n >= 2 && (!ruhig || laichen);

      // Pochen
      const tiefEinsatz = tiefSchlag > TIEF_SCHWELLE && this.tiefVorher <= TIEF_SCHWELLE;
      this.tiefVorher = tiefSchlag;
      const abPochen = Math.exp(-dt / TAU_POCHEN), abSeufzer = Math.exp(-dt / TAU_SEUFZER);
      for (let i = 0; i < n; i++) {
        const sw = fische[i].schwimm;
        sw.pochen = z === "flucht" ? 0 : tiefEinsatz ? 1 : num(sw.pochen) * abPochen;
        sw.seufzer = num(sw.seufzer) * abSeufzer;
      }

      // Hi-Hat → Blasen (nur tanzen/erkunden)
      if (this.hoeheMittel < 0) this.hoeheMittel = hoehe;
      const ueber = hoehe - this.hoeheMittel;
      let hat = false;
      if (!this.hatAn && ueber > HAT_SCHWELLE) { hat = true; this.hatAn = true; }
      else if (this.hatAn && ueber < HAT_AUS) this.hatAn = false;
      this.hoeheMittel += (hoehe - this.hoeheMittel) * glaetten(dt, HOEHE_TAU);
      const blasen = this.ergebnis.blasen, gross = this.ergebnis.grosseBlase;
      blasen.fill(0); gross.fill(0);
      for (let i = 0; i < MAX_FISCHE; i++) {
        if (this.blasPause[i] > 0) this.blasPause[i] -= dt;
        if (this.blasVerzug[i] > 0) this.blasVerzug[i] -= dt;
      }
      if (ruhig) this.blasVerzug.fill(0);
      else {
        if (hat) {
          for (let i = 0; i < n; i++) {
            if (this.blasPause[i] > 0 || this.blasVerzug[i] > 0) continue;
            this.blasVerzug[i] = Math.max(1e-6, this.taktZufall.zwischen(0, BLAS_VERZUG));
          }
        }
        for (let i = 0; i < n; i++) {
          if (this.blasVerzug[i] === 0 || this.blasVerzug[i] > 0) continue;
          const r = this.taktZufall();
          this.seufzerZahl[i] = (this.seufzerZahl[i] + 1) % SEUFZER_JEDER;
          blasen[i] = this.seufzerZahl[i] === 0 ? 2 + Math.floor(r * 2) : 1;
          gross[i] = 1;
          fische[i].schwimm.seufzer = 1;
          bew.stoss(i, 0, -SEUFZER_SINKEN, 0);
          this.blasPause[i] = BLAS_PAUSE;
          this.blasVerzug[i] = 0;
        }
      }
      const staerke = kuscheln ? 0 : z === "tanzen" ? SHIMMY_TANZ : z === "erkunden" ? SHIMMY_ERKUNDEN : 0;
      const tauShimmy = ruhig ? TAU_SHIMMY_RUHIG : bpm > 0 ? 0.25 * 60 / bpm : TAU_SHIMMY_OHNE;
      const abShimmy = Math.exp(-dt / tauShimmy), aSchub = glaetten(dt, TAU_SCHUB);
      const bauchZiel = kuscheln ? KUSCHEL_BAUCH : z === "tanzen" ? BAUCH_TANZ : z === "erkunden" ? BAUCH_ERKUNDEN : BAUCH_RUHE;
      const aBauch = glaetten(dt, TAU_BAUCH);

      // --- Regler ---
      const R = this.regler;
      R.ausflug += (klemme(0.15 + 0.6 * mitte + 0.4 * pegel, 0, 1) - R.ausflug) * glaetten(dt, TAU_AUSFLUG);
      R.tanz += ((basis === "tanzen" ? 1 : 0) - R.tanz) * glaetten(dt, TAU_TANZ);
      R.ruhe += ((z === "ruhen" && !this.versteckt ? 1 : 0) - R.ruhe) * glaetten(dt, TAU_RUHE);

      // --- Lenken: Abläufe, Gewichte, Heimzug, Paartanz ---
      let vmax = 0.25 + 1.1 * mitte + 1.5 * schlag;
      if (z === "kuscheln") vmax = beg.phase === "annaehern" ? KUSCHEL_V_NAH : KUSCHEL_V;
      vmax = Math.max(0.25, vmax * (1 - 0.6 * R.ruhe));
      if (reg) {
        vmax *= (reg.schnell ? SCHNELL_FAKTOR : 1) * (1 + WILD_FAKTOR * reg.wild);
        if (reg.abschnitt === "stille") vmax = Math.max(vmax, STILLE_HEIM_V);   // die Welt ist breit: zügig heim
      }
      this.lenke(dt, fische, n, z, paar, vmax, mitte);
      bew.schritt(dt);

      // --- Einschmiegen und Umarmen ---
      const trost = z === "ruhen" && this.versteckt;
      const wiegW = ZWEI_PI * WIEG_HZ, aUmarmen = glaetten(dt, TAU_UMARMEN), umarmen = this.ergebnis.umarmen;
      for (let i = 0; i < MAX_FISCHE; i++) {
        let umZiel = 0;
        if (i < n && i < 2) {
          const liegt = trost || this.schmiegPhase[i] === LIEGEN;
          const war = this.schmiegt[i];
          this.schmiegt[i] = liegt || this.schmiegPhase[i] === AUFSTIEG ? 1 : 0;
          if (war === 1 && this.schmiegt[i] === 0) this.schmiegFrei[i] = this.uhr + SCHMIEG_PAUSE;
          if (liegt) {
            const j = 3 * i, l = bew.lage(i);
            if (Math.hypot(l.x - this.liege[j], l.y - this.liege[j + 1], l.z - this.liege[j + 2]) < SCHMIEG_NAH) umZiel = 1;
          }
        } else this.schmiegt[i] = 0;
        umarmen[i] += (umZiel - umarmen[i]) * aUmarmen;
      }

      // --- Fische: Lage, Richtung, Schwanz ---
      const ruhen = z === "ruhen";
      const rasten = z === "tanzen" && bpm > 0;
      // Gleichtakt: mit Musik schlagen alle Fische auf dem Schlag, im selben Moment (nicht beim Kuscheln, nicht im Ruhen)
      const gleich = this.taktAn && bpm > 0 && !kuscheln && !ruhen;
      if (bpm > 0) { if (bpm <= 90) this.doppelt = true; else if (bpm >= 100) this.doppelt = false; }
      const vielfach = this.doppelt ? 2 : 1;
      const hz = kuscheln ? KUSCHEL_HZ : ruhen ? 0.7 : gleich || rasten ? klemme(vielfach * bpm / 60, 0.6, 3) : bpm > 0 ? klemme(bpm / 60, 0.6, 3) : 0.8 + 2.2 * bass;
      const zug = gleich ? Math.min(1, ZUG_PHASE * dt) : 0;
      const effort = kuscheln ? KUSCHEL_EFFORT : ruhen ? 0.35 : klemme(0.5 + 1.2 * bass + schlag, 0, 2);
      const aYaw = glaetten(dt, TAU_YAW), aPitch = glaetten(dt, TAU_PITCH);
      const aDreh = glaetten(dt, TAU_DREH), aBrems = glaetten(dt, TAU_BREMS), aSchwanz = glaetten(dt, TAU_SCHWANZ);
      const aGlanz = glaetten(dt, 0.15);
      const tanzBlick = R.tanz > 0.5 && n >= 2;

      const welle = reg && !ruhig ? reg.welleX : NaN, welleVor = this.welleVorher;
      this.welleVorher = welle;
      for (let i = 0; i < n; i++) {
        const f = fische[i], l = f.lage, j = 3 * i, sw = f.schwimm;
        let shimmy = num(sw.shimmy) * abShimmy;
        if (this.ausgeloest[i]) {
          const s = this.plan[i] * staerke * (bo && i < 2 ? 0.5 + klemme(num(bo.tanz[i]), 0, 1) : 1);
          if (s > shimmy) shimmy = s;
        }
        // Welle der Regie: wen die Front erreicht, der zuckt wie auf der Eins und hüpft ein Stück
        if (welle === welle && l.x <= welle && (welleVor !== welleVor || l.x > welleVor)) {
          if (shimmy < EINS) shimmy = EINS;
          bew.stoss(i, 0, WELLE_HUPF, 0);
        }
        sw.shimmy = shimmy;
        sw.bauch = klemme(num(sw.bauch) + (bauchZiel - num(sw.bauch)) * aBauch, 0, 1);
        this.schub[i] += (SHIMMY_SCHUB * shimmy - this.schub[i]) * aSchub;
        const schmiegt = this.schmiegt[i] === 1, liegt = schmiegt && (trost || this.schmiegPhase[i] === LIEGEN);
        const sch = this.schub[i] * dt;
        if (sch > 0 && !liegt) bew.schiebe(i, sch * Math.cos(l.yaw), 0, -sch * Math.sin(l.yaw));
        const b = bew.lage(i);
        l.x = b.x; l.y = b.y; l.z = b.z;
        const vx = b.vx, vy = b.vy, vz = b.vz;
        this.v[j] = vx; this.v[j + 1] = vy; this.v[j + 2] = vz;

        const vh = Math.hypot(vx, vz), tempo = Math.hypot(vh, vy);
        let yawZiel = l.yaw;
        if (paar && i < 2 && beg.hatYaw[i]) yawZiel = beg.yaw[i];
        else if (liegt) yawZiel = this.ruheYaw[i] + WIEG_YAW * Math.sin(wiegW * this.uhr + 1.7 * i + 0.8);
        else if (tanzBlick && i < 2 && this.art[i] === KEINER) yawZiel = this.paartanz.yaw[i];
        else if (vh > 0.08) yawZiel = Math.atan2(-vz, vx);
        let schrittYaw = winkelDiff(yawZiel - l.yaw) * aYaw;
        schrittYaw = klemme(schrittYaw, -YAW_MAX * dt, YAW_MAX * dt);
        l.yaw = winkelDiff(l.yaw + schrittYaw);
        const rate = dt > 0 ? schrittYaw / dt : 0;
        this.dreh[i] += (rate - this.dreh[i]) * aDreh;
        const neig = paar && i < 2 ? beg.neig[i] : 0, faechelt = this.faechelt === i + 1 && this.faechelNah;
        const pitchZiel = liegt ? 0 : neig !== 0 ? neig : faechelt ? FAECHEL_NEIG : klemme(Math.atan2(vy, Math.max(vh, 0.3)), -0.35, 0.35);
        l.pitch = klemme(num(l.pitch) + (pitchZiel - num(l.pitch)) * aPitch, -0.35, 0.35);

        const verz = dt > 0 ? Math.max(0, (this.tempoVorher[i] - tempo) / dt) : 0;
        this.tempoVorher[i] = tempo;
        sw.brake = klemme(num(sw.brake) + (klemme(1.6 * verz, 0, 0.7) - num(sw.brake)) * aBrems, 0, 0.7);
        sw.turn = klemme(0.11 * this.dreh[i], -0.2, 0.2);
        const hzL = faechelt ? FAECHEL_HZ : klemme((liegt ? 0.7 : hz) * (gleich ? 1 : this.eigen[i]), 0.6, 3);
        const effortI = faechelt ? FAECHEL_EFFORT : liegt ? 0.35 : effort;
        const hzI = sw.seufzer > SEUFZER_LANGSAM ? SEUFZER_HZ * hzL : hzL;
        sw.hz = num(sw.hz) + (hzI - num(sw.hz)) * aSchwanz;
        sw.effort = klemme(num(sw.effort) + (effortI - num(sw.effort)) * aSchwanz, 0, 2);
        let phase = num(sw.phase) + ZWEI_PI * sw.hz * dt;
        if (zug > 0) phase += winkelDiff(0.5 * Math.PI + ZWEI_PI * vielfach * this.takt - phase) * zug;
        sw.phase = phase % (ZWEI_PI * 1e4);
        f.glanz = klemme(num(f.glanz) + (0.25 + 0.75 * hoehe - num(f.glanz)) * aGlanz, 0, 1);
      }

      // --- Ausgaben für Anemone, Kamera und Licht ---
      const aus = this.ergebnis;
      aus.stroemung = 0.2 + 0.8 * bass + 0.6 * schlag;
      aus.zusammenziehen = this.zusammen;
      aus.glut = 0.3 + 0.7 * pegel;
      aus.zoom = 1 + 0.05 * schlag;
      aus.licht = 0.55 + 0.45 * pegel;
      aus.laicht = laichen ? 1 : 0; aus.gelegt = beg.gelegt;
      aus.takt = this.taktAn && this.schlaege > 0 ? ((this.schlaege - 1) % 4) + 1 : 0;
      // Im Tanz halb Fisch 0, halb Paarmitte. Maß ist das wirksame Tanzgewicht von Fisch 0: im Kuscheln
      // (basis bleibt tanzen) folgt er der Begegnung, die Mitte wandert frei – dann bleibt die Kamera bei ihm.
      const kz = aus.kameraZiel, m = bew.lage(this.mitteId), t = n >= 2 ? 0.5 * klemme(bew.gewichtJetzt(0, "tanz"), 0, 1) : 0;
      if (n > 0) {
        const l0 = fische[0].lage;
        kz[0] = l0.x + (m.x - l0.x) * t; kz[1] = l0.y + (m.y - l0.y) * t; kz[2] = l0.z + (m.z - l0.z) * t;
      }
      return aus;
    }

    // Abläufe wählen, Gewichte, Heimzug, Tempo und Paartanz für den Bewegungskern setzen.
    lenke(dt, fische, n, z, paar, vmax, mitte) {
      const bew = this.bewegung, R = this.regler, beg = this.begegnung;
      const flucht = z === "flucht", trost = z === "ruhen" && this.versteckt, versteck = flucht || trost;
      const reg = this.reg, stilleHeim = !!reg && reg.abschnitt === "stille" && !paar && !versteck;
      // Einschmiegen: im Einzelbild beim Heimkehren im Erkunden, im Panorama nur in der Stille
      const heimFrei = reg ? stilleHeim : z === "erkunden" && !paar;
      const aufbau = !!reg && reg.abschnitt === "aufbau" && !versteck;
      // Paarmitte: wandert im Tanz, sonst zwischen den Fischen
      const mid = this.mitteId;
      if (R.tanz < 0.02 && n >= 2) {
        const a = fische[0].lage, b = fische[1].lage;
        bew.setzeLage(mid, 0.5 * (a.x + b.x), Math.max(1.3, 0.5 * (a.y + b.y)), 0.5 * (a.z + b.z));
      }
      bew.heim(mid, 0, 1.45, 0.4, PAAR_R + PAAR_WEIT * R.ausflug, 0.25);
      bew.tempo(mid, (0.4 + 0.8 * mitte) * (this.reg && this.reg.schnell ? SCHNELL_FAKTOR : 1), 3);
      const te = this.taktEin;
      te.taktAn = this.taktAn; te.takt = this.takt; te.schlaege = this.schlaege - (this.rasterGeplant ? 1 : 0);
      te.bpm = this.taktAn ? this.bpm : 0;
      const flott = !!this.reg && this.reg.schnell;   // schneller Track: weitere Figuren, mehr Kraft
      this.paartanz.schritt(dt, te, bew.lage(mid), (this.stimmung.wert === "hoehepunkt" ? HOCH_WEITE : 1) * (flott ? SCHNELL_FAKTOR : 1)
        * (this.boerse ? 0.7 + 0.3 * (klemme(num(this.boerse.tanz[0]), 0, 1) + klemme(num(this.boerse.tanz[1]), 0, 1)) : 1));
      const pt = this.paartanz;

      // Ausflüge von Fisch 0 zählen (frontal), Heimzyklus je Fisch
      for (let i = 0; i < n; i++) {
        // Die Uhr zählt voll erst, wenn der Fisch angekommen ist (sonst endet Heimkehr oder Ausflug unterwegs);
        // draußen unterwegs läuft sie mit 30 %, damit ein unerreichbares Ziel nicht ewig hält.
        const fl = fische[i].lage, j0 = 3 * i;
        if (this.daheim[i]) { if (Math.hypot(fl.x, fl.z) < 1.4) this.heimUhr[i] -= dt; }
        else this.heimUhr[i] -= Math.hypot(fl.x - this.heimZ[j0], fl.z - this.heimZ[j0 + 2]) < this.heimR[i] + 1 ? dt : 0.3 * dt;
        if (this.heimUhr[i] <= 0 && this.schmiegPhase[i] === 0) {
          this.daheim[i] = this.daheim[i] ? 0 : 1;
          const klein = i % 2 === 1;
          this.heimUhr[i] = this.daheim[i] ? (klein ? this.zufall.zwischen(5, 9) : this.zufall.zwischen(3, 5))
            : (klein ? this.zufall.zwischen(6, 10) : this.zufall.zwischen(7, 10));
          if (this.daheim[i]) this.heimPlatz(i);
          else this.ausflugsziel(i, fische[i]);
          if (i === 0 && !this.daheim[0]) this.ausflugZahl++;
        }
        if (i === 0) {
          // Frontal: alle 20…35 s Erkunden, wenn Fisch 0 draußen ist (nicht daheim, schmiegt nicht)
          if (z === "erkunden" && !this.frontal) this.frontalUhr -= dt;
          if (z === "erkunden" && this.frontalUhr <= 0 && !this.daheim[0] && this.schmiegPhase[0] === 0) {
            this.frontalUhr = this.zufall.zwischen(FRONTAL_MIN, FRONTAL_MAX_S);
            const r = this.zufall, l = fische[0].lage, seite = r() < 0.5 ? -1 : 1;
            this.ziel[0] = klemme(l.x + seite * r.zwischen(FRONTAL_X_MIN, FRONTAL_X_MAX), -this.xWeit, this.xWeit);
            this.ziel[1] = r.zwischen(FRONTAL_Y_MIN, FRONTAL_Y_MAX);
            this.ziel[2] = r.zwischen(FRONTAL_Z_MIN, FRONTAL_Z_MAX);
            this.frontal = true; this.frontalRest = FRONTAL_MAX;
          }
        }
        if (R.ruhe > 0.5) this.heimPlatz(i);
        const rZiel = R.ruhe > 0.5 ? RUHE_R : this.daheim[i] ? HEIM_R : AUSFLUG_R + AUSFLUG_R_WEIT * R.ausflug;
        const aR = glaetten(dt, TAU_RADIUS), j3 = 3 * i;
        this.heimR[i] += (rZiel - this.heimR[i]) * aR;
        for (let q = 0; q < 3; q++) this.heimC[j3 + q] += (this.heimZ[j3 + q] - this.heimC[j3 + q]) * aR;
        bew.heim(i, this.heimC[j3], this.heimC[j3 + 1], this.heimC[j3 + 2], this.heimR[i],
          (0.15 + 0.35 * R.ausflug) * (1 - 0.7 * R.ruhe));
        // Folgen (Fisch 1…): zeitweise hinter dem großen her
        if (i > 0) {
          this.folgUhr[i] -= dt;
          if (this.folgUhr[i] <= 0) { this.folgt[i] = this.zufall() < FOLGE_P ? 1 : 0; this.folgUhr[i] = this.zufall.zwischen(6, 12); }
        }
      }
      if (this.frontal) {
        const l = fische[0].lage;
        this.frontalRest -= dt;
        if (z !== "erkunden" || this.frontalRest <= 0 || Math.hypot(this.ziel[0] - l.x, this.ziel[1] - l.y, this.ziel[2] - l.z) < FRONTAL_NAH) this.frontal = false;
      }

      // Heimkehr-Einschmiegen (Fisch 0 und 1)
      for (let i = 0; i < n && i < 2; i++) {
        if (!heimFrei) { this.schmiegPhase[i] = 0; continue; }
        const l = fische[i].lage, rxz = Math.hypot(l.x, l.z), j = 3 * i, p = this.schmiegPhase[i];
        if (rxz > DRAUSSEN_R) this.warDraussen[i] = 1;
        if (p === 0 && reg) {
          // Stille im Panorama: wer bei der Anemone ankommt, legt sich hinein
          if (rxz < DAHEIM_R + 0.3 && this.uhr >= this.schmiegFrei[i]) {
            this.liegeplatz(i, fische[i]);
            this.schmiegPhase[i] = ANFLUG; this.halt[i] = this.zufall.zwischen(SCHMIEG_MIN, SCHMIEG_MAX);
          }
        } else if (p === 0) {
          if (this.daheim[i] && this.warDraussen[i] && rxz < DAHEIM_R && !(i === 0 && this.frontal)) {
            this.warDraussen[i] = 0;
            const frei = this.uhr >= this.schmiegFrei[i];
            if (frei) this.heimkehren[i]++;
            if (frei && (this.zufall() < SCHMIEG_P || this.heimkehren[i] >= SCHMIEG_SPAETESTENS)) {
              this.heimkehren[i] = 0;
              this.liegeplatz(i, fische[i]);
              this.schmiegPhase[i] = ANFLUG; this.halt[i] = this.zufall.zwischen(SCHMIEG_MIN, SCHMIEG_MAX);
            }
          }
        } else if (p === ANFLUG) {
          const ueber = SPITZE_Y + HALB * fische[i].groesse + 0.15;
          if (Math.hypot(this.liege[j] - l.x, ueber - l.y, this.liege[j + 2] - l.z) < 0.4) this.schmiegPhase[i] = LIEGEN;
        } else if (p === LIEGEN) {
          if (Math.hypot(this.liege[j] - l.x, this.liege[j + 1] - l.y, this.liege[j + 2] - l.z) < SCHMIEG_NAH) this.halt[i] -= dt;
          if (this.halt[i] <= 0) this.schmiegPhase[i] = AUFSTIEG;
        } else if (l.y - HALB * fische[i].groesse > SPITZE_Y) {
          this.schmiegPhase[i] = 0; this.halt[i] = 0;
          this.daheim[i] = 0; this.heimUhr[i] = this.zufall.zwischen(7, 10);   // danach hinaus
          this.ausflugsziel(i, fische[i]);
        }
      }

      // Fächeln: solange ein Gelege liegt, schwimmt alle 12…20 s abwechselnd ein Elternfisch hin
      const brut = this.brut, pflege = !!brut && brut.pflege === true && !!brut.platz && n >= 2;
      const faechelFrei = (z === "erkunden" || (z === "ruhen" && !this.versteckt)) && !paar && !aufbau;
      if (!pflege) { this.faechelt = 0; this.faechelUhr = -1; this.faechelNah = false; }
      else if (this.faechelt === 0) {
        if (this.faechelUhr < 0) this.faechelUhr = this.brutZufall.zwischen(FAECHEL_MIN, FAECHEL_MAX);
        this.faechelUhr = Math.max(0, this.faechelUhr - dt);
        const w = this.faechelWer;
        if (this.faechelUhr <= 0 && faechelFrei && (this.art[w] === KEINER || this.art[w] === FOLGT)) {
          this.faechelt = w + 1; this.faechelWer = 1 - w; this.faechelNah = false;
          this.faechelRest = this.brutZufall.zwischen(FAECHEL_S_MIN, FAECHEL_S_MAX); this.faechelLang = FAECHEL_LAENGSTENS;
        }
      } else {
        const w = this.faechelt - 1, l = fische[w].lage, P = brut.platz;
        this.faechelNah = Math.hypot(P.x + (w ? FAECHEL_X : -FAECHEL_X) - l.x, P.y + HALB * fische[w].groesse + FAECHEL_UEBER - l.y, P.z - l.z) < FAECHEL_NAH;
        this.faechelLang -= dt;
        if (this.faechelNah) this.faechelRest -= dt;
        if (!faechelFrei || this.faechelRest <= 0 || this.faechelLang <= 0) {
          this.faechelt = 0; this.faechelNah = false; this.faechelUhr = this.brutZufall.zwischen(FAECHEL_MIN, FAECHEL_MAX);
        }
      }

      // Je Fisch: Ablauf, Gewichte, Tempo
      const wiegW = ZWEI_PI * WIEG_HZ;
      for (let i = 0; i < n; i++) {
        const j = 3 * i, g = fische[i].groesse, tanzt = i < 2 && n >= 2 ? 1 : 0, p = i < 2 ? this.schmiegPhase[i] : 0;
        let art = KEINER, gew = 0, tau = 0.8, kuppelAn = true, vm = vmax, kraft = BESCHL;
        let sx = 0, sy = 0, sz = 0, svx = 0, svy = 0, svz = 0;
        if (versteck) {
          const rechts = i % 2 === 1, extra = 0.25 * (i >> 1);
          art = FLIEHT; kuppelAn = false;
          if (trost && i < 2) {
            this.liegeplatz(i, fische[i]);
            const w = wiegW * this.uhr + 1.7 * i;
            sx = this.liege[j] + WIEG_X * Math.sin(w); sy = this.liege[j + 1]; sz = this.liege[j + 2];
            svx = WIEG_X * wiegW * Math.cos(w);
            gew = 2; tau = 0.6; vm = Math.min(vm, SCHMIEG_V);
          } else {
            sx = rechts ? 0.3 - extra : -0.25 + extra; sy = HUEGEL_Y + HALB * g + 0.1; sz = rechts ? 0.15 : -0.1;
            gew = 3; tau = 0.05;
            if (flucht) { vm = Math.max(2.5 * vmax, 2.5); kraft = BESCHL_FLUCHT; }
          }
        } else if (paar && i < 2) {
          art = KUSCHELT; gew = 2; tau = 0.8;
          sx = beg.ziel[j]; sy = beg.ziel[j + 1]; sz = beg.ziel[j + 2];
          svx = beg.zielV[j]; svy = beg.zielV[j + 1]; svz = beg.zielV[j + 2];
          if (beg.modus === "laichen") { kuppelAn = false; vm = beg.phase === "anflug" ? LAICH_V_AN : LAICH_V; }
        } else if (i < 2 && this.faechelt === i + 1) {
          const P = brut.platz;
          art = FAECHELT; gew = 2; tau = 0.8; kuppelAn = false;
          sx = P.x + (i ? FAECHEL_X : -FAECHEL_X); sy = P.y + HALB * g + FAECHEL_UEBER; sz = P.z;
          vm = klemme(vm, FAECHEL_V_MIN, FAECHEL_V_MAX);
        } else if (p !== 0) {
          art = SCHMIEGT; gew = 2; tau = 0.6;
          if (p === ANFLUG) {
            sx = this.liege[j]; sy = SPITZE_Y + HALB * g + 0.15; sz = this.liege[j + 2];
          } else if (p === LIEGEN) {
            const w = wiegW * this.uhr + 1.7 * i;
            sx = this.liege[j] + WIEG_X * Math.sin(w); sy = this.liege[j + 1]; sz = this.liege[j + 2];
            svx = WIEG_X * wiegW * Math.cos(w);
            kuppelAn = false; vm = Math.min(vm, SCHMIEG_V);
          } else {
            sx = this.liege[j]; sy = SPITZE_Y + HALB * g + 0.3; sz = this.liege[j + 2];
            kuppelAn = false; vm = Math.min(vm, SCHMIEG_V);
          }
        } else if (i === 0 && this.frontal) {
          art = FRONTAL; gew = 1.5; tau = 0.8;
          sx = this.ziel[0]; sy = this.ziel[1]; sz = this.ziel[2];
        } else if (i > 0 && this.folgt[i] && z === "erkunden") {
          const l0 = fische[0].lage, vx = this.v[0], vz = this.v[2], vh = Math.hypot(vx, vz);
          const ux = vh > 0.1 ? vx / vh : Math.cos(l0.yaw), uz = vh > 0.1 ? vz / vh : -Math.sin(l0.yaw);
          art = FOLGT; gew = 0.6; tau = 1;
          sx = klemme(l0.x - FOLGE_ABSTAND * ux, -this.xWeit, this.xWeit); sy = klemme(l0.y - 0.15, 0.9, 2.2);
          sz = klemme(l0.z - FOLGE_ABSTAND * uz + 0.4, -1.2, 2.2);
          vm *= 1.15;
        }
        // Im Aufbau gehört der Ablauf der Regie (siehe unten); nach der Rückkehr schwimmt jeder für sich,
        // statt dem großen Fisch zu folgen oder nach vorn zu kommen.
        if (aufbau || (reg && reg.wild > 0 && (art === FOLGT || art === FRONTAL))) { art = KEINER; gew = 0; }
        this.art[i] = art;
        if (art !== KEINER) { this.ziel[j] = sx; this.ziel[j + 1] = sy; this.ziel[j + 2] = sz; }
        const anteil = art === KEINER ? 0 : art === FOLGT ? 0.5 : 1;
        const tz = R.tanz * tanzt;
        // Ohne Ablauf bleibt das letzte Ziel stehen, bis das Gewicht ausgeklungen ist (sonst zöge es zum Ursprung).
        bew.folge(i, "ablauf", this.ziel[j], this.ziel[j + 1], this.ziel[j + 2], svx, svy, svz);
        bew.gewicht(i, "ablauf", gew, tau);
        bew.gewicht(i, "wander", (1 - tz) * (0.4 + 0.6 * R.ausflug) * (1 - 0.6 * R.ruhe) * (1 - anteil), art === FLIEHT ? 0.1 : 0.8);
        bew.gewicht(i, "heim", (1 - tz) * (1 - anteil) * (art === FOLGT ? 0.6 : 1), art === FLIEHT ? 0.1 : 0.8);
        bew.gewicht(i, "tanz", tz * (1 - anteil), art === FLIEHT ? 0.1 : 0.3);
        const frei = art === SCHMIEGT || art === FLIEHT || art === FAECHELT || (art === KUSCHELT && beg.ausweichenAus);
        bew.gewicht(i, "trennung", frei ? 0 : tz > 0.5 ? 0.3 : 1, 0.3);
        if (tanzt) {
          const k3 = 3 * i;
          bew.folge(i, "tanz", pt.soll[k3], pt.soll[k3 + 1], pt.soll[k3 + 2], pt.sollV[k3], pt.sollV[k3 + 1], pt.sollV[k3 + 2]);
          if (art === KEINER) vm = Math.max(vm, TANZ_TEMPO * R.tanz * (flott ? SCHNELL_FAKTOR : 1));
        }
        if (reg && !versteck) {
          // Aufbau: zum Sammelpunkt des Monitors, in dem der Fisch beim Beginn war; Rückkehr: Stoß davon weg
          if (aufbau && !this.imAufbau[i]) {
            this.imAufbau[i] = 1;
            const sp = R3.sammelpunkt(fische[i].lage.x, this.monitore || OHNE_MONITORE, this.punkt);
            this.sammel[j] = sp.x; this.sammel[j + 1] = sp.y; this.sammel[j + 2] = sp.z;
          }
          if (this.imAufbau[i] && (aufbau || reg.rueckkehr)) {
            const sp = this.punkt;
            sp.x = this.sammel[j]; sp.y = this.sammel[j + 1]; sp.z = this.sammel[j + 2];
            R3.lenke(bew, i, reg, sp, LENK_FISCH);
          }
          if (aufbau) {
            bew.gewicht(i, "wander", 0.15, 0.5); bew.gewicht(i, "heim", 0, 0.5); bew.gewicht(i, "tanz", 0, 0.3);
            vm = Math.max(vm, SAMMEL_V);
          } else this.imAufbau[i] = 0;
          if (reg.wild > 0 && !aufbau) {
            // nach der Rückkehr des Basses: frei und schnell durchs Riff, Heimzug und Tanz kommen erst mit der Zeit wieder
            const frei = 1 - reg.wild;
            bew.gewicht(i, "heim", frei * (1 - tz) * (1 - anteil), 0.3); bew.gewicht(i, "tanz", frei * tz * (1 - anteil), 0.3);
            bew.gewicht(i, "wander", (1 - anteil) * (0.4 + 0.6 * reg.wild), 0.3);
            vm = Math.max(vm, WILD_V * reg.wild);
            if (art === KEINER) {
              // das alte Ziel am Sammelpunkt zöge den Fisch zurück, solange sein Gewicht ausklingt: Ziel = wo er ist
              const b = bew.lage(i);
              this.ziel[j] = b.x; this.ziel[j + 1] = b.y; this.ziel[j + 2] = b.z;
              bew.folge(i, "ablauf", b.x, b.y, b.z, b.vx, b.vy, b.vz);
            }
          }
          if (flott) kraft *= SCHNELL_KRAFT;
        } else this.imAufbau[i] = 0;
        bew.welt(i, kuppelAn);
        bew.tempo(i, vm, kraft);
      }
    }

    // Mitte der Heimkugel über der Anemone (Fisch 1 etwas rechts und weiter hinten).
    heimPlatz(i) {
      const j = 3 * i, rechts = i % 2 === 1;
      this.heimZ[j] = rechts ? 0.35 : 0; this.heimZ[j + 1] = SPITZE_Y + (rechts ? 0.35 : 0.45); this.heimZ[j + 2] = rechts ? 0.4 : 0.2;
    }

    // Ausflugsziel: auf der anderen Seite als jetzt, |x| = 1.5 + 3.5·ausflug (Fisch 1 × 0.7), z −1…2, y 1.1…1.9.
    ausflugsziel(i, fisch) {
      const j = 3 * i, r = this.zufall, l = fisch.lage, klein = i % 2 === 1 ? KLEIN_R : 1;
      const seite = l.x > 0.3 ? -1 : l.x < -0.3 ? 1 : r() < 0.5 ? -1 : 1;
      const weit = (AUSFLUG_X + AUSFLUG_X_WEIT * this.regler.ausflug) * klein * r.zwischen(0.8, 1.15);
      this.heimZ[j] = klemme(seite * weit, -this.xWeit, this.xWeit); this.heimZ[j + 1] = r.zwischen(1.1, 1.9); this.heimZ[j + 2] = r.zwischen(-1, 2);
    }

    // Schlag für alle Fische planen; vorlauf = s bis zum eigentlichen Schlag. In ruhen/flucht nur zählen.
    schlagPlanen(vorlauf, n, ruhig) {
      const eins = this.schlaege % 4 === 0;
      this.schlaege++;
      if (ruhig) return;
      const r = this.taktZufall;
      for (let i = 0; i < n; i++) {
        if (this.wartet[i]) continue;
        if (!eins && r() < this.temperament[i]) continue;
        this.wartet[i] = 1;
        const spaet = this.boerse && i < 2 && this.bpm > 0 ? klemme(num(this.boerse.versatz[i]), 0, 0.25) * 60 / this.bpm : 0;
        this.warte[i] = Math.max(0, vorlauf + this.versatz[i] + spaet + r.zwischen(-ZITTERN, ZITTERN));
        this.plan[i] = eins ? EINS : 1;
      }
    }

    // Liegeplatz zwischen den Armen knapp über dem Hügel: Fisch 0 links, Fisch 1 rechts, nebeneinander.
    liegeplatz(i, fisch) {
      const j = 3 * i, rechts = i % 2 === 1;
      this.liege[j] = rechts ? LIEGE_X : -LIEGE_X;
      this.liege[j + 1] = HUEGEL_Y + HALB * fisch.groesse + LIEGE_UEBER;
      this.liege[j + 2] = rechts ? LIEGE_Z1 : 0;
      this.ruheYaw[i] = rechts ? Math.PI - 0.25 : 0.25;
    }
  }

  const API = { ZUSTAENDE, Verhalten };
  if (typeof module !== "undefined" && module.exports) module.exports = API;
  else wurzel.Riff3D = Object.assign(wurzel.Riff3D || {}, API);
})(typeof window !== "undefined" ? window : this);
