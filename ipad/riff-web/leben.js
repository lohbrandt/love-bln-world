// leben.js – Fisch-Börse: jeder Clownfisch ist ein Einzelwesen mit Erbgut. Ohne Bild, ohne Lage im Raum.
// Läuft im Browser (window.Riff3D) und unter Node (require) für die Tests.
//
// ERBGUT (jedes Merkmal in festen Grenzen, GRENZEN)
//   laenge 0.9…1.6 (Körperlänge in Welteinheiten), dicke 0.8…1.25, streifen 0…3 (ganz), streifenBreite 0.6…1.6,
//   farbe 0…1 (Gelb über Orange bis Rotbraun), flosse 0.8…1.4, mut 0…1 (wie weit hinaus), tanzliebe 0…1 (wie
//   groß die Figuren), rhythmus 0…1 (wie genau der Schlag sitzt), hoechstalter 600…5400 s (10 bis 90 Minuten).
//   klemmeErbgut(e)      neues Erbgut, jedes Merkmal in den Grenzen; fehlt eines, gilt die Mitte
//   zufallsErbgut(z)     gleichverteilt in den Grenzen
//   mische(a, b, z)      je Merkmal mit je 1/3 der Wert von Elter A, von Elter B oder die Mitte beider, dazu eine
//                        Abweichung von ±4 % der Spanne; bei 1 von 20 stattdessen ein Sprung von ±25 %
//   zufallsName(z, vergeben)   Name aus FISCHNAMEN (ohne Zuordnung zu einem Geschlecht); ist er vergeben: „ II“, „ III“ …
//
// BESTAND (class Leben)
//   new Leben(seed, { schnell })   fünf Erwachsene mit zufälligem Erbgut (Generation 0, Alter 0…300 s). schnell: die
//                                  Uhr des Lebens läuft zehnmal so schnell (alle Zeiten durch 10).
//   Einzelwesen { nr, name, erbgut, generation, elterA, elterB (nr oder null), geboren, alter, stufe "jung" |
//                 "erwachsen", erwachsenSeit, ende null | "wanderschaft" | "raubfisch" | "angler" | "mitgenommen",
//                 endeZeit, paarungen }
//   zeit (Riffzeit in s), erwachsene, junge (lebend), register { lebend, geboren, gestorben, hoechsteGeneration,
//   eintraege } (neueste zuerst, höchstens 400; ältere Beendete fallen heraus, die Zähler bleiben)
//   geburt(a, b) → wesen | null (höchstens 6 Junge), wirdErwachsen(w) → bool (höchstens 8 Erwachsene),
//   beende(w, art) (nur das erste Ende zählt), wandertZu() → wesen | null
//   schritt(dt) → { faellig, zugewandert }: dt höchstens 0.1 s (ein schlafendes Fenster lässt niemanden sterben).
//     faellig = wer sein Höchstalter erreicht hat (einmal gemeldet; die Szene lässt ihn hinausschwimmen und ruft
//     beende). Unter 3 Erwachsenen wandert einer zu, frühestens 8 s nach dem letzten.
//
// SPEEDDATING
//   date → null | { paar: [wesen, wesen], rest, laichtHier }; paar[1] bekommt Platz 1 (putzt den Laichplatz), gewürfelt.
//   schritt(dt, lage = { brutFrei, gesperrt }) meldet dazu dateNeu und dateEnde. Ohne Date: 5…15 s Pause, dann zwei
//   zufällige Erwachsene. Die zwei vom letzten Date und frisch Erwachsene (unter 60 s, sie wachsen noch) kommen nur
//   dran, wenn sonst keine zwei da sind. Dauer 60…90 s; laichtHier = lage.brutFrei beim Beginn. Solange lage.gesperrt
//   (das Paar laicht gerade), läuft das Date weiter, höchstens 40 s länger. Am Ende zählt jeder eine Paarung.
//   Endet ein Wesen im Date (beende), ist das Date sofort vorbei; der andere bleibt Single ohne Paarung.
//
// SPEICHERN UND FISCHDATEI (alles Gelesene ist Eingabe von außen: Version prüfen, Merkmale klemmen, Namen kürzen)
//   sichern() → JSON { art "riff-boerse", version 1, zeit, naechsteNr, wesen (nur Erwachsene), register }. Junge werden
//     nicht gespeichert: im gesicherten Register stehen sie als „wanderschaft“ (ihr Körper wäre nach dem Laden fort).
//   Leben.laden(text, seed, opt) → Leben; bei jedem Fehler oder ohne lebenden Erwachsenen ein frischer Bestand.
//   alsDatei(wesen) → { art "riff-fisch", version 1, name, generation, erbgut, alter, paarungen }
//   ausDatei(objekt) → { name, generation, erbgut, alter, paarungen } | null
//   wandertZu(daten) setzt einen Rückkehrer als Single ein (neue Nummer, alter Name, zurueck = true); null, wenn voll.
(function (wurzel) {
  "use strict";

  const HINWEIS = "@lohbrandt · gebaut mit Claude Code";

  const GRENZEN = Object.freeze({
    laenge: Object.freeze([0.9, 1.6]), dicke: Object.freeze([0.8, 1.25]), streifen: Object.freeze([0, 3]),
    streifenBreite: Object.freeze([0.6, 1.6]), farbe: Object.freeze([0, 1]), flosse: Object.freeze([0.8, 1.4]),
    mut: Object.freeze([0, 1]), tanzliebe: Object.freeze([0, 1]), rhythmus: Object.freeze([0, 1]),
    hoechstalter: Object.freeze([600, 5400]),
  });
  const MERKMALE = Object.freeze(Object.keys(GRENZEN));
  const ABWEICHUNG = 0.04, SPRUNG = 0.25, SPRUNG_P = 1 / 20;

  const FISCHNAMEN = Object.freeze(("Ayo Mika Noor Kim Sasha Robin Alex Jules Charlie Sam Toni Luca Nika Kai Juno Remy Quinn Ari Eli Noa "
    + "Yuki Ren Sora Haru Akira Hikaru Nao Makoto Jun Min Jae Soo Bao An Linh Tam Xuan Lan Jia Yu "
    + "Devi Kiran Arya Shai Tal Amit Gal Nur Rami Dana Ziya Deniz Derya Umut Ilkay Evren Ozan Cem Su Can "
    + "Imani Zuri Amari Kofi Nia Sanaa Jelani Tayo Femi Chidi Dayo Lerato Thabo Sipho Wanza Kagiso Ife Obi Uzo Ebo "
    + "Sky River Sage Rowan Wren Ash Bay Reef Lake Rain Storm Indigo Onyx Zephyr Lior Oren Shilo Kit Pat Jo "
    + "Andrea Simone Sascha Mischa Kolja Jona Nikola Vanja Sava Bo Mio Elis Lo Love Tove Maj Lumi Aalto Vesa Ilo "
    + "Paz Cruz Ariel Alexis Guadalupe Rene Yael Inti Nahuel Itzel Koa Kalani Manu Moana Tane Ihaka Aroha Kahu Nalu Pua").split(" "));
  const ROEMISCH = ["", " II", " III", " IV", " V", " VI", " VII", " VIII", " IX", " X"];

  const endlich = Number.isFinite;

  function klemme(erbgut) {
    const e = erbgut && typeof erbgut === "object" ? erbgut : {}, aus = {};
    for (const m of MERKMALE) {
      const lo = GRENZEN[m][0], hi = GRENZEN[m][1];
      let v = endlich(e[m]) ? e[m] : (lo + hi) / 2;
      v = v < lo ? lo : v > hi ? hi : v;
      aus[m] = m === "streifen" ? Math.round(v) : v;
    }
    return aus;
  }

  function zufallsErbgut(zufall) {
    const e = {};
    for (const m of MERKMALE) e[m] = m === "streifen" ? Math.floor(zufall() * 4) : zufall.zwischen(GRENZEN[m][0], GRENZEN[m][1]);
    return klemme(e);
  }

  function mische(a, b, zufall) {
    const e = {};
    for (const m of MERKMALE) {
      const spanne = GRENZEN[m][1] - GRENZEN[m][0], w = zufall();
      const basis = w < 1 / 3 ? a[m] : w < 2 / 3 ? b[m] : (a[m] + b[m]) / 2;
      const weite = zufall() < SPRUNG_P ? SPRUNG : ABWEICHUNG;
      e[m] = basis + zufall.zwischen(-weite, weite) * spanne;
    }
    return klemme(e);
  }

  function zufallsName(zufall, vergeben) {
    const basis = zufall.wahl(FISCHNAMEN);
    for (let i = 0; ; i++) {
      const name = basis + (i < ROEMISCH.length ? ROEMISCH[i] : " " + (i + 1));
      if (!vergeben || !vergeben.has(name)) return name;
    }
  }

  const VERSION = 1, NAME_MAX = 24, GEN_MAX = 9999;
  const zahl = (v, lo, hi, sonst) => (endlich(v) ? (v < lo ? lo : v > hi ? hi : v) : sonst);
  const text = (v, sonst) => (typeof v === "string" && v.trim() ? v.trim().slice(0, NAME_MAX) : sonst);

  // Ein Wesen aus gelesenen Daten, geprüft; null, wenn es keines ist.
  function wesenAus(x) {
    if (!x || typeof x !== "object" || !x.erbgut || typeof x.erbgut !== "object") return null;
    if (!Number.isInteger(x.nr) || x.nr < 1) return null;
    const erbgut = klemme(x.erbgut), nr = (v) => (Number.isInteger(v) && v > 0 ? v : null);
    return { nr: x.nr, name: text(x.name, "Fisch " + x.nr), erbgut, generation: Math.floor(zahl(x.generation, 0, GEN_MAX, 0)),
      elterA: nr(x.elterA), elterB: nr(x.elterB), geboren: zahl(x.geboren, -1e12, 1e12, 0),
      alter: zahl(x.alter, 0, erbgut.hoechstalter, 0), stufe: x.stufe === "jung" ? "jung" : "erwachsen", erwachsenSeit: null,
      ende: ENDEN.indexOf(x.ende) >= 0 ? x.ende : null, endeZeit: endlich(x.endeZeit) ? x.endeZeit : null,
      paarungen: Math.floor(zahl(x.paarungen, 0, 99999, 0)), zurueck: x.zurueck === true, gemeldet: false };
  }

  function alsDatei(w) {
    return { art: "riff-fisch", version: VERSION, name: w.name, generation: w.generation, erbgut: klemme(w.erbgut),
      alter: w.alter, paarungen: w.paarungen };
  }

  function ausDatei(x) {
    if (!x || typeof x !== "object" || x.art !== "riff-fisch" || x.version !== VERSION) return null;
    if (!x.erbgut || typeof x.erbgut !== "object" || Array.isArray(x.erbgut)) return null;
    const erbgut = klemme(x.erbgut);
    return { name: text(x.name, "Gast"), generation: Math.floor(zahl(x.generation, 0, GEN_MAX, 0)), erbgut,
      alter: zahl(x.alter, 0, erbgut.hoechstalter, 0), paarungen: Math.floor(zahl(x.paarungen, 0, 99999, 0)) };
  }

  const ENDEN = Object.freeze(["wanderschaft", "raubfisch", "angler", "mitgenommen"]);
  const MAX_ERWACHSENE = 8, MIN_ERWACHSENE = 3, MAX_JUNGE = 6, START = 5, START_ALTER = 300;
  const DATE_PAUSE = [5, 15], DATE_DAUER = [60, 90], DATE_LAENGER = 40, REIF_NACH = 60;
  const ZUWANDERN_PAUSE = 8, DT_MAX = 0.1, MAX_EINTRAEGE = 400, SCHNELL = 10;

  class Leben {
    constructor(seed, opt = {}) {
      const R3 = typeof require === "function" ? require("./riff.js") : wurzel.Riff3D;
      const quelle = R3.zufallsquelle || (wurzel.Riff && wurzel.Riff.zufallsquelle);
      this.zufall = quelle(((seed | 0) + 5003) >>> 0);
      this.tempo = opt && opt.schnell ? SCHNELL : 1;
      this.zeit = 0;
      this.naechsteNr = 1;
      this.erwachsene = [];
      this.junge = [];
      this.eintraege = [];           // neueste zuerst
      this.namen = new Set();
      this.geboren = 0; this.gestorben = 0; this.hoechsteGeneration = 0;
      this.zuletztZugewandert = -Infinity;
      for (let i = 0; i < START; i++) { const w = this.wandertZu(); w.alter = this.zufall.zwischen(0, START_ALTER); w.erwachsenSeit = -Infinity; }
      this.date = null;
      this.dateAbbruch = false;
      this.letztesPaar = [];
      this.pause = this.zufall.zwischen(DATE_PAUSE[0], DATE_PAUSE[1]);
      this.zuletztZugewandert = -Infinity;
    }

    neuesWesen(felder) {
      const name = felder.name || zufallsName(this.zufall, this.namen);
      this.namen.add(name);
      const w = Object.assign({ nr: this.naechsteNr++, name, erbgut: null, generation: 0, elterA: null, elterB: null,
        geboren: this.zeit, alter: 0, stufe: "erwachsen", erwachsenSeit: this.zeit, ende: null, endeZeit: null,
        paarungen: 0, gemeldet: false }, felder, { name });
      if (w.generation > this.hoechsteGeneration) this.hoechsteGeneration = w.generation;
      this.eintraege.unshift(w);
      this.kuerze();
      return w;
    }

    kuerze() {
      for (let i = this.eintraege.length - 1; i >= 0 && this.eintraege.length > MAX_EINTRAEGE; i--) {
        if (this.eintraege[i].ende !== null) this.eintraege.splice(i, 1);
      }
    }

    // erbgut: schon gemischtes Erbgut (die Brut baut den Körper vor dem Schlüpfen); sonst wird hier gemischt.
    geburt(a, b, erbgut) {
      if (this.junge.length >= MAX_JUNGE) return null;
      const w = this.neuesWesen({ erbgut: erbgut ? klemme(erbgut) : mische(a.erbgut, b.erbgut, this.zufall), stufe: "jung", erwachsenSeit: null,
        generation: Math.max(a.generation, b.generation) + 1, elterA: a.nr, elterB: b.nr });
      this.junge.push(w);
      this.geboren++;
      return w;
    }

    wirdErwachsen(w) {
      const i = this.junge.indexOf(w);
      if (i < 0 || this.erwachsene.length >= MAX_ERWACHSENE) return false;
      this.junge.splice(i, 1);
      w.stufe = "erwachsen"; w.erwachsenSeit = this.zeit;
      this.erwachsene.push(w);
      return true;
    }

    wandertZu(daten) {
      if (this.erwachsene.length >= MAX_ERWACHSENE) return null;
      const w = daten
        ? this.neuesWesen({ name: daten.name, erbgut: klemme(daten.erbgut), generation: daten.generation, alter: daten.alter,
          paarungen: daten.paarungen, erwachsenSeit: -Infinity, zurueck: true })
        : this.neuesWesen({ erbgut: zufallsErbgut(this.zufall) });
      this.erwachsene.push(w);
      this.zuletztZugewandert = this.zeit;
      return w;
    }

    beende(w, art) {
      if (ENDEN.indexOf(art) < 0) throw new Error("leben.js: unbekanntes Ende " + art);
      if (!w || w.ende !== null) return;
      w.ende = art; w.endeZeit = this.zeit;
      const liste = w.stufe === "jung" ? this.junge : this.erwachsene, i = liste.indexOf(w);
      if (i >= 0) liste.splice(i, 1);
      this.gestorben++;
      if (this.date && (this.date.paar[0] === w || this.date.paar[1] === w)) this.schliesseDate(false);
      this.kuerze();
    }

    schliesseDate(vollendet) {
      const d = this.date;
      if (!d) return;
      if (vollendet) { d.paar[0].paarungen++; d.paar[1].paarungen++; } else this.dateAbbruch = true;
      this.letztesPaar = [d.paar[0].nr, d.paar[1].nr];
      this.date = null;
      this.pause = this.zufall.zwischen(DATE_PAUSE[0], DATE_PAUSE[1]);
    }

    // Zwei für das nächste Date: erst die Reifen ohne das letzte Paar, dann alle Reifen, dann alle.
    waehlePaar() {
      const da = this.erwachsene.filter((w) => !w.gemeldet);
      const reif = da.filter((w) => this.zeit - w.erwachsenSeit >= REIF_NACH);
      const frisch = reif.filter((w) => this.letztesPaar.indexOf(w.nr) < 0);
      const vorrat = frisch.length >= 2 ? frisch : reif.length >= 2 ? reif : da;
      if (vorrat.length < 2) return null;
      const i = Math.floor(this.zufall() * vorrat.length);
      let j = Math.floor(this.zufall() * (vorrat.length - 1));
      if (j >= i) j++;
      return this.zufall() < 0.5 ? [vorrat[i], vorrat[j]] : [vorrat[j], vorrat[i]];
    }

    schritt(dt, lage) {
      const d = (dt > 0 ? (dt < DT_MAX ? dt : DT_MAX) : 0) * this.tempo;
      const erg = { faellig: [], zugewandert: [], dateNeu: false, dateEnde: this.dateAbbruch };
      this.dateAbbruch = false;
      this.zeit += d;
      for (const liste of [this.erwachsene, this.junge]) {
        for (const w of liste) {
          w.alter += d;
          if (!w.gemeldet && w.alter >= w.erbgut.hoechstalter) { w.gemeldet = true; erg.faellig.push(w); }
        }
      }
      if (this.erwachsene.length < MIN_ERWACHSENE && this.zeit - this.zuletztZugewandert >= ZUWANDERN_PAUSE) {
        const w = this.wandertZu();
        if (w) erg.zugewandert.push(w);
      }
      if (this.date) {
        const t = this.date;
        t.rest -= d;
        if (t.rest <= 0) {
          if (lage && lage.gesperrt && t.laenger < DATE_LAENGER) { t.laenger += d; t.rest = 0; }
          else { this.schliesseDate(true); erg.dateEnde = true; }
        }
      } else {
        this.pause -= d;
        if (this.pause <= 0) {
          const paar = this.waehlePaar();
          if (paar) {
            this.date = { paar, rest: this.zufall.zwischen(DATE_DAUER[0], DATE_DAUER[1]), laichtHier: !!(lage && lage.brutFrei), laenger: 0 };
            erg.dateNeu = true;
          }
        }
      }
      return erg;
    }

    sichern() {
      const flach = (w, alsBeendet) => ({ nr: w.nr, name: w.name, erbgut: w.erbgut, generation: w.generation, elterA: w.elterA,
        elterB: w.elterB, geboren: w.geboren, alter: w.alter, stufe: w.stufe, paarungen: w.paarungen, zurueck: !!w.zurueck,
        ende: alsBeendet ? "wanderschaft" : w.ende, endeZeit: alsBeendet ? this.zeit : w.endeZeit });
      return JSON.stringify({ art: "riff-boerse", version: VERSION, zeit: this.zeit, naechsteNr: this.naechsteNr,
        wesen: this.erwachsene.map((w) => flach(w, false)),
        register: { geboren: this.geboren, gestorben: this.gestorben + this.junge.length, hoechsteGeneration: this.hoechsteGeneration,
          eintraege: this.eintraege.map((w) => flach(w, w.ende === null && w.stufe === "jung")) } });
    }

    static laden(text, seed, opt) {
      const l = new Leben(seed, opt);
      let roh = null;
      try { roh = JSON.parse(text); } catch (e) { return l; }
      if (!roh || typeof roh !== "object" || roh.art !== "riff-boerse" || roh.version !== VERSION || !Array.isArray(roh.wesen)) return l;
      const nummern = new Set(), lebende = [];
      for (const x of roh.wesen) {
        if (lebende.length >= MAX_ERWACHSENE) break;
        const w = wesenAus(x);
        if (!w || nummern.has(w.nr)) continue;
        w.ende = null; w.endeZeit = null; w.stufe = "erwachsen"; w.erwachsenSeit = -Infinity; w.gemeldet = false;
        nummern.add(w.nr); lebende.push(w);
      }
      if (!lebende.length) return l;
      const reg = roh.register && typeof roh.register === "object" ? roh.register : {};
      const eintraege = [];
      for (const x of Array.isArray(reg.eintraege) ? reg.eintraege : []) {
        if (eintraege.length >= MAX_EINTRAEGE) break;
        const w = wesenAus(x);
        if (!w || w.ende === null || nummern.has(w.nr)) continue;
        nummern.add(w.nr); eintraege.push(w);
      }
      const alle = lebende.concat(eintraege).sort((a, b) => b.nr - a.nr);
      let hoechste = 0;
      for (const w of alle) hoechste = Math.max(hoechste, w.nr);
      l.zeit = zahl(roh.zeit, 0, 1e12, 0);
      l.naechsteNr = Math.max(hoechste + 1, Math.floor(zahl(roh.naechsteNr, 1, 1e12, 1)));
      l.erwachsene = lebende; l.junge = []; l.eintraege = alle;
      l.namen = new Set(alle.map((w) => w.name));
      l.geboren = Math.floor(zahl(reg.geboren, 0, 1e9, 0));
      l.gestorben = Math.floor(zahl(reg.gestorben, 0, 1e9, eintraege.length));
      l.hoechsteGeneration = alle.reduce((h, w) => Math.max(h, w.generation), 0);
      l.zuletztZugewandert = -Infinity;
      l.date = null; l.letztesPaar = [];
      return l;
    }

    get register() {
      return { lebend: this.erwachsene.length + this.junge.length, geboren: this.geboren, gestorben: this.gestorben,
        hoechsteGeneration: this.hoechsteGeneration, eintraege: this.eintraege };
    }
  }

  const API = { HINWEIS, GRENZEN, FISCHNAMEN, klemmeErbgut: klemme, zufallsErbgut, mische, zufallsName, Leben, ENDEN, alsDatei, ausDatei };
  if (typeof module !== "undefined" && module.exports) module.exports = API;
  else wurzel.Riff3D = Object.assign(wurzel.Riff3D || {}, API);
})(typeof window !== "undefined" ? window : this);
