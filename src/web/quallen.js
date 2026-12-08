// quallen.js – Neon-Quallen: Schwarm mit Puls zum Bass (Taktraster), Formationen und wandernder Farbe.
// Reine Bewegungslogik ohne Zeichnen. Läuft im Browser (window.Riff3D) und unter Node (require).
// Im Bildablauf (schritt) werden keine Objekte angelegt.
(function (wurzel) {
  "use strict";

  const { zufallsquelle } = typeof module !== "undefined" && module.exports ? require("./riff.js") : wurzel.Riff;

  const GRUNDTOENE = [300, 185, 95, 270, 28, 330];   // Magenta, Cyan, Giftgrün, Violett, Orange, Pink

  const DT_MAX = 0.1;
  const SCHLAG_SCHWELLE = 0.99;
  const PULS_ABSTAND = 0.25;       // s, mindestens zwischen zwei Pulsen einer Qualle
  const ZIEHEN = 0.08;             // s bis zur vollen Kontraktion
  const ERHOLUNG = 0.22;           // τ der Erholung (· Charakter 0.85 … 1.2): öffnet sich zwischen zwei Schlägen wieder
  const SCHUB = 0.56;
  const EINS = 1.4;                // Takt-Eins: jeder 4. Schlag stärker
  const SPONTAN_SCHUB = 0.3;
  const STOSS_TAU = 0.15;          // Lichtstoß je Puls
  const SCHMALER = 0.2;            // Glocke bei voller Kontraktion ×(1 − 0.2) so breit (auch die Tentakelwurzeln)
  const SINKEN = 0.03, DAEMPFUNG = 0.35;
  const FEDER = 6;                 // 1/s², zieht y zur Formation zurück: der Puls hebt, danach sinkt die Qualle
  const HUB_TAU = 3;               // gleitendes Mittel des Hubs über der Formation (gleicht den Dauerauftrieb aus)
  const OBEN = 1.15, UNTEN = -0.15;
  const FOLGEN = 1.5;              // τ, mit der x der Formation folgt
  const BLITZ_TAU = 0.25;
  // Taktraster (nur mit erkannter BPM): Erkennung zieht die Phase sanft nach
  const NACHZIEHEN = 0.3;
  const VORLAUF = 0.045;           // s, so früh plant das Raster (größter Vorlauf einer Qualle 0.03 + Zittern 0.015)
  const ZITTERN = 0.015;           // s, je Schlag und Qualle
  // Formationen
  const FORMATIONEN = ["Kreis", "Welle", "Spirale"];
  const FORMATION_SCHLAEGE = 16, FORMATION_SEKUNDEN = 12, UEBERGANG = 2;
  const GOLDEN = Math.PI * (3 - Math.sqrt(5));      // Goldener Winkel ≈ 137.5°
  const PHI_KEHR = (Math.sqrt(5) - 1) / 2;
  const Y_MITTE = 0.45;
  // Abstoßung: weich, wenn zwei Quallen näher als 0.6·(g1 + g2) kommen; bei |Δz| ≥ 0.3 schwächer
  const ABSTAND = 0.6, ABSTOSS = 4, AUSWEICHEN_TAU = 2.5, TIEFE_NAH = 0.3, TIEFE_FERN = 0.6;
  // Hi-Hat: die hintersten zwei zucken klein, auf den Bass reagieren sie halb
  const HINTEN = 2, HOEHE_TAU = 0.5, HAT_SCHWELLE = 0.15, HAT_AUS = 0.05;
  const HAT_SCHUB = 0.25, HAT_KONTRAKTION = 0.4, HAT_STOSS = 0.4, HINTEN_BASS = 0.5;

  const TENTAKEL = 8, GLIEDER = 14, PUNKTE = TENTAKEL * (GLIEDER + 1);
  const GLIED_LAENGE = 0.045;      // · groesse
  const SCHWERE = 1.2;             // Bildhöhen/s², zieht nach unten
  const TENTAKEL_DAEMPFUNG = 2.5;  // 1/s, Geschwindigkeitsverlust der Federkette
  const WELLE = 0.004;             // Seitenwelle: Auslenkung der Ruhelage
  const STEIFE = 6;                // 1/s, Feder zur Ruhelage (Wurzel + Welle), verhindert Umknicken
  const RUHE_LAENGE = 0.97;        // Ruhelage hängt nicht ganz gestreckt, so dehnt der Puls sie sichtbar
  const TENTAKEL_SCHRITT = 1 / 60; // größter Unterschritt
  // Schwimmer („Spermien“): glatter, leicht ovaler Leuchtkopf und eine lange, dünne Geißel (6 Kopflängen),
  // über die eine ruhige Sinuswelle läuft (≈ 1.2 Wellenlängen, Amplitude wächst weich zur Spitze).
  // Der Kurs ist tiefpassgefiltert: keine Rucke, kein Zittern. Sie suchen sich eine Qualle aus;
  // wer eine befruchtungsbereite Glocke berührt, wird aufgenommen und die Qualle teilt sich.
  const SCHWIMMER = 20, SCHWANZ_PUNKTE = 24, SCHWANZ_LAENGE = 0.18, SCHWANZ_GLIED = SCHWANZ_LAENGE / (SCHWANZ_PUNKTE - 1);
  const KOPF_LAENGE = 0.03, KOPF_BREITE = 0.019;    // Bildhöhen, Gesamtmaße des Ovals
  const GRUPPE_MIN = 8, GRUPPE_MAX = 20;
  const LENKEN = 1.1;               // rad/s, größte gewünschte Drehrate zur Qualle
  const LENK_GEWINN = 1.6;          // gewünschte Drehrate je rad Kursfehler
  const DREH_TAU = 0.45;            // s, Tiefpass der Drehrate: Kurven setzen weich ein
  const PENDELN = 0.35, PENDEL_HZ = 0.13;   // rad/s, langsames Schlängeln der Bahn
  const ZIEL_WANDERN = 0.2;         // rad/s, der Andockpunkt wandert langsam über die Kuppel (Kreisen)
  const KOPF_WACKELN = 0.07;        // rad, der Kopf giert sanft mit dem Geißelschlag
  const SCHWIMMER_PAUSE_MIN = 20, SCHWIMMER_PAUSE_MAX = 40;   // s Pause zwischen zwei Gruppen
  const SCHWIMMER_TEMPO_MIN = 0.06, SCHWIMMER_TEMPO_MAX = 0.11;   // Bildhöhen/s
  const SCHWIMMER_LEBEN_MIN = 20, SCHWIMMER_LEBEN_MAX = 35;   // s im Bild, danach schwimmen sie in weitem Bogen hinaus
  const SCHWIMMER_AUS = 0.1;        // so weit außerhalb des Bildes wird ein Schwimmer inaktiv
  const SCHWANZ_AMPLITUDE = 0.022, SCHWANZ_WELLEN = 1.2;
  const SCHWANZ_WELLENZAHL = 2 * Math.PI * SCHWANZ_WELLEN / (SCHWANZ_PUNKTE - 1);   // rad je Glied
  const SCHLAG_HZ = 1.8, SCHLAG_HZ_HOEHE = 1.2, STILLE_HZ = 1;   // Geißelschlag 1.8 … 3 Hz, Stille 1 Hz
  const STILLE_TEMPO = 0.3, STILLE_TAU = 0.5, SCHWANZ_FREQ_TAU = 1;
  const EINBLENDEN = 0.6;           // s, Schwimmer leuchten weich auf
  const GLOCKE_HOEHE_BAHN = 0.36;   // Glockenhöhe · groesse (wie quallen-netz.js), für das Abprallen
  // Befruchtung und Teilung
  const MAX_QUALLEN = 9;            // so viele Quallen bleiben dauerhaft; bei einer Teilung darüber verblasst die älteste
  const VERBLASS_DAUER = 3;         // s, die älteste Qualle verblasst (smootherstep), schrumpft leicht und wird dann entfernt
  const VERBLASS_SCHRUMPF = 0.12;   // so viel ihrer Größe verliert sie dabei
  const AUFNAHME = 0.3;             // s, der Schwimmer verblasst in der Glocke, danach beginnt die Teilung
  const TEIL_DAUER = 2.6;           // s: strecken, Furche, auseinander (smootherstep)
  const TEIL_ABSTAND = 0.85;        // Mittenabstand der Töchter am Ende · Größe der Mutter
  const TOCHTER = 0.7;              // Töchter beginnen mit 70 % der Größe …
  const WACHSEN_TAU = 6.5;          // … und wachsen mit τ 6.5 s zurück (≈ 95 % nach 20 s)
  const TEIL_SPERRE = 15;           // s, so lange teilt sich eine frisch geteilte Qualle nicht wieder
  const TEIL_PAUSE = 6;             // s, mindestens zwischen zwei Teilungen im ganzen Schwarm
  const VERSATZ_TAU = 2.5;          // s, Formationsversatz nach einer Teilung klingt weich ab
  const FARB_SCHUB = 14, FARB_TAU = 1.5;   // Grad, Töchter driften weich auseinander im Farbton
  const FUNKEL_TAKT = 1 / 8, FUNKEL_TAU = 0.15, FUNKEL_ANTEIL = 0.25;

  // HSV (Sättigung standardmäßig 1, hell = V); hue in Grad. Schreibt nach aus und gibt aus zurück.
  function neonFarbe(hue, hell, aus, saettigung = 1) {
    const h = ((hue % 360) + 360) % 360 / 60;
    const i = Math.floor(h), f = h - i;
    const v = hell, p = v * (1 - saettigung), fallend = v * (1 - saettigung * f), steigend = v * (1 - saettigung * (1 - f));
    let r, g, b;
    switch (i) {
      case 0: r = v; g = steigend; b = p; break;
      case 1: r = fallend; g = v; b = p; break;
      case 2: r = p; g = v; b = steigend; break;
      case 3: r = p; g = fallend; b = v; break;
      case 4: r = steigend; g = p; b = v; break;
      default: r = v; g = p; b = fallend;
    }
    aus[0] = r; aus[1] = g; aus[2] = b;
    return aus;
  }

  class Schwarm {
    constructor(seed = 11, anzahl = 6, seitenverhaeltnis = 1.43) {
      this.zufall = zufallsquelle(seed);
      const r = this.zufall;
      this.seitenverhaeltnis = seitenverhaeltnis;
      this.anzahl = anzahl;
      this.phase = 0;              // Farbwanderung in Runden
      this.schlagVorher = 0;
      this.pulse = 0;              // Bass- und Spontanpulse aller Quallen
      this.zucker = 0;             // Hi-Hat-Zucken der hinteren Quallen
      this.zeit = 0;
      this.funkelUhr = 0;
      this.funkelZufall = zufallsquelle(seed + 7919);
      this.wurzelAlt = new Float64Array(TENTAKEL * 2);
      this.ziel = new Float64Array(2);   // Zwischenspeicher für Formationsziele
      // Platzwahl beim Formationswechsel (einmal angelegt)
      this.maxQuallen = Math.max(MAX_QUALLEN + 1, anzahl);   // +1: für kurze Zeit 10, solange die älteste verblasst
      this.verblassend = 0;                                 // Anzahl der gerade verblassenden Quallen
      const plaetze = this.maxQuallen;
      this.platzX = new Float64Array(plaetze); this.platzY = new Float64Array(plaetze);
      this.perm = new Int8Array(plaetze); this.bestePerm = new Int8Array(plaetze); this.heap = new Int8Array(plaetze);
      this.mischung = 1;
      this.teilenErlaubt = true;   // Befruchtung lässt Quallen sich teilen
      this.teilungen = 0;
      this.teilPause = 0;
      this.teilZufall = zufallsquelle(seed + 15485863);
      // Taktraster
      this.schlaege = 0;           // gezählte Schläge (Raster mit BPM, sonst Erkennung); Takt-Eins bei 0, 4, 8, …
      this.takt = 0;               // Phase im Schlag, 0 = Schlag
      this.taktAn = false;
      this.rasterGeplant = false;
      // Formation
      this.formAlt = 0; this.formNeu = 0; this.uebergang = 1;
      this.formation = FORMATIONEN[0];
      this.formationUhr = 0;
      this.drehung = 0;
      this.mitte = 0;
      // Hi-Hat
      this.hoeheMittel = -1;
      this.hatAn = false;
      this.quallen = [];
      // Schwimmer: eigene Zufallsquelle, damit die Quallen unverändert ablaufen
      this.schwimmerZufall = zufallsquelle(seed + 104729);
      this.schwimmerUhr = this.schwimmerZufall.zwischen(SCHWIMMER_PAUSE_MIN, SCHWIMMER_PAUSE_MAX);
      this.schwanzFrequenz = SCHLAG_HZ + SCHLAG_HZ_HOEHE * 0.3;   // Hz, folgt 1.8 + 1.2·hoehe (Stille: 1)
      this.ruheFaktor = 1;                     // Tempofaktor der Schwimmer (Stille: 0.3)
      this.schwimmer = [];
      for (let i = 0; i < SCHWIMMER; i++) {
        this.schwimmer.push({
          aktiv: false, x: 0, y: 0, winkel: 0, kopfWinkel: 0, tempo: 0, schwanz: new Float32Array(SCHWANZ_PUNKTE * 2), phase: 0, hue: 0,
          hell: 0,                                  // 0 … 1: Einblenden und Verblassen bei der Aufnahme
          ziel: -1, zielWinkel: 0, zielDrift: 0,   // Qualle (Index, −1 keine) und Andockpunkt auf ihrer Kuppel
          // intern
          grund: 0, kette: new Float64Array(SCHWANZ_PUNKTE * 2),
          leben: 0, dreh: 0, pendel: 0, pendelTempo: 1, alter: 0, aufnahme: 0,
        });
      }
      // Goldene Rangfolge: Platz in Kreis und Welle, so liegen Quallen ähnlicher Tiefe nicht nebeneinander
      const bruch = [];
      for (let i = 0; i < anzahl; i++) bruch.push((i * PHI_KEHR) % 1);
      const sortiert = bruch.slice().sort((a, b) => a - b);
      const start = Math.floor(r() * GRUNDTOENE.length);
      for (let i = 0; i < anzahl; i++) {
        const z = 1 - (i + 0.5) / anzahl;           // absteigend: hintere zuerst gezeichnet
        const grundton = GRUNDTOENE[(start + i) % GRUNDTOENE.length];
        const q = {
          x: 0, y: 0, z, groesse: (0.26 - 0.15 * z) * r.zwischen(0.85, 1.15),
          kontraktion: 0, hue: grundton, hell: 0, blitz: 0, stoss: 0, vx: 0, vy: 0,
          // intern
          grundton, farbversatz: 0, nr: i,
          platz: sortiert.indexOf(bruch[i]), platzAlt: 0,   // Platz in der Formation; zu Beginn goldene Rangfolge
          // Charakter: beim Anlegen gewürfelt, bleibt
          versatz: r.zwischen(-0.03, 0.07),      // s, eigener Vorlauf (−) oder eigene Verspätung (+) zum Raster
          kraft: r.zwischen(0.8, 1.25),          // eigene Pulsstärke
          temperament: r.zwischen(0, 0.2),       // Wahrscheinlichkeit, einen Schlag auszulassen (nie die Eins)
          erholung: r.zwischen(0.85, 1.2),       // · ERHOLUNG
          taumelPhase: r.zwischen(0, 2 * Math.PI), taumelStaerke: r.zwischen(0.008, 0.03), taumelTempo: r.zwischen(0.35, 0.8),
          ausX: 0, ausY: 0, hubMittel: 0,
          wartet: false, warte: 0, plan: 1, planZiel: 1, zieht: false, kontraktionZiel: 1,
          pulse: 0, pulsStaerke: 0,
          seitPuls: r.zwischen(0, 1),           // gestaffelt, damit Spontanpulse nicht gleichzeitig kommen
          spontanNach: r.zwischen(2.5, 4),
        };
        Object.assign(q, Schwarm.teilFelder());
        q.grundGroesse = q.groesse;
        q.platzAlt = q.platz;
        this.formationZiel(0, 0, q.platz);
        q.x = this.imBild(q, this.ziel[0]); q.y = this.ziel[1];
        Schwarm.tentakelSpeicher(q);
        q.yVorher = q.y;
        for (let p = 0; p < PUNKTE; p++) q.tZufall[p] = this.funkelZufall();
        this.tentakelAufhaengen(q);
        this.quallen.push(q);
      }
      // Vorrat für Töchter: einmal angelegt, bei einer Teilung nur noch befüllt
      this.naechsteNr = anzahl;
      this.vorrat = [];
      for (let i = anzahl; i < this.maxQuallen; i++) {
        const q = Object.assign({}, this.quallen.length ? this.quallen[0] : {}, Schwarm.teilFelder());
        Schwarm.tentakelSpeicher(q);
        this.vorrat.push(q);
      }
    }

    // Felder für Befruchtung und Teilung (beim Anlegen, nicht im Bildablauf)
    static teilFelder() {
      return {
        grundGroesse: 0, deckkraft: 1, versatzX: 0, versatzY: 0, teilt: false, teilZeit: 0, seite: 0, teilStart: 0,
        sperre: 0, farbDrift: 0, farbDriftZiel: 0, altX: 0, altY: 0, alter: 0, verblasst: false, verblassZeit: 0,
      };
    }

    // Tentakel: Punkte (x, y) je Glied, Verlet mit aktueller und vorheriger Lage
    static tentakelSpeicher(q) {
      q.tPos = new Float64Array(PUNKTE * 2); q.tAlt = new Float64Array(PUNKTE * 2);
      q.tAus = new Float32Array(PUNKTE * 2);
      q.tZufall = new Float32Array(PUNKTE); q.tFunkeln = new Float32Array(PUNKTE);
    }

    // Rohes Formationsziel (ohne Ausweichen, Taumeln, Versatz) der Qualle q nach this.ziel
    zielRoh(q) {
      this.formationZiel(this.formAlt, this.mitte, q.platzAlt);
      let zx = this.ziel[0], zy = this.ziel[1];
      if (this.mischung < 1) {
        this.formationZiel(this.formNeu, this.mitte, q.platz);
        zx += (this.ziel[0] - zx) * this.mischung; zy += (this.ziel[1] - zy) * this.mischung;
      }
      this.ziel[0] = zx; this.ziel[1] = zy;
    }

    // Kann sich Qualle q jetzt teilen?
    teilbar(q) {
      return this.teilenErlaubt && this.teilPause <= 0 && !q.teilt && !q.verblasst && q.sperre <= 0 && this.quallen.length < this.maxQuallen && this.vorrat.length > 0;
    }

    // Befruchtung: Qualle j teilt sich. Die Tochter entsteht deckungsgleich (beide halb hell), nach AUFNAHME
    // rücken beide über TEIL_DAUER auseinander. Damit die Formation (neue Anzahl) nicht springt, bekommt
    // jede Qualle einen Versatz alt − neu, der danach weich abklingt.
    teilen(j) {
      const a = this.quallen[j];
      if (!a || !this.teilbar(a)) return false;
      const qs = this.quallen, n = qs.length, r = this.teilZufall;
      if (n - this.verblassend >= MAX_QUALLEN) {   // voll: die älteste (nicht a, nicht in Teilung) verblasst, die Teilung läuft sofort
        let alt = null;
        for (let i = 0; i < n; i++) { const q = qs[i]; if (q !== a && !q.teilt && !q.verblasst && (!alt || q.alter > alt.alter)) alt = q; }
        if (!alt) return false;
        alt.verblasst = true; alt.verblassZeit = 0; this.verblassend++;
      }
      for (let i = 0; i < n; i++) { const q = qs[i]; this.zielRoh(q); q.altX = this.ziel[0] + q.versatzX; q.altY = this.ziel[1] + q.versatzY; }
      const b = this.vorrat.pop();
      const tPos = b.tPos, tAlt = b.tAlt, tAus = b.tAus, tZufall = b.tZufall, tFunkeln = b.tFunkeln;
      Object.assign(b, a);
      b.tPos = tPos; b.tAlt = tAlt; b.tAus = tAus; b.tZufall = tZufall; b.tFunkeln = tFunkeln;
      tPos.set(a.tPos); tAlt.set(a.tAlt); tAus.set(a.tAus); tZufall.set(a.tZufall); tFunkeln.set(a.tFunkeln);
      b.nr = this.naechsteNr++; b.alter = 0;
      b.z = a.z - 0.005;
      b.versatz = r.zwischen(-0.03, 0.07); b.taumelPhase = r.zwischen(0, 2 * Math.PI);
      for (let i = n; i > j + 1; i--) qs[i] = qs[i - 1];   // hinter der Mutter einreihen (Zeichenreihenfolge)
      qs[j + 1] = b;
      this.anzahl = qs.length;
      b.platz = b.platzAlt = this.anzahl - 1;
      for (let i = 0; i < SCHWIMMER; i++) { const w = this.schwimmer[i]; if (w.ziel > j) w.ziel++; }
      for (let i = 0; i < qs.length; i++) {
        const q = qs[i]; this.zielRoh(q);
        q.versatzX = q.altX - this.ziel[0]; q.versatzY = q.altY - this.ziel[1];
      }
      a.seite = -1; b.seite = 1;
      a.farbDriftZiel -= FARB_SCHUB; b.farbDriftZiel += FARB_SCHUB;
      for (const q of [a, b]) { q.teilt = true; q.teilZeit = -AUFNAHME; q.teilStart = q.groesse; q.deckkraft = 0.55; if (q.stoss < 0.5) q.stoss = 0.5; }
      this.teilungen++;
      this.teilPause = TEIL_PAUSE;
      return true;
    }

    // Entfernt fertig verblasste Quallen (nach der Schleife). Die Formation hat danach einen Platz weniger:
    // Plätze rücken nach, der Versatz alt − neu klingt wie bei der Teilung weich ab, so springt niemand.
    verblasstEntfernen() {
      const qs = this.quallen;
      for (let j = qs.length - 1; j >= 0; j--) {
        const e = qs[j];
        if (!e.verblasst || e.verblassZeit < VERBLASS_DAUER) continue;
        for (let i = 0; i < qs.length; i++) { const q = qs[i]; this.zielRoh(q); q.altX = this.ziel[0] + q.versatzX; q.altY = this.ziel[1] + q.versatzY; }
        for (let i = j; i < qs.length - 1; i++) qs[i] = qs[i + 1];
        qs.pop();
        this.anzahl = qs.length;
        for (let i = 0; i < qs.length; i++) { const q = qs[i]; if (q.platz > e.platz) q.platz--; if (q.platzAlt > e.platzAlt) q.platzAlt--; }
        for (let i = 0; i < SCHWIMMER; i++) { const w = this.schwimmer[i]; if (w.ziel === j) w.ziel = -1; else if (w.ziel > j) w.ziel--; }
        for (let i = 0; i < qs.length; i++) {
          const q = qs[i]; this.zielRoh(q);
          q.versatzX = q.altX - this.ziel[0]; q.versatzY = q.altY - this.ziel[1];
        }
        Object.assign(e, Schwarm.teilFelder());
        this.verblassend--;
        this.vorrat.push(e);
      }
    }

    // Teilung und Nachwachsen einer Qualle um dt; gibt den Versatz der Teilung (x) zurück
    teilSchritt(q, dt) {
      q.alter += dt;
      if (q.sperre > 0) q.sperre -= dt;
      if (q.verblasst) {
        q.verblassZeit += dt;
        const u = Math.min(1, q.verblassZeit / VERBLASS_DAUER);
        const e = u * u * u * (u * (6 * u - 15) + 10);
        q.deckkraft = 1 - e;                       // Licht und Alpha gehen mit deckkraft gemeinsam auf 0
        q.groesse = q.grundGroesse * (1 - VERBLASS_SCHRUMPF * e);
        const abkling = Math.exp(-dt / VERSATZ_TAU);
        q.versatzX *= abkling; q.versatzY *= abkling;
        return 0;
      }
      q.farbDrift += (q.farbDriftZiel - q.farbDrift) * (1 - Math.exp(-dt / FARB_TAU));
      if (q.teilt) {
        q.teilZeit += dt;
        const u = Math.min(1, Math.max(0, q.teilZeit / TEIL_DAUER));
        const e = u * u * u * (u * (6 * u - 15) + 10);   // smootherstep: weich an und aus
        q.groesse = q.teilStart * (1 - (1 - TOCHTER) * e);
        q.deckkraft = 0.55 + 0.45 * e;
        const dx = q.seite * 0.5 * TEIL_ABSTAND * q.teilStart * e;
        if (u >= 1) { q.teilt = false; q.sperre = TEIL_SPERRE; q.deckkraft = 1; q.versatzX += dx; return 0; }
        return dx;
      }
      if (q.groesse !== q.grundGroesse) {
        q.groesse += (q.grundGroesse - q.groesse) * (1 - Math.exp(-dt / WACHSEN_TAU));
        if (Math.abs(q.groesse - q.grundGroesse) < 1e-6) q.groesse = q.grundGroesse;
      }
      const abkling = Math.exp(-dt / VERSATZ_TAU);
      q.versatzX *= abkling; q.versatzY *= abkling;
      return 0;
    }

    // Ziel (x, y) der Qualle q in Formation f nach this.ziel. Mitten machen die Formation waagerecht enger
    // (senkrecht nicht, sonst rücken die Quallen übereinander).
    formationZiel(f, mitte, platz) {
      const a = this.seitenverhaeltnis, n = this.anzahl, m = 1 - 0.4 * mitte;
      let x, y;
      if (f === 0) {             // Kreis: gleichmäßig auf dem Ring, Platz nach goldener Rangfolge
        const w = 2 * Math.PI * platz / n + this.drehung;
        x = a / 2 + 0.34 * a * m * Math.cos(w);
        y = Y_MITTE + 0.28 * Math.sin(w);
      } else if (f === 1) {      // Welle: Sinuslinie quer über das Bild, wandert langsam
        const u = n > 1 ? platz / (n - 1) : 0.5;
        x = a / 2 + (u - 0.5) * 0.78 * a * m;
        y = Y_MITTE + 0.25 * Math.sin(2 * Math.PI * u + 3 * this.drehung);
      } else {                   // Spirale: Goldener Winkel, Radius ∝ √i (Sonnenblume)
        const rr = Math.sqrt((platz + 0.5) / n), w = platz * GOLDEN + this.drehung;
        x = a / 2 + 0.44 * a * m * rr * Math.cos(w);
        y = Y_MITTE + 0.36 * rr * Math.sin(w);
      }
      this.ziel[0] = x; this.ziel[1] = y;
    }

    formationWeiter() {
      this.formAlt = this.formNeu;
      this.formNeu = (this.formNeu + 1) % FORMATIONEN.length;
      this.formation = FORMATIONEN[this.formNeu];
      this.uebergang = 0;
      this.formationUhr = 0;
      this.plaetzeWaehlen();
    }

    // Plätze der neuen Formation so verteilen, dass die Wege zusammen am kürzesten sind (alle Reihenfolgen,
    // Heap-Verfahren; bei 6 Quallen 720). So kreuzen sich die Quallen beim Wechsel kaum.
    plaetzeWaehlen() {
      const n = this.anzahl, perm = this.perm, beste = this.bestePerm, c = this.heap, qs = this.quallen;
      for (let p = 0; p < n; p++) {
        this.formationZiel(this.formNeu, this.mitte, p);
        this.platzX[p] = this.ziel[0]; this.platzY[p] = this.ziel[1];
        perm[p] = p; beste[p] = p; c[p] = 0;
        qs[p].platzAlt = qs[p].platz;
      }
      if (n > 8) return;
      let besteK = this.wegKosten();
      let i = 1;
      while (i < n) {
        if (c[i] < i) {
          const j = (i & 1) === 0 ? 0 : c[i];
          const t = perm[j]; perm[j] = perm[i]; perm[i] = t;
          const k = this.wegKosten();
          if (k < besteK) { besteK = k; for (let m = 0; m < n; m++) beste[m] = perm[m]; }
          c[i]++; i = 1;
        } else { c[i] = 0; i++; }
      }
      for (let m = 0; m < n; m++) qs[m].platz = beste[m];
    }

    // Summe der quadrierten Wege, wenn Qualle i auf Platz perm[i] zieht
    wegKosten() {
      let k = 0;
      for (let i = 0; i < this.anzahl; i++) {
        const q = this.quallen[i], p = this.perm[i], dx = q.x - this.platzX[p], dy = q.y - this.platzY[p];
        k += dx * dx + dy * dy;
      }
      return k;
    }

    imBild(q, x) {
      const a = this.seitenverhaeltnis, halb = q.groesse / 2;
      if (a <= 2 * halb) return a / 2;
      return Math.max(halb, Math.min(a - halb, x));
    }

    // Tentakel gerade unter dem Glockenrand hängen lassen
    tentakelAufhaengen(q) {
      const breite = q.groesse * (1 - SCHMALER * q.kontraktion), l = GLIED_LAENGE * q.groesse;
      for (let j = 0; j < TENTAKEL; j++) {
        const x = q.x + breite * ((j + 0.5) / TENTAKEL - 0.5);
        for (let s = 0; s <= GLIEDER; s++) {
          const p = 2 * (j * (GLIEDER + 1) + s);
          q.tPos[p] = q.tAlt[p] = x; q.tPos[p + 1] = q.tAlt[p + 1] = q.y - s * l;
          q.tAus[p] = x; q.tAus[p + 1] = q.y - s * l;
        }
      }
    }

    tentakel(i) { return this.quallen[i].tAus; }
    funkeln(i) { return this.quallen[i].tFunkeln; }

    // Federkette einer Qualle um dt weiterrechnen (Unterschritte höchstens 1/60 s)
    tentakelSchritt(q, i, dt) {
      const pos = q.tPos, alt = q.tAlt, w0 = this.wurzelAlt;
      const l = GLIED_LAENGE * q.groesse;
      const breite = q.groesse * (1 - SCHMALER * q.kontraktion);
      // Sprung am Bildrand (oben hinaus, unten herein): Kette mitnehmen statt dehnen
      const dy = q.y - q.yVorher;
      q.yVorher = q.y;
      if (dy > 0.5 || dy < -0.5) for (let p = 1; p < pos.length; p += 2) { pos[p] += dy; alt[p] += dy; }
      for (let j = 0; j < TENTAKEL; j++) {
        const p = 2 * j * (GLIEDER + 1);
        w0[2 * j] = pos[p]; w0[2 * j + 1] = pos[p + 1];
      }
      const n = Math.ceil(dt / TENTAKEL_SCHRITT - 1e-9), h = dt / n, h2 = h * h;
      const reibung = Math.exp(-TENTAKEL_DAEMPFUNG * h), feder = 1 - Math.exp(-STEIFE * h), glied = RUHE_LAENGE * l;
      let t = this.zeit - dt;
      for (let u = 1; u <= n; u++) {
        t += h;
        const f = u / n;
        for (let j = 0; j < TENTAKEL; j++) {
          const basis = 2 * j * (GLIEDER + 1);
          const rx = q.x + breite * ((j + 0.5) / TENTAKEL - 0.5), ry = q.y;
          pos[basis] = w0[2 * j] + (rx - w0[2 * j]) * f;
          pos[basis + 1] = w0[2 * j + 1] + (ry - w0[2 * j + 1]) * f;
          alt[basis] = pos[basis]; alt[basis + 1] = pos[basis + 1];
          // Integrieren
          for (let s = 1; s <= GLIEDER; s++) {
            const p = basis + 2 * s;
            const x = pos[p], y = pos[p + 1];
            const sx = pos[basis] + WELLE * Math.sin(1.3 * t + q.nr + s * 0.5);   // Ruhelage (nr: bleibt bei Teilungen)
            const sy = pos[basis + 1] - s * glied;
            const nx = x + (x - alt[p]) * reibung, ny = y + (y - alt[p + 1]) * reibung - SCHWERE * h2;
            pos[p] = nx + (sx - nx) * feder;
            pos[p + 1] = ny + (sy - ny) * feder;
            alt[p] = x; alt[p + 1] = y;
          }
          // Gliedlänge von der Wurzel her herstellen
          for (let s = 1; s <= GLIEDER; s++) {
            const p = basis + 2 * s;
            const ex = pos[p] - pos[p - 2], ey = pos[p + 1] - pos[p - 1];
            const d = Math.sqrt(ex * ex + ey * ey);
            if (d > 1e-12) { const k = l / d; pos[p] = pos[p - 2] + ex * k; pos[p + 1] = pos[p - 1] + ey * k; }
            else { pos[p] = pos[p - 2]; pos[p + 1] = pos[p - 1] - l; }
          }
        }
      }
      for (let p = 0; p < pos.length; p++) q.tAus[p] = pos[p];
    }

    // Funkeln: im Takt von 8 Hz neu würfeln, dazwischen mit τ 0.15 s abklingen
    funkelSchritt(dt, hoehe) {
      const abfall = Math.exp(-dt / FUNKEL_TAU), r = this.funkelZufall;
      this.funkelUhr += dt;
      const wuerfeln = this.funkelUhr >= FUNKEL_TAKT;
      if (wuerfeln) this.funkelUhr -= FUNKEL_TAKT * Math.floor(this.funkelUhr / FUNKEL_TAKT);
      const schwelle = FUNKEL_ANTEIL * hoehe;
      for (let i = 0; i < this.quallen.length; i++) {
        const z = this.quallen[i].tZufall, f = this.quallen[i].tFunkeln;
        for (let p = 0; p < PUNKTE; p++) {
          if (wuerfeln) { z[p] = r(); if (z[p] < schwelle) f[p] = 1; }
          f[p] *= abfall;
        }
      }
    }

    // ---------- Schwimmer ----------

    // Sofort eine Gruppe von 8 bis 20 Schwimmern vom Bildrand losschicken (nicht, solange noch eine unterwegs ist)
    schwimmerLos() {
      for (let i = 0; i < SCHWIMMER; i++) if (this.schwimmer[i].aktiv) return false;
      const r = this.schwimmerZufall, a = this.seitenverhaeltnis;
      const n = GRUPPE_MIN + Math.floor(r() * (GRUPPE_MAX - GRUPPE_MIN + 1));
      const rand = Math.floor(r() * 4);              // 0 links, 1 rechts, 2 unten, 3 oben
      for (let i = 0; i < n; i++) {
        const w = this.schwimmer[i];
        const aussen = r.zwischen(0, 0.05);           // gestaffelt, so kommen sie nacheinander herein
        const l = r.zwischen(0.1, 0.9);
        if (rand === 0) { w.x = -aussen; w.y = l; }
        else if (rand === 1) { w.x = a + aussen; w.y = l; }
        else if (rand === 2) { w.x = l * a; w.y = -aussen; }
        else { w.x = l * a; w.y = 1 + aussen; }
        w.winkel = Math.atan2(0.5 - w.y, a / 2 - w.x) + r.zwischen(-0.4, 0.4);   // grob zur Bildmitte
        w.grund = r.zwischen(SCHWIMMER_TEMPO_MIN, SCHWIMMER_TEMPO_MAX);
        w.tempo = w.grund * this.ruheFaktor;
        w.hue = r.zwischen(38, 48);                   // warmes Cremegold (der Zeichner mischt viel Weiß dazu)
        w.phase = r.zwischen(0, 2 * Math.PI);
        w.dreh = 0; w.pendel = r.zwischen(0, 2 * Math.PI); w.pendelTempo = r.zwischen(0.7, 1.3);
        w.alter = 0; w.aufnahme = 0; w.hell = 0;
        w.leben = r.zwischen(SCHWIMMER_LEBEN_MIN, SCHWIMMER_LEBEN_MAX);
        this.zielWaehlen(w);
        w.kopfWinkel = w.winkel;
        const cw = Math.cos(w.winkel), sw = Math.sin(w.winkel);
        for (let p = 0; p < SCHWANZ_PUNKTE; p++) {    // Schwanz gestreckt hinter dem Kopf
          w.kette[2 * p] = w.x - cw * p * SCHWANZ_GLIED; w.kette[2 * p + 1] = w.y - sw * p * SCHWANZ_GLIED;
          w.schwanz[2 * p] = w.kette[2 * p]; w.schwanz[2 * p + 1] = w.kette[2 * p + 1];
        }
        w.aktiv = true;
      }
      this.schwimmerUhr = r.zwischen(SCHWIMMER_PAUSE_MIN, SCHWIMMER_PAUSE_MAX);
      return true;
    }

    // Ziel: meist die nächste teilbare Glocke (sonst die nächste), manchmal eine zufällige; Andockpunkt auf der Kuppel
    zielWaehlen(w) {
      const r = this.schwimmerZufall, n = this.quallen.length;
      if (n === 0) { w.ziel = -1; return; }
      let beste = 0, besteD = Infinity;
      for (let j = 0; j < n; j++) {
        const q = this.quallen[j], dx = q.x - w.x, dy = q.y - w.y, d = (dx * dx + dy * dy) * (this.teilbar(q) ? 1 : 4);
        if (d < besteD) { besteD = d; beste = j; }
      }
      w.ziel = r() < 0.6 ? beste : Math.floor(r() * n);
      w.zielWinkel = r.zwischen(0.15, 0.85) * Math.PI;
      w.zielDrift = r.zwischen(-1, 1) * ZIEL_WANDERN;
    }

    schwimmerSchritt(dt, k) {
      const a = this.seitenverhaeltnis;
      const ruhig = k.stille > 4;
      const hoehe = k.hoehe > 0 ? Math.min(1, k.hoehe) : 0;
      this.ruheFaktor += ((ruhig ? STILLE_TEMPO : 1) - this.ruheFaktor) * (1 - Math.exp(-dt / STILLE_TAU));
      this.schwanzFrequenz += ((ruhig ? STILLE_HZ : SCHLAG_HZ + SCHLAG_HZ_HOEHE * hoehe) - this.schwanzFrequenz) * (1 - Math.exp(-dt / SCHWANZ_FREQ_TAU));
      const omega = 2 * Math.PI * this.schwanzFrequenz;
      const drehFolgen = 1 - Math.exp(-dt / DREH_TAU);
      if (this.teilPause > 0) this.teilPause -= dt;

      let unterwegs = false;
      for (let i = 0; i < SCHWIMMER; i++) {
        const w = this.schwimmer[i];
        if (!w.aktiv) continue;
        if (w.ziel >= this.quallen.length) w.ziel = -1;

        if (w.aufnahme > 0) {
          // Aufnahme: der Kopf gleitet in die Glocke und verblasst
          w.aufnahme -= dt;
          const q = w.ziel >= 0 ? this.quallen[w.ziel] : null;
          if (q) {
            const f = 1 - Math.exp(-dt / 0.12);
            w.x += (q.x - w.x) * f; w.y += (q.y + 0.15 * q.groesse - w.y) * f;
          }
          w.hell = Math.max(0, w.aufnahme / AUFNAHME);
          if (w.aufnahme <= 0) { w.aktiv = false; w.aufnahme = 0; w.hell = 0; continue; }
        } else {
          w.leben -= dt;
          w.alter += dt;
          w.hell = Math.min(1, w.alter / EINBLENDEN);
          // Gewünschte Drehrate: zur Qualle (oder nach Ablauf hinaus), dazu ein langsames Pendeln; alles tiefpassgefiltert
          let soll = NaN;
          if (w.leben <= 0) { w.ziel = -1; soll = Math.atan2(w.y - 0.5, w.x - a / 2); }
          else if (w.ziel >= 0) {
            const q = this.quallen[w.ziel];
            w.zielWinkel += w.zielDrift * dt;
            if (w.zielWinkel < 0.1 * Math.PI || w.zielWinkel > 0.9 * Math.PI) w.zielDrift = -w.zielDrift;
            // auf einen Punkt knapp innerhalb der Kuppel, so berühren sie ihre Oberfläche
            const tx = q.x + 0.4 * q.groesse * Math.cos(w.zielWinkel), ty = q.y + 0.8 * GLOCKE_HOEHE_BAHN * q.groesse * Math.sin(w.zielWinkel);
            soll = Math.atan2(ty - w.y, tx - w.x);
          }
          let wunsch = 0;
          if (soll === soll) {
            const diff = ((soll - w.winkel) % (2 * Math.PI) + 3 * Math.PI) % (2 * Math.PI) - Math.PI;
            wunsch = LENK_GEWINN * diff;
            if (wunsch > LENKEN) wunsch = LENKEN; else if (wunsch < -LENKEN) wunsch = -LENKEN;
          }
          w.pendel += 2 * Math.PI * PENDEL_HZ * w.pendelTempo * dt;
          wunsch += PENDELN * Math.sin(w.pendel);
          w.dreh += (wunsch - w.dreh) * drehFolgen;
          w.winkel += w.dreh * dt;
          if (w.winkel > Math.PI) w.winkel -= 2 * Math.PI; else if (w.winkel < -Math.PI) w.winkel += 2 * Math.PI;

          w.tempo = w.grund * this.ruheFaktor;
          w.x += Math.cos(w.winkel) * w.tempo * dt;
          w.y += Math.sin(w.winkel) * w.tempo * dt;

          // Glocke berührt (Kopf in der Halbellipse über q.y): teilbare Qualle nimmt ihn auf,
          // sonst gleitet er an der Oberfläche entlang (Richtung wird tangential, kein Spiegeln)
          for (let j = 0; j < this.quallen.length; j++) {
            const q = this.quallen[j];
            if (w.y < q.y) continue;
            const ea = q.groesse / 2, eb = GLOCKE_HOEHE_BAHN * q.groesse;
            const ux = (w.x - q.x) / ea, uy = (w.y - q.y) / eb, m = ux * ux + uy * uy;
            if (m >= 1) continue;
            if (w.leben > 0 && this.teilen(j)) {
              w.ziel = j; w.aufnahme = AUFNAHME; w.dreh = 0;
              break;
            }
            const nx0 = ux / ea, ny0 = uy / eb, nl = Math.sqrt(nx0 * nx0 + ny0 * ny0);
            let nx, ny;
            if (nl > 1e-12) { nx = nx0 / nl; ny = ny0 / nl; } else { nx = 0; ny = 1; }
            const dx = Math.cos(w.winkel), dy = Math.sin(w.winkel);
            const dn = dx * nx + dy * ny;
            if (dn < 0) { w.winkel = Math.atan2(dy - 1.15 * dn * ny, dx - 1.15 * dn * nx); w.dreh *= 0.5; }
            const mm = Math.sqrt(m);                    // Kopf auf die Oberfläche (knapp darüber) schieben
            if (mm > 1e-9) { const s1 = 1.02 / mm; w.x = q.x + (w.x - q.x) * s1; w.y = q.y + (w.y - q.y) * s1; }
            else { w.y = q.y + eb * 1.02; }
          }
        }

        // Schwanz: Kette mit gleicher Gliedlänge folgt dem Kopf (glatte Bahn), darauf eine laufende Sinuswelle,
        // deren Amplitude weich zur Spitze wächst (Länge bleibt)
        const kette = w.kette, sch = w.schwanz;
        kette[0] = w.x; kette[1] = w.y;
        for (let p = 1; p < SCHWANZ_PUNKTE; p++) {
          const ex = kette[2 * p] - kette[2 * p - 2], ey = kette[2 * p + 1] - kette[2 * p - 1];
          const d = Math.sqrt(ex * ex + ey * ey);
          if (d > 1e-12) { const f = SCHWANZ_GLIED / d; kette[2 * p] = kette[2 * p - 2] + ex * f; kette[2 * p + 1] = kette[2 * p - 1] + ey * f; }
          else { kette[2 * p] = kette[2 * p - 2] - Math.cos(w.winkel) * SCHWANZ_GLIED; kette[2 * p + 1] = kette[2 * p - 1] - Math.sin(w.winkel) * SCHWANZ_GLIED; }
        }
        w.phase += omega * dt;
        if (w.phase > 2 * Math.PI * 1000) w.phase -= 2 * Math.PI * 1000;
        w.kopfWinkel = w.winkel + KOPF_WACKELN * Math.sin(w.phase + 0.5 * Math.PI);
        sch[0] = kette[0]; sch[1] = kette[1];
        for (let p = 1; p < SCHWANZ_PUNKTE; p++) {
          const ex = kette[2 * p] - kette[2 * p - 2], ey = kette[2 * p + 1] - kette[2 * p - 1];
          const d = Math.sqrt(ex * ex + ey * ey) || 1;
          const t = p / (SCHWANZ_PUNKTE - 1);
          const aus = SCHWANZ_AMPLITUDE * t * (0.45 + 0.55 * t) * Math.sin(w.phase - p * SCHWANZ_WELLENZAHL);
          sch[2 * p] = kette[2 * p] - ey / d * aus; sch[2 * p + 1] = kette[2 * p + 1] + ex / d * aus;
        }
        for (let p = 1; p < SCHWANZ_PUNKTE; p++) {    // Gliedlänge der gezeichneten Linie wieder herstellen
          const ex = sch[2 * p] - sch[2 * p - 2], ey = sch[2 * p + 1] - sch[2 * p - 1];
          const d = Math.sqrt(ex * ex + ey * ey);
          if (d > 1e-12) { const f = SCHWANZ_GLIED / d; sch[2 * p] = sch[2 * p - 2] + ex * f; sch[2 * p + 1] = sch[2 * p - 1] + ey * f; }
        }

        if (w.x < -SCHWIMMER_AUS || w.x > a + SCHWIMMER_AUS || w.y < -SCHWIMMER_AUS || w.y > 1 + SCHWIMMER_AUS) w.aktiv = false;
        else unterwegs = true;
      }

      // nächste Gruppe: die Pause zählt nur, solange keine unterwegs ist
      if (!unterwegs) {
        this.schwimmerUhr -= dt;
        if (this.schwimmerUhr <= 0) this.schwimmerLos();
      }
    }

    groesse(seitenverhaeltnis) {
      const alt = this.seitenverhaeltnis;
      this.seitenverhaeltnis = seitenverhaeltnis;
      for (let i = 0; i < this.quallen.length; i++) {
        const q = this.quallen[i];
        const xAlt = q.x;
        q.x = this.imBild(q, q.x * seitenverhaeltnis / alt);
        const dx = q.x - xAlt;                      // Tentakel wandern mit
        for (let p = 0; p < q.tPos.length; p += 2) { q.tPos[p] += dx; q.tAlt[p] += dx; q.tAus[p] += dx; }
      }
    }

    // Ein Puls: Glocke zieht sich bis ziel zusammen, Schub nach oben, Lichtstoß.
    puls(q, k, staerke, ziel, stoss) {
      q.zieht = true;
      q.kontraktionZiel = ziel;
      q.seitPuls = 0;
      q.spontanNach = this.zufall.zwischen(2.5, 4);
      q.vy += staerke * SCHUB * (1 - 0.5 * q.z) * (0.5 + k.bass) * q.kraft;
      if (stoss > q.stoss) q.stoss = stoss;
      q.pulsStaerke = staerke;
    }

    // Schlag für alle Quallen planen; vorlauf = s bis zum eigentlichen Schlag
    schlagPlanen(vorlauf) {
      const eins = this.schlaege % 4 === 0;
      this.schlaege++;
      for (let i = 0; i < this.quallen.length; i++) {
        const q = this.quallen[i];
        if (q.wartet) continue;
        if (!eins && this.zufall() < q.temperament) continue;      // Temperament: lässt diesen Schlag aus
        const hinten = i < HINTEN;
        q.wartet = true;
        q.warte = Math.max(0, vorlauf + q.versatz + this.zufall.zwischen(-ZITTERN, ZITTERN));
        q.plan = (eins ? EINS : 1) * (hinten ? HINTEN_BASS : 1);
        q.planZiel = hinten ? HINTEN_BASS : 1;
      }
    }

    schritt(dt, k) {
      if (!(dt > 0)) return;
      if (dt > DT_MAX) dt = DT_MAX;
      this.zeit += dt;

      const einsatz = k.schlag > SCHLAG_SCHWELLE && this.schlagVorher <= SCHLAG_SCHWELLE;
      this.schlagVorher = k.schlag;

      this.phase += (k.bpm > 0 ? k.bpm / 60 / 16 : 1 / 60) * dt;
      if (this.phase >= 1) this.phase -= Math.floor(this.phase);

      // Taktraster: mit BPM pulsiert der Schwarm auf dem Raster, die Erkennung zieht nur die Phase nach
      if (k.bpm > 0) {
        const jeS = k.bpm / 60;
        if (einsatz && !this.taktAn) {             // einrasten: dieser Schlag ist der Takt
          this.taktAn = true; this.takt = 0; this.rasterGeplant = false;
          this.schlagPlanen(0);
        } else {
          if (einsatz) {
            const fehler = this.takt > 0.5 ? this.takt - 1 : this.takt;
            this.takt -= NACHZIEHEN * fehler;
          }
          if (this.taktAn) {
            this.takt += jeS * dt;
            if (!this.rasterGeplant && this.takt >= 1 - VORLAUF * jeS) {
              this.rasterGeplant = true;
              this.schlagPlanen((1 - this.takt) / jeS);
              if (this.schlaege % FORMATION_SCHLAEGE === 0) this.formationWeiter();
            }
            if (this.takt >= 1) { this.takt -= Math.floor(this.takt); this.rasterGeplant = false; }
          }
        }
      } else {
        this.taktAn = false;
        if (einsatz) this.schlagPlanen(0);
        this.formationUhr += dt;
        if (this.formationUhr >= FORMATION_SEKUNDEN) this.formationWeiter();
      }

      // Hi-Hat: Anstieg der Höhen über ihr gleitendes Mittel
      if (this.hoeheMittel < 0) this.hoeheMittel = k.hoehe;
      const ueber = k.hoehe - this.hoeheMittel;
      let hat = false;
      if (!this.hatAn && ueber > HAT_SCHWELLE) { hat = true; this.hatAn = true; }
      else if (this.hatAn && ueber < HAT_AUS) this.hatAn = false;
      this.hoeheMittel += (k.hoehe - this.hoeheMittel) * (1 - Math.exp(-dt / HOEHE_TAU));

      // Formation: Drehung, weicher Übergang (smoothstep über 2 s)
      this.mitte = k.mitte;
      const omega = 0.05 + 0.25 * k.mitte;
      this.drehung += omega * dt;
      if (this.drehung > 2 * Math.PI) this.drehung -= 2 * Math.PI;
      if (this.uebergang < 1) {
        this.uebergang = Math.min(1, this.uebergang + dt / UEBERGANG);
        if (this.uebergang === 1) { this.formAlt = this.formNeu; for (let i = 0; i < this.quallen.length; i++) this.quallen[i].platzAlt = this.quallen[i].platz; }
      }
      const u = this.uebergang, mischung = u * u * (3 - 2 * u);
      this.mischung = mischung;

      // Abstoßung: weiche Ausweich-Versätze, vor allem bei ähnlicher Tiefe
      const abkling = Math.exp(-dt / AUSWEICHEN_TAU);
      for (let i = 0; i < this.quallen.length; i++) { this.quallen[i].ausX *= abkling; this.quallen[i].ausY *= abkling; }
      for (let i = 0; i < this.quallen.length; i++) {
        const p = this.quallen[i];
        if (p.teilt) continue;                      // wer sich gerade teilt, wird nicht geschubst
        for (let j = i + 1; j < this.quallen.length; j++) {
          const q = this.quallen[j];
          if (q.teilt) continue;
          let dx = p.x - q.x, dy = p.y - q.y;
          let d = Math.sqrt(dx * dx + dy * dy);
          const grenze = ABSTAND * (p.groesse + q.groesse);
          if (d >= grenze) continue;
          if (d < 1e-9) { dx = 1; dy = 0; d = 1; }
          const w = Math.abs(p.z - q.z) < TIEFE_NAH ? 1 : TIEFE_FERN;
          const f = ABSTOSS * w * (grenze - Math.min(d, grenze)) / grenze * dt / d;
          p.ausX += dx * f; p.ausY += dy * f; q.ausX -= dx * f; q.ausY -= dy * f;
        }
      }

      const daempfung = Math.exp(-dt / DAEMPFUNG), hubFolgen = 1 - Math.exp(-dt / HUB_TAU);
      const blitzAbfall = Math.exp(-dt / BLITZ_TAU), folgen = 1 - Math.exp(-dt / FOLGEN);
      const stossAbfall = Math.exp(-dt / STOSS_TAU);
      const grundHell = k.stille > 4 ? 0.25 : 0.55 + 0.45 * k.pegel;

      for (let i = 0; i < this.quallen.length; i++) {
        const q = this.quallen[i];

        // Puls: geplanten Schlag nach eigenem Versatz auslösen
        q.seitPuls += dt;
        if (q.wartet) {
          q.warte -= dt;
          if (q.warte <= 0) {
            q.wartet = false;
            if (q.seitPuls >= PULS_ABSTAND) { this.puls(q, k, q.plan, q.planZiel, q.planZiel); this.pulse++; q.pulse++; }
          }
        }
        if (!q.wartet && q.seitPuls >= q.spontanNach) { this.puls(q, k, SPONTAN_SCHUB, 1, SPONTAN_SCHUB); this.pulse++; q.pulse++; }
        if (hat && i < HINTEN && !q.wartet && q.seitPuls >= PULS_ABSTAND) {
          this.puls(q, k, HAT_SCHUB, HAT_KONTRAKTION, HAT_STOSS); this.zucker++;
        }

        if (q.zieht) {
          const vor = q.kontraktion;
          q.kontraktion += dt / ZIEHEN;
          if (q.kontraktion >= q.kontraktionZiel) { q.kontraktion = vor >= q.kontraktionZiel ? vor : q.kontraktionZiel; q.zieht = false; }
        } else {
          q.kontraktion *= Math.exp(-dt / (ERHOLUNG * q.erholung));
        }
        q.stoss *= stossAbfall;

        // Formationsziel, Versatz nach einer Teilung, Ausweichen und eigenes Taumeln
        const teilX = this.teilSchritt(q, dt);
        this.zielRoh(q);
        let zx = this.ziel[0] + q.versatzX + teilX, zy = this.ziel[1] + q.versatzY;
        const taumel = q.taumelTempo * this.zeit + q.taumelPhase;
        zx += q.ausX + q.taumelStaerke * Math.sin(taumel);
        zy += q.ausY + 0.6 * q.taumelStaerke * Math.cos(1.3 * taumel);

        // Steigen (Puls), Zurücksinken zur Formation; der Dauerauftrieb wird über das Hub-Mittel ausgeglichen
        const hub = q.y - zy;
        if (hub > -0.5 && hub < 0.5) q.hubMittel += (hub - q.hubMittel) * hubFolgen;
        q.vy += (FEDER * (zy - q.hubMittel - q.y) - SINKEN) * dt;
        q.vy *= daempfung;
        q.y += q.vy * dt;
        if (q.y > OBEN) q.y = UNTEN + (q.y - OBEN);
        else if (q.y < UNTEN) q.y = OBEN - (UNTEN - q.y);

        const xVorher = q.x;
        q.x += (this.imBild(q, zx) - q.x) * folgen;
        q.vx = (q.x - xVorher) / dt;

        // Farbe und Blitz
        q.blitz *= blitzAbfall;
        if (k.knall) { q.farbversatz = (q.farbversatz + 120) % 360; q.blitz = 1; }
        q.hue = ((q.grundton + q.farbversatz + q.farbDrift + 360 * this.phase) % 360 + 360) % 360;

        // Helligkeit: Kontraktion und Lichtstoß heben sie
        let hell = grundHell + 0.3 * q.kontraktion + 0.35 * q.stoss;
        if (hell > 1) hell = 1;
        q.hell = hell * (1 - 0.45 * q.z);

        this.tentakelSchritt(q, i, dt);
      }
      if (this.verblassend > 0) this.verblasstEntfernen();
      this.funkelSchritt(dt, k.hoehe);
      this.schwimmerSchritt(dt, k);
    }
  }

  // Qualitätsregler: stellt die Pufferauflösung (skala 1 | 0.75 | 0.5) nach dem echten Bildabstand ein.
  // Ein geglätteter Bildabstand (τ 0.25 s) muss 2 s über 17.5 ms liegen (eine Stufe runter) oder 5 s unter 9.5 ms (eine Stufe rauf).
  // Schwankende Abstände dazwischen (z. B. 16.7 ms bei 60 Hz) ändern nichts. Abstände über 250 ms (Tabwechsel) zählen nicht.
  const STUFEN = [0.5, 0.75, 1], LANGSAM_MS = 17.5, SCHNELL_MS = 9.5, RUNTER_S = 2, RAUF_S = 5, ABSTAND_TAU = 0.25, ABSTAND_MAX_MS = 250;

  class Regler {
    constructor() { this.stufe = 1; this.mittel = 12; this.langsamS = 0; this.schnellS = 0; }
    get skala() { return STUFEN[this.stufe]; }
    schritt(bildabstandMs) {
      if (!(bildabstandMs > 0) || bildabstandMs > ABSTAND_MAX_MS) return STUFEN[this.stufe];
      const s = bildabstandMs / 1000;
      this.mittel += (bildabstandMs - this.mittel) * (1 - Math.exp(-s / ABSTAND_TAU));
      this.langsamS = this.mittel > LANGSAM_MS ? this.langsamS + s : 0;
      this.schnellS = this.mittel < SCHNELL_MS ? this.schnellS + s : 0;
      if (this.langsamS >= RUNTER_S) { if (this.stufe > 0) this.stufe--; this.langsamS = 0; this.schnellS = 0; }
      else if (this.schnellS >= RAUF_S) { if (this.stufe < STUFEN.length - 1) this.stufe++; this.langsamS = 0; this.schnellS = 0; }
      return STUFEN[this.stufe];
    }
  }

  const API = { neonFarbe, GRUNDTOENE, TENTAKEL, GLIEDER, SCHMALER, SCHWIMMER, SCHWANZ_PUNKTE, SCHWANZ_LAENGE, KOPF_LAENGE, KOPF_BREITE, GLOCKE_HOEHE_BAHN, FORMATIONEN,
    MAX_QUALLEN, AUFNAHME, TEIL_DAUER, TEIL_SPERRE, TOCHTER, Schwarm, Regler };
  if (typeof module !== "undefined" && module.exports) module.exports = API;
  else wurzel.Riff3D = Object.assign(wurzel.Riff3D || {}, API);
})(typeof window !== "undefined" ? window : this);
