// szene3d.js – Zusammenbau der 3D-Szene: zwei Fische, Anemone, Wasser, Sand, Plankton, Infozeile.
// Läuft im Browser (window.Riff3D) und unter Node (require) für die Tests.
//
// Ablauf je Bild: schritt(dt, klang) rechnet Verhalten, Anemone, Kamera, Wasser und Plankton;
// bild() malt in dieser Reihenfolge: leeren, Wasser (Art HINTEN, ganz hinten), Sandboden, Felsen,
// Korallen, Seesterne, Schmuck, Anemone, Fische, Nachwuchs (Gelege, Jungfische), Seepferdchen, Qualle, Umriss (Fische, Seepferdchen), Blasen,
// Plankton, Infozeile. Außer dem Info-String wird im Bildablauf
// nichts angelegt.
//
// PANORAMA (opt.panorama, mehrere Monitore am Mac): Welt aus weltPanorama (Breite aus dem Raster), stehende Kamera,
// keine Infozeile im gemeinsamen Raster, Festival-Regie (regie.js) in szene.regie / szene.ein.regie. Weitere
// Bewohner als Gruppen (szene.gruppen, je schritt(dt, k, ein), zeichne(raster, kamera, t), neueDichte(d)), gemalt
// nach den Fischen: Fischschwärme (schwarm.js), Quallenzug (quallenzug.js) statt der einzelnen Besuchsqualle,
// Krebse (krebse.js) und Schildkröten (schildkroeten.js). Ihre Zahl und Orte kommen aus besetzung (welt.js).
//
// WELT: x −6…6, z −1.5…2.5. Die Hauptanemone (×0.65, 16 dicke Arme, wiegt als Vortänzerin) steht im Ursprung, dazu fünf kleine bunte Schmuck-Anemonen (szene.schmuck, Art ART_SCHMUCK, gemalt nach den Korallen, vor der Hauptanemone), Felsen und Korallen an
// festen Orten (besetzung in welt.js), auch weit draußen. Die Kamera folgt dem großen Fisch (im Paartanz der Mitte
// zwischen ihm und dem Paar, verhalten.ergebnis.kameraZiel), darum ziehen sie vorbei und die Anemone wandert ins
// Bild und wieder hinaus. Zwei Seepferdchen-Paare (seepferde.js) wohnen an den Korallen (−2.3, 1.4) und (3.5, 1.2)
// und tanzen zur Musik; fünf Seesterne (seestern3d.js) krabbeln auf Sand und Felsen und leuchten im Takt.
//
// NACHWUCHS (brut.js, szene.brut): Die Brut meldet, wann gelaicht werden darf (ein.brut.laichen, .platz, .pflege →
// verhalten.js; .dringend nach 45 s Warten: dann auch mitten im Tanz); das Paar laicht, verhalten.ergebnis.laicht/gelegt gehen zurück an die Brut. Sie hält Gelege und
// Jungfische, gemalt nach den Fischen. Beim Schlüpfen steigt je Jungfisch eine kleine Blase auf.
// opt.laichenSchnell (Zahl, Standard 1) teilt alle Zeiten der Brut (Seite: ?laichen).
//
// FISCH-BÖRSE (opt.boerse, boerse.js, leben.js): statt zwei fester Fische leben bis zu acht erwachsene Clownfische mit
// eigenem Erbgut im Riff. szene.fische sind die zwei Plätze des Paars; die Börse besetzt sie bei jedem Date neu, die
// anderen schwimmen als Singles (gemalt nach den zwei Plätzen). szene.leben = Bestand und Register, szene.koerper =
// Map nr → Fisch3D, szene.orte = Map nr → { spalte, zeile, tiefe } nach bild() (für den Kescher), nimm(nr), setzeEin(daten).
// opt.boerseSchnell: Leben, Dates und Brut zehnmal so schnell; opt.stand: Text aus szene.leben.sichern().
// Gelaicht wird nur im Date. Ohne opt.boerse ist alles wie zuvor.
// ZUHAUSE (opt.zuhause = { fisch, begleiter }, Seite zuhause.html): die Fischdateien vom Stick (wie leben.alsDatei, geprüft
//   mit leben.ausDatei). fisch wird Fisch 0, dem die Kamera folgt (Länge und Aussehen aus dem Erbgut); begleiter (der
//   zweite Fisch vom Stick) wird Fisch 1, ohne ihn ein namenloser kleiner Riff-Fisch. szene.zuhause = { name, generation,
//   begleiter (Name oder null) }. Zu Hause gibt es keinen Nachwuchs (RFC 0001): die Brut meldet nie „laichen“.
//   Ist fisch kein gültiger Fisch, wirft der Konstruktor („kein Fisch vom Stick“). Nicht zusammen mit opt.boerse.
// Stufe 2 (jagd.js, nur mit opt.boerse): alle paar Minuten zieht ein Raubfisch durch oder ein Angler senkt den Haken;
//   gefressen → Ende "raubfisch", geangelt → Ende "angler" (der Körper fährt am Haken mit hinauf). szene.jagd.
//
// SANDBODEN: die Ebene y = 0, x −9…9, z −2.2 (vorn) bis +3.5 (hinten), nach Tiefe dunkler. Felsen sind
// beleuchtete Punkt-Halbellipsoide (Art HINTEN, Sandfarbe), Korallen verzweigte Striche (Art HINTEN,
// Band koralle oder plankton). Alle Weltpunkte werden einmal berechnet; projiziert wird je Bild.
//
// BLASEN: bei verhalten.ergebnis.blasen[i] > 0 steigen 1…3 Blasen am Maul von Fisch i auf (Ringpuffer
// BLASEN_MAX, Leben 1…2 s, 0.6 Einheiten/s, seitliches Pendeln). Zeichen o, im letzten Drittel ".".
// Die Infozeile endet mit dem Takt T1…T4 (- ohne Taktraster).
(function (wurzel) {
  "use strict";

  const R3 = typeof require === "function"
    ? Object.assign({}, require("./raum.js"), require("./raster.js"), require("./fisch3d.js"),
      require("./anemone3d.js"), require("./qualle3d.js"), require("./verhalten.js"), require("./seepferde.js"),
      require("./seestern3d.js"), require("./welt.js"), require("./regie.js"), require("./schwarm.js"), require("./quallenzug.js"), require("./krebse.js"), require("./schildkroeten.js"), require("./brut.js"), require("./boerse.js"), require("./jagd.js"), require("./leben.js"), { zufallsquelle: require("./riff.js").zufallsquelle })
    : Object.assign({}, wurzel.Riff3D, { zufallsquelle: (wurzel.Riff3D && wurzel.Riff3D.zufallsquelle) || wurzel.Riff.zufallsquelle });

  const DT_MAX = 0.1;
  // Die träge Tiefenfolge lässt den Fisch bei frontalen Zielen nahe an der Kamera vorbeiziehen; der Seitenversatz
  // wächst dann mit der Perspektive. Darum eilt der Blick dreifach voraus (Kamera: 0.15 s · 3), sonst läuft die Fischmitte aus dem Bild.
  const VORHALT_FAKTOR = 3;
  const SZENE_ZOOM = 0.8;                         // etwas weiter weg: Fische nicht so nah, mehr Riff im Bild
  const GROSS = 1.5, KLEIN = 0.9;                 // Fischgrößen (Welteinheiten Körperlänge)
  const SAND_VORN = -2.2, SAND_HINTEN = 3.5, SAND_X = 9, SAND_DICHTE = 110;   // Punkte je Welteinheit² (vorn)
  const ANEMONE_SKALA = 0.65, ANEMONE_ARME = 16;
  const FELS_ZEICHEN = ",.:;=+o";                // Stein ist ruhig: Punkte, oben heller und dichter
  const PLANKTON_MAX = 320, PLANKTON_PANORAMA = 8;   // im Panorama bis zum 8-Fachen (mehr Fläche)
  const BLICK_HOEHE = 0.75;                           // Blickhöhe der stehenden Kamera (wie START_KY in raum.js)
  const BLASEN_MAX = 48, BLASE_STEIGEN = 0.6, BLASE_GROSS_STEIGEN = 0.45;
  const FLAECHE_REF = 142 * 59;
  const WASSER_TIEFE = 100;                       // Wasserstriche liegen hinter allem
  const GL = (c) => R3.GLYPHEN.indexOf(c);
  const G_WAAG = GL("-"), G_WELLE = GL("~"), G_PUNKT = GL("."), G_KOMMA = GL(","), G_DOPPEL = GL(":"), G_STERN = GL("*"), G_BLASE = GL("o"), G_GROSS = GL("O");

  const zwei = (v) => {
    const n = Math.round((v > 0 ? (v < 1 ? v : 1) : 0) * 100);
    return n > 99 ? "99" : n < 10 ? "0" + n : "" + n;
  };

  class Szene3D {
    // opt.panorama: stehende Kamera, Welt so breit wie das Raster (welt.js), große Besetzung.
    // opt.monitore: [{ x0, x1 }] in Welteinheiten – welches Stück Welt jedes Fenster zeigt (für das Sammeln).
    constructor(spalten, zeilen, seed = 7, opt = {}) {
      this.spalten = Math.max(1, spalten | 0);
      this.zeilen = Math.max(1, zeilen | 0);
      this.seed = seed;
      this.quelle = "Demo";
      this.licht = 0.55;
      this.glut = 0.3;
      this.info = "";
      this.zeit = 0;
      this.hoehe = 0;
      this.mitte = 0;
      this.takt = 0;
      this._dichte = 1;
      this.zufall = R3.zufallsquelle(seed + 101);
      this.raster = new R3.Raster(this.spalten, this.zeilen);
      this.panorama = !!opt.panorama;
      this.welt = this.panorama ? R3.weltPanorama(this.spalten, this.zeilen) : R3.weltEinzel();
      if (this.panorama) {
        this.kamera = new R3.Kamera(this.spalten, this.zeilen, { zellenJeEinheit: R3.ZELLEN_JE_EINHEIT });
        this.kamera.stehe(0, BLICK_HOEHE, 0);
      } else this.kamera = new R3.Kamera(this.spalten, this.zeilen);
      this.besetzung = R3.besetzung(this.welt, seed);
      const B = this.besetzung;
      this.verhalten = new R3.Verhalten(seed, this.welt);
      this.anemone = new R3.Anemone3D(seed, ANEMONE_ARME, 12, ANEMONE_SKALA, { art: "wiegen", dicke: 1 });
      const sz = R3.zufallsquelle(seed + 77);
      this.schmuck = B.schmuck.map((e, i) => new R3.Anemone3D(seed + 40 + i, 10, 7, e.skala, {
        art: "wiegen", dicke: 0.55, x: e.x, z: e.z, palette: e.palette, zeichenArt: R3.ART_SCHMUCK,
        phase: sz.zwischen(0, 6.283), ausschlag: sz.zwischen(0.8, 1.2),
      }));
      this.felsen = B.felsen;
      this.korallen = B.korallen;
      // Fisch-Börse (opt.boerse): Einzelwesen mit Erbgut; die zwei Plätze des Paars wechseln ihre Bewohner (boerse.js)
      this.boerse = opt.boerse ? new R3.Boerse(seed, this.welt, 1, { schnell: !!opt.boerseSchnell, stand: opt.stand }) : null;
      if (this.boerse) { this.leben = this.boerse.leben; this.koerper = this.boerse.koerper; this.orte = this.boerse.orte; }
      this.zuhause = null;
      this.zuhauseErbgut = [null, null];
      if (opt.zuhause && !this.boerse) {
        const z = opt.zuhause, f = R3.ausDatei(z.fisch), b = z.begleiter ? R3.ausDatei(z.begleiter) : null;
        if (!f) throw new Error("kein Fisch vom Stick");
        this.zuhause = { name: f.name, generation: f.generation, begleiter: b ? b.name : null };
        this.zuhauseErbgut = [f.erbgut, b ? b.erbgut : null];
      }
      this.fische = this.boerse ? this.boerse.fische : [this.festerFisch(0, 1), this.festerFisch(1, 1)];
      this.verhalten.aufstellen(this.fische);
      this.ziel = [0, 0, 0];
      this.antrieb = {
        stroemung: 0, schlag: 0, zusammenziehen: 0, takt: 0, schlaege: 0, taktAn: false, bpm: 0, bass: 0,
        fisch: [{ x: 0, y: 0, z: 0, r: 0, umarmen: 0 }, { x: 0, y: 0, z: 0, r: 0, umarmen: 0 }],
      };
      // Antrieb der Schmuck-Anemonen: gleiche Werte, aber ohne Umarmen (nur die Hauptanemone umarmt)
      this.schmuckAntrieb = Object.assign({}, this.antrieb, {
        fisch: [{ x: 0, y: 0, z: 0, r: 0, umarmen: 0 }, { x: 0, y: 0, z: 0, r: 0, umarmen: 0 }],
      });
      // Einzelbild: eine Qualle als Besuch im Blick der Kamera. Panorama: Quallen kommen als Gruppe.
      this.qualle = this.panorama ? null : new R3.Qualle3D(seed + 303);
      this.boden = R3.bodenAus(B.felsen);
      // Zwei Seepferdchen-Paare: links hinten (−2.3, 1.4) und rechts (3.5, 1.2); seepferde = das erste
      this.seepferdPaare = B.seepferdHeime.map((h, i) => new R3.SeepferdPaar(seed + 500 + 50 * i, B.korallen, 1, h, this.welt));
      this.seepferde = this.seepferdPaare[0];
      this.seesterne = B.seesterne.map((e, i) => new R3.Seestern3D(seed + 600 + i, { x: e.x, z: e.z, palette: e.palette, bereich: e.bereich }));
      this.sternEin = { taktAn: false, takt: 0, schlaege: 0, bpm: 0, schlag: 0, knall: false };
      this.qualleEin = { taktAn: false, takt: 0, schlaege: 0, bpm: 0, musik: false, knall: false, kx: 0, ky: 0, kz: 0, fische: this.schmuckAntrieb.fisch };
      // Eingabe für alle Tiergruppen: Takt, Musik, Knall, dazu Regie und Monitore (Panorama)
      this.ein = this.qualleEin;
      this.ein.regie = null;
      this.ein.monitore = opt.monitore || [{ x0: -this.welt.X_MAX, x1: this.welt.X_MAX }];
      // Nachwuchs: Gelege und Jungfische; ein.brut geht ans Verhalten (im Einzelbild über ein eigenes Objekt)
      this.brut = new R3.Brut(seed + 1100, this.welt, 1, { schnell: opt.laichenSchnell || (this.boerse && opt.boerseSchnell ? 10 : 0), boerse: !!this.boerse });
      this.brutMeldung = { laichen: false, dringend: false, platz: this.brut.platz, pflege: false };
      this.ein.brut = this.brutMeldung;
      this.einzelEin = { brut: this.brutMeldung };
      if (this.boerse) { this.ein.boerse = this.boerse.platzEin; this.einzelEin.boerse = this.boerse.platzEin; }
      this.boerseEin = { taktAn: false, takt: 0, bpm: 0, knall: false, brut: this.brut, gesperrt: false, koeder: null };
      // Stufe 2 der Börse: Raubfisch und Angler (jagd.js). Vorrat für die Liste der Tiere, damit schritt nichts anlegt.
      this.jagd = this.boerse ? new R3.Jagd(seed, this.welt, 1, { schnell: !!opt.boerseSchnell, sichtX: this.sichtX() }) : null;
      this.jagdEin = { erwachsene: [], junge: [], anemone: { x: 0, y: 1.35, z: 0.1 }, knall: false };
      this.jagdE = []; this.jagdJ = [];
      for (let i = 0; i < 8; i++) this.jagdE.push({ nr: 0, lage: null, mut: 0 });
      for (let i = 0; i < 6; i++) this.jagdJ.push({ platz: i, lage: null });
      this.brutEin = { taktAn: false, takt: 0, bpm: 0, knall: false, laicht: 0, gelegt: 0,
        eltern: [this.fische[0].lage, this.fische[1].lage], elternGroesse: [GROSS, KLEIN] };
      this.regie = this.panorama ? new R3.Regie() : null;
      this.regieTakt = { taktAn: false, schlaege: 0, bpm: 0, xMax: this.welt.X_MAX };
      this.gruppen = [];               // weitere Bewohner (Schwärme, Quallen, Krebse, Schildkröten)
      if (this.panorama) {
        B.schwaerme.forEach((sw, i) => this.gruppen.push(new R3.Schwarm(seed + 700 + 31 * i, this.welt, sw)));
        if (B.quallen > 0) this.gruppen.push(new R3.Quallenzug(seed + 800, this.welt, B.quallen));
        if (B.krebse.length) this.gruppen.push(new R3.Krebse(seed + 900, this.welt, B.krebse, this.boden, B.felsen));
        if (B.schildkroeten > 0) this.gruppen.push(new R3.Schildkroeten(seed + 1000, this.welt, B.schildkroeten));
      }
      this.bauWasser();
      this.bauSand();
      this.bauFelsen();
      this.bauKorallen();
      this.bauPlankton();
      this.bauBlasen();
      this.schreibeInfo({ bpm: 0, bass: 0, mitte: 0, hoehe: 0 });
    }

    get dichte() { return this._dichte; }

    // Ändert sich selten: Fische mit neuer Dichte neu anlegen, Lage, Schwimmen und Glanz übernehmen.
    set dichte(d) {
      const v = d >= 0.5 ? (d <= 1 ? d : 1) : 0.5;
      if (v === this._dichte) return;
      this._dichte = v;
      const neu = [];
      if (this.boerse) this.boerse.neueDichte(v);
      if (this.jagd) this.jagd.neueDichte(v);
      else for (let i = 0; i < this.fische.length; i++) {
        const alt = this.fische[i];
        const f = this.festerFisch(i, v);
        Object.assign(f.lage, alt.lage);
        Object.assign(f.schwimm, alt.schwimm);
        f.glanz = alt.glanz;
        neu.push(f);
      }
      if (!this.boerse) this.fische = neu;
      this.brutEin.eltern[0] = this.fische[0].lage; this.brutEin.eltern[1] = this.fische[1].lage;
      this.brut.neueDichte(v);
      for (const p of this.seepferdPaare) p.neueDichte(v);
      for (let i = 0; i < this.gruppen.length; i++) this.gruppen[i].neueDichte(v);
      this.seesterne = this.seesterne.map((alt, i) => {
        const e = this.besetzung.seesterne[i];
        return new R3.Seestern3D(this.seed + 600 + i, { x: e.x, z: e.z, palette: e.palette, bereich: e.bereich, dichte: v }).uebernehme(alt);
      });
    }

    // Fisch i ohne Börse: zu Hause mit Erbgut vom Stick, sonst groß (0) und klein (1) wie bisher.
    festerFisch(i, dichte) {
      const e = this.zuhauseErbgut[i];
      return e ? new R3.Fisch3D(e.laenge, this.seed + 1 + i, dichte, { erbgut: e }) : new R3.Fisch3D(i === 0 ? GROSS : KLEIN, this.seed + 1 + i, dichte);
    }

    bauWasser() {
      const n = Math.max(6, Math.round(this.spalten * this.zeilen / 120));
      this.wx = new Float32Array(n); this.wy = new Float32Array(n);
      this.wv = new Float32Array(n); this.wg = new Uint8Array(n); this.wh = new Float32Array(n);
      const z = this.zufall, oben = Math.max(1, this.zeilen * 0.72);
      for (let i = 0; i < n; i++) {
        this.wx[i] = z() * this.spalten;
        this.wy[i] = z() * oben;
        this.wv[i] = 0.5 + z();
        this.wg[i] = z() < 0.6 ? G_WAAG : G_WELLE;
        this.wh[i] = 0.25 + 0.5 * z();
      }
      this.wasserOben = oben;
    }

    // Sand: Dichte nach hinten fallend (die Perspektive staucht ohnehin), Farbe nach Tiefe dunkler.
    bauSand() {
      const z = this.zufall, tiefe = SAND_HINTEN - SAND_VORN;
      const sandX = this.panorama ? this.welt.X_MAX + 3 : SAND_X;
      const n = Math.round(SAND_DICHTE * 2 * sandX * tiefe * 0.45);
      this.sandN = n;
      this.sandP = new Float32Array(n * 3);
      this.sandSx = new Float32Array(n); this.sandSy = new Float32Array(n); this.sandTz = new Float32Array(n);
      this.sandGlyph = new Uint8Array(n); this.sandFarbe = new Uint8Array(n);
      for (let i = 0; i < n; i++) {
        const t = (i + z()) / n;
        const zw = SAND_VORN + tiefe * Math.pow(t, 1.8);       // vorn dichter
        this.sandP[i * 3] = (z() * 2 - 1) * sandX;
        this.sandP[i * 3 + 1] = 0;
        this.sandP[i * 3 + 2] = zw;
        const tief = (zw - SAND_VORN) / tiefe;
        const r = z();
        this.sandGlyph[i] = r < 0.5 ? G_PUNKT : r < 0.8 ? G_KOMMA : G_DOPPEL;
        this.sandFarbe[i] = R3.farbe("sand", 0.95 - 0.75 * tief - 0.15 * z());
      }
    }

    // Felsen: obere Hälfte eines Ellipsoids als Punkte mit festem Licht (Zeichen und Farbe stehen fest).
    bauFelsen() {
      const z = this.zufall, L = R3.LICHT;
      let n = 0;
      const ringe = 12, sektoren = (f) => Math.round(170 * f.a);
      for (const f of this.felsen) n += ringe * sektoren(f);
      this.felsN = n;
      this.felsP = new Float32Array(n * 3);
      this.felsSx = new Float32Array(n); this.felsSy = new Float32Array(n); this.felsTz = new Float32Array(n);
      this.felsGlyph = new Uint8Array(n); this.felsFarbe = new Uint8Array(n);
      let k = 0;
      for (const f of this.felsen) {
        const m = sektoren(f);
        for (let r = 0; r < ringe; r++) {
          const b = (r + 0.5) / ringe * (Math.PI / 2), versatz = z();
          for (let q = 0; q < m; q++) {
            const l = (q + versatz) / m * 2 * Math.PI;
            const cx = Math.cos(b) * Math.cos(l), cz = Math.cos(b) * Math.sin(l), cy = Math.sin(b);
            const buckel = 1 + 0.08 * Math.sin(3 * l + f.x) * Math.cos(2 * b);   // nicht ganz glatt
            this.felsP[k * 3] = f.x + f.a * cx * buckel;
            this.felsP[k * 3 + 1] = f.b * cy * buckel;
            this.felsP[k * 3 + 2] = f.z + f.c * cz * buckel;
            const nx = cx / f.a, ny = cy / f.b, nz = cz / f.c, nl = Math.hypot(nx, ny, nz);
            const licht = Math.max(0, (nx * L[0] + ny * L[1] + nz * L[2]) / nl);
            const gi = Math.min(FELS_ZEICHEN.length - 1, Math.floor((0.15 + 0.85 * licht) * FELS_ZEICHEN.length));
            this.felsGlyph[k] = GL(FELS_ZEICHEN[gi]);
            const fern = Math.max(0, Math.min(1, (f.z + 1) / 4));
            this.felsFarbe[k] = R3.farbe("sand", 0.3 + 0.7 * licht - 0.25 * fern);
            k++;
          }
        }
      }
    }

    // Korallen: verzweigte Striche (3 Ebenen), als Segmente mit Anfang und Ende in einem Array.
    bauKorallen() {
      const seg = [];                       // nur beim Aufbau: [x0,y0,z0,x1,y1,z1,ebene,korallenIndex]
      this.korallen.forEach((c, ci) => {
        const z = R3.zufallsquelle(c.seed);
        const ast = (x, y, zz, dx, dy, dz, len, ebene) => {
          const x1 = x + dx * len, y1 = y + dy * len, z1 = zz + dz * len;
          seg.push([x, y, zz, x1, y1, z1, ebene, ci]);
          if (ebene >= 3) return;
          const kinder = ebene === 0 ? 3 : 2;
          for (let k = 0; k < kinder; k++) {
            const w = z.zwischen(0, 2 * Math.PI), neig = z.zwischen(0.35, 0.8);
            let ndx = dx + Math.cos(w) * neig, ndy = dy, ndz = dz + Math.sin(w) * neig * 0.6;
            const nl = Math.hypot(ndx, ndy, ndz);
            ast(x1, y1, z1, ndx / nl, ndy / nl, ndz / nl, len * z.zwischen(0.55, 0.75), ebene + 1);
          }
        };
        ast(c.x, 0, c.z, 0, 1, 0, c.h * 0.4, 0);
      });
      const n = seg.length;
      this.korN = n;
      this.korP = new Float32Array(n * 6);
      this.korSx = new Float32Array(2 * n); this.korSy = new Float32Array(2 * n); this.korTz = new Float32Array(2 * n);
      this.korBreit = new Uint8Array(n); this.korFarbe = new Uint8Array(n);
      for (let i = 0; i < n; i++) {
        const s = seg[i], c = this.korallen[s[7]];
        for (let k = 0; k < 6; k++) this.korP[i * 6 + k] = s[k];
        this.korBreit[i] = s[6] === 0 ? 2 : 1;
        const fern = Math.max(0, Math.min(1, (c.z + 1) / 4));
        this.korFarbe[i] = R3.farbe(c.band, 0.45 + 0.15 * s[6] - 0.3 * fern);
      }
    }

    bauPlankton() {
      const flaeche = this.spalten * this.zeilen / FLAECHE_REF;
      const max = this.planktonMax = this.panorama ? Math.round(PLANKTON_MAX * Math.max(1, Math.min(PLANKTON_PANORAMA, flaeche))) : PLANKTON_MAX;
      this.px = new Float32Array(max); this.py = new Float32Array(max);
      this.pv = new Float32Array(max); this.pz = new Float32Array(max);
      this.pp = new Float32Array(max);
      const z = this.zufall;
      for (let i = 0; i < this.planktonMax; i++) {
        this.px[i] = z() * this.spalten;
        this.py[i] = z() * this.zeilen;
        this.pv[i] = 0.3 + 0.9 * z();
        this.pz[i] = -1 + 3 * z();
        this.pp[i] = z() * 6.283;
      }
      this.planktonFaktor = max / PLANKTON_MAX * Math.max(4 / 320, Math.min(1, flaeche));
    }

    bauBlasen() {
      this.bP = new Float32Array(3 * BLASEN_MAX);
      this.bSx = new Float32Array(BLASEN_MAX); this.bSy = new Float32Array(BLASEN_MAX); this.bTz = new Float32Array(BLASEN_MAX);
      this.bAlter = new Float32Array(BLASEN_MAX); this.bLeben = new Float32Array(BLASEN_MAX);
      this.bPhase = new Float32Array(BLASEN_MAX);
      this.bGross = new Uint8Array(BLASEN_MAX);
      this.bx = this.bP; this.by = this.bP; this.bz = this.bP;
      this.bAlter.fill(1); this.bLeben.fill(0);     // alle tot
      this.bNaechste = 0;
      this.blasenAnzahl = 0;
    }

    // Eine Blase am Maul von Fisch f (Nase bei +0.5·groesse in Blickrichtung)
    neueBlase(f, gross) {
      const l = f.lage, z = this.zufall, g = f.groesse;
      const cp = Math.cos(l.pitch || 0), yaw = l.yaw || 0, i = this.bNaechste;
      this.bNaechste = (i + 1) % BLASEN_MAX;
      this.bP[i * 3] = l.x + Math.cos(yaw) * cp * 0.5 * g + z.zwischen(-0.05, 0.05);
      this.bP[i * 3 + 1] = l.y + Math.sin(l.pitch || 0) * 0.5 * g + z.zwischen(-0.03, 0.03);
      this.bP[i * 3 + 2] = l.z - Math.sin(yaw) * cp * 0.5 * g + z.zwischen(-0.05, 0.05);
      this.bAlter[i] = 0;
      this.bGross[i] = gross ? 1 : 0;
      this.bLeben[i] = gross ? z.zwischen(2, 3) : z.zwischen(1, 2);
      this.bPhase[i] = z.zwischen(0, 6.283);
    }

    // Große Blase: O (erste zwei Drittel), o, zuletzt .; kleine: o, im letzten Drittel .
    blasenGlyph(i, t) {
      if (this.bGross[i] === 1) return t < 2 / 3 ? G_GROSS : t < 5 / 6 ? G_BLASE : G_PUNKT;
      return t > 2 / 3 ? G_PUNKT : G_BLASE;
    }

    schritt(dt, k) {
      dt = dt > 0 ? (dt < DT_MAX ? dt : DT_MAX) : 0;
      // Panorama: die Regie liest den Track (Takt aus dem letzten Bild) und führt alle Bewohner
      if (this.regie) {
        const vh0 = this.verhalten, rt = this.regieTakt;
        rt.taktAn = vh0.taktAn; rt.schlaege = vh0.schlaege - (vh0.rasterGeplant ? 1 : 0); rt.bpm = vh0.bpm;
        this.ein.regie = this.regie.schritt(dt, k, rt);
      }
      const bm = this.brutMeldung, brut = this.brut;
      // Börse: gelaicht wird nur im Date. Zu Hause nie.
      const darf = !this.zuhause && (!this.boerse || this.boerse.laichtHier);
      bm.laichen = darf && brut.darfLaichen; bm.dringend = darf && brut.dringend; bm.pflege = brut.pflege;
      const erg = this.verhalten.schritt(dt, k, this.fische, this.panorama ? this.ein : this.einzelEin);
      const a = this.antrieb;
      for (let i = 0; i < this.fische.length && i < a.fisch.length; i++) {
        const f = this.fische[i], c = a.fisch[i];
        c.x = f.lage.x; c.y = f.lage.y; c.z = f.lage.z;
        c.r = f.radius() * 0.5;       // Hülle ist für die Arme zu groß; Körperhalbhöhe ≈ 0.24·groesse
        c.umarmen = i === 0 ? erg.umarmen[0] : erg.umarmen[i];
      }
      a.stroemung = erg.stroemung;
      a.schlag = k.schlag || 0;
      a.zusammenziehen = erg.zusammenziehen;
      // Verhalten zählt den nächsten Schlag schon beim Planen (VORLAUF vor dem Schlag), takt springt erst
      // auf dem Schlag: bis dahin den geplanten Schlag nicht mitzählen, sonst springt die Sollphase um π.
      const vh = this.verhalten;
      a.takt = vh.takt; a.schlaege = vh.schlaege - (vh.rasterGeplant ? 1 : 0); a.taktAn = vh.taktAn;
      a.bpm = k.bpm || 0; a.bass = k.bass || 0;
      this.anemone.schritt(dt, a);
      const sa = this.schmuckAntrieb;
      sa.stroemung = a.stroemung; sa.schlag = a.schlag; sa.zusammenziehen = a.zusammenziehen; sa.takt = a.takt;
      sa.schlaege = a.schlaege; sa.taktAn = a.taktAn; sa.bpm = a.bpm; sa.bass = a.bass;
      for (let i = 0; i < sa.fisch.length; i++) {
        const c = a.fisch[i], d = sa.fisch[i];
        d.x = c.x; d.y = c.y; d.z = c.z; d.r = c.r; d.umarmen = 0;
      }
      for (let i = 0; i < this.schmuck.length; i++) this.schmuck[i].schritt(dt, sa);
      const qe = this.qualleEin;
      qe.taktAn = a.taktAn; qe.takt = a.takt; qe.schlaege = a.schlaege; qe.bpm = a.bpm;
      // In flucht und ruhen (nach dem Knall, in Stille) zählt die Wartezeit nicht: kein Besuch im Schreck
      qe.musik = vh.musik && vh.zustand !== "flucht" && vh.zustand !== "ruhen"; qe.knall = !!k.knall;
      // Kamera: dem großen Fisch, im Paartanz der Paarmitte (verhalten.ergebnis.kameraZiel)
      const kz = erg.kameraZiel, ziel = this.ziel;
      ziel[0] = kz[0]; ziel[1] = kz[1]; ziel[2] = kz[2];
      this.kamera.folge(ziel, dt, SZENE_ZOOM * erg.zoom, this.verhalten.v[0] * (1 - this.verhalten.regler.tanz) * VORHALT_FAKTOR);
      // Die Qualle schwebt im Blick der Kamera (die folgt dem großen Fisch durch die ganze Welt)
      qe.kx = this.kamera.kx; qe.ky = this.kamera.ky; qe.kz = this.kamera.kz;
      if (this.qualle) this.qualle.schritt(dt, k, qe);
      const be = this.brutEin;
      be.taktAn = a.taktAn; be.takt = a.takt; be.bpm = a.bpm; be.knall = k.knall === true;
      be.laicht = erg.laicht; be.gelegt = erg.gelegt;
      if (this.boerse) {
        be.eltern[0] = this.fische[0].lage; be.eltern[1] = this.fische[1].lage;
        be.elternGroesse[0] = this.fische[0].groesse; be.elternGroesse[1] = this.fische[1].groesse;
      }
      brut.schritt(dt, k, be);
      if (this.boerse) {
        const bo = this.boerseEin;
        bo.taktAn = a.taktAn; bo.takt = a.takt; bo.bpm = a.bpm; bo.knall = k.knall === true; bo.gesperrt = !!erg.laicht;
        bo.koeder = this.jagd.koeder;
        this.boerse.schritt(dt, k, bo);
        this.jage(dt, k);
      }
      for (let i = 0; i < brut.geschluepft.length; i++) if (brut.geschluepft[i]) this.neueBlase(brut.fische[i], false);
      for (let i = 0; i < this.seepferdPaare.length; i++) this.seepferdPaare[i].schritt(dt, k, qe);
      for (let i = 0; i < this.gruppen.length; i++) this.gruppen[i].schritt(dt, k, qe);
      const se = this.sternEin;
      se.taktAn = a.taktAn; se.takt = a.takt; se.schlaege = a.schlaege; se.bpm = a.bpm; se.schlag = +k.schlag || 0; se.knall = !!k.knall;
      se.regie = this.ein.regie;
      for (let i = 0; i < this.seesterne.length; i++) this.seesterne[i].schritt(dt, se, this.boden);
      // Regie: im Aufbau wird das Wasser dunkler, bei der Rückkehr blitzt es auf
      const rz = this.ein.regie;
      this.licht = rz ? Math.min(1, erg.licht * (1 - 0.35 * rz.spannung) + 0.45 * rz.blitz) : erg.licht;
      this.glut = erg.glut;
      this.zeit += dt;
      this.mitte = k.mitte || 0;
      this.hoehe = k.hoehe || 0;

      // Wasserstriche wandern mit 0.3 + 1.5·mitte Zellen je Sekunde (je Strich ein Faktor)
      const v = (0.3 + 1.5 * this.mitte) * dt, b = this.spalten;
      for (let i = 0; i < this.wx.length; i++) {
        let x = this.wx[i] + v * this.wv[i] * 4;
        if (x >= b) x -= b;
        this.wx[i] = x;
      }
      // Plankton steigt langsam und pendelt
      const h = this.zeilen;
      for (let i = 0; i < this.planktonMax; i++) {
        let y = this.py[i] - this.pv[i] * dt * 1.5;
        if (y < 0) y += h;
        this.py[i] = y;
        let x = this.px[i] + Math.sin(this.zeit * 0.8 + this.pp[i]) * dt * 1.2;
        if (x < 0) x += b; else if (x >= b) x -= b;
        this.px[i] = x;
      }
      // Blasen: neue am Maul, alte steigen und pendeln, tote fallen aus der Zählung
      const bl = erg.blasen;
      for (let i = 0; i < this.fische.length && i < bl.length; i++) {
        for (let q = 0; q < bl[i]; q++) this.neueBlase(this.fische[i], q === 0 && erg.grosseBlase[i] === 1);
      }
      let lebend = 0;
      for (let i = 0; i < BLASEN_MAX; i++) {
        if (this.bAlter[i] >= this.bLeben[i]) continue;
        this.bAlter[i] += dt;
        const gr = this.bGross[i] === 1;
        this.bP[i * 3 + 1] += (gr ? BLASE_GROSS_STEIGEN : BLASE_STEIGEN) * dt;
        this.bP[i * 3] += Math.sin(this.zeit * 4 + this.bPhase[i]) * (gr ? 0.3 : 0.15) * dt;
        if (this.bAlter[i] < this.bLeben[i]) lebend++;
      }
      this.blasenAnzahl = lebend;
      this.takt = erg.takt;
      this.schreibeInfo(k);
    }

    // Halbe sichtbare Breite in Welteinheiten auf Höhe der Fische (für jagd.js), mit der Kamera gemessen.
    sichtX() {
      const P = new Float32Array([0, 1.6, 0.3, 1, 1.6, 0.3]), sx = new Float32Array(2), sy = new Float32Array(2), tz = new Float32Array(2);
      this.kamera.projiziere(P, 2, sx, sy, tz);
      const jeEinheit = Math.abs(sx[1] - sx[0]);
      return jeEinheit > 1 ? this.spalten / 2 / jeEinheit : this.welt.X_MAX;
    }

    // Raubfisch und Angler (jagd.js): anbieten, wer im Bild ist; wen es trifft, der verlässt den Bestand sofort.
    // Die letzten zwei Erwachsenen werden nicht angeboten (und boerse.entferne gäbe sie nicht her).
    jage(dt, k) {
      const bo = this.boerse, leben = this.leben, brut = this.brut, je = this.jagdEin, E = je.erwachsene, Jg = je.junge;
      E.length = 0; Jg.length = 0;
      if (leben.erwachsene.length > 2) {
        const xMax = this.welt.X_MAX;
        for (let i = 0; i < leben.erwachsene.length && E.length < this.jagdE.length; i++) {
          const w = leben.erwachsene[i], f = this.koerper.get(w.nr);
          if (!f || Math.abs(f.lage.x) > xMax) continue;
          const o = this.jagdE[E.length];
          o.nr = w.nr; o.lage = f.lage; o.mut = w.erbgut.mut;
          E.push(o);
        }
      }
      for (let i = 0; i < 6; i++) if (brut.aktiv[i] && bo.jung[i]) { const o = this.jagdJ[i]; o.lage = brut.fische[i].lage; Jg.push(o); }
      je.knall = k.knall === true;
      const erg = this.jagd.schritt(dt, je), g = erg.gefressen;
      if (g && g.art === "jung") {
        const f = brut.fische[g.platz], w = bo.jung[g.platz];
        if (w) leben.beende(w, "raubfisch");
        this.neueBlase(f, true); this.neueBlase(f, false); this.neueBlase(f, false);
        brut.entferne(g.platz);
      } else if (g) {
        const e = bo.entferne(g.nr, "raubfisch");
        if (e) { this.neueBlase(e.koerper, true); this.neueBlase(e.koerper, false); this.neueBlase(e.koerper, false); }
      }
      if (erg.geangelt !== null) {
        const e = bo.entferne(erg.geangelt, "angler");
        if (e) this.jagd.haengeAn(e.koerper);
      }
    }

    // Kescher (Fisch-Börse): der Erwachsene nr verlässt das Riff sofort, drei Blasen bleiben. null, wenn es ihn nicht
    // gibt oder nur noch zwei da sind.
    nimm(nr) {
      const e = this.boerse ? this.boerse.nimm(nr) : null;
      if (!e) return null;
      this.neueBlase(e.koerper, true); this.neueBlase(e.koerper, false); this.neueBlase(e.koerper, false);
      return e.wesen;
    }

    // Ließe sich der Erwachsene nr jetzt fangen? (ändert nichts)
    kannFort(nr) { return this.boerse ? this.boerse.kannFort(nr) : false; }

    // Rückkehrer (leben.ausDatei) schwimmt vom Rand herein; null, wenn das Riff voll ist.
    setzeEin(daten) { return this.boerse ? this.boerse.setzeEin(daten) : null; }

    // Die einzige Zeichenkette je Bild: "<Quelle>  <zustand>  * <bpm|-> B<bass> M<mitte> H<hoehe>"
    schreibeInfo(k) {
      const bpm = k.bpm > 0 ? "" + Math.round(k.bpm) : "-";
      this.info = this.quelle + "  " + (this.verhalten.schmiegt[0] === 1 ? "heim" : this.verhalten.zustand) + "  * " + bpm +
        "  B" + zwei(k.bass) + " M" + zwei(k.mitte) + " H" + zwei(k.hoehe) +
        "  T" + (this.takt >= 1 && this.takt <= 4 ? this.takt : "-");
    }

    bild() {
      const r = this.raster, kam = this.kamera;
      r.leeren();

      // Wasser: hinten, hell/dunkel je Strich
      for (let i = 0; i < this.wx.length; i++) {
        r.setze(this.wx[i], this.wy[i], WASSER_TIEFE, this.wg[i], R3.farbe("wasser", this.wh[i]), R3.ART_HINTEN);
      }

      // Sandboden (die geneigte Kamera zeigt ihn perspektivisch nach hinten)
      kam.projiziere(this.sandP, this.sandN, this.sandSx, this.sandSy, this.sandTz);
      for (let i = 0; i < this.sandN; i++) {
        r.setze(this.sandSx[i], this.sandSy[i], this.sandTz[i], this.sandGlyph[i], this.sandFarbe[i], R3.ART_LEER);
      }

      // Felsen
      kam.projiziere(this.felsP, this.felsN, this.felsSx, this.felsSy, this.felsTz);
      for (let i = 0; i < this.felsN; i++) {
        r.setze(this.felsSx[i], this.felsSy[i], this.felsTz[i], this.felsGlyph[i], this.felsFarbe[i], R3.ART_HINTEN);
      }

      // Korallen: Strich je Segment, Zeichen nach Bildrichtung, Stamm zwei Zellen breit
      kam.projiziere(this.korP, 2 * this.korN, this.korSx, this.korSy, this.korTz);
      for (let i = 0; i < this.korN; i++) {
        const a = 2 * i, b = a + 1;
        const x0 = this.korSx[a], y0 = this.korSy[a], dx = this.korSx[b] - x0, dy = this.korSy[b] - y0;
        if (x0 < -40 || x0 > this.spalten + 40) continue;
        const z0 = this.korTz[a], dz = this.korTz[b] - z0;
        const glyph = R3.strichzeichen(dx, -dy), farbe = this.korFarbe[i], breit = this.korBreit[i] === 2;
        let schritte = Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) * 1.5);
        schritte = schritte < 1 ? 1 : schritte > 60 ? 60 : schritte;
        for (let q = 0; q <= schritte; q++) {
          const f = q / schritte, x = x0 + dx * f, y = y0 + dy * f, zz = z0 + dz * f;
          if (breit) {
            r.setze(x - 0.5, y, zz, glyph, farbe, R3.ART_HINTEN);
            r.setze(x + 0.5, y, zz, glyph, farbe, R3.ART_HINTEN);
          } else r.setze(x, y, zz, glyph, farbe, R3.ART_HINTEN);
        }
      }

      for (let i = 0; i < this.seesterne.length; i++) this.seesterne[i].zeichne(r, kam);
      for (let i = 0; i < this.schmuck.length; i++) this.schmuck[i].zeichne(r, kam, this.glut);
      this.anemone.zeichne(r, kam, this.glut);
      for (let i = 0; i < this.fische.length; i++) this.fische[i].zeichne(r, kam, this.zeit);
      if (this.boerse) this.boerse.zeichne(r, kam, this.zeit);
      if (this.jagd) this.jagd.zeichne(r, kam, this.zeit);
      this.brut.zeichne(r, kam, this.zeit);
      for (let i = 0; i < this.seepferdPaare.length; i++) this.seepferdPaare[i].zeichne(r, kam);
      for (let i = 0; i < this.gruppen.length; i++) this.gruppen[i].zeichne(r, kam, this.zeit);
      if (this.qualle) this.qualle.zeichne(r, kam);
      r.umriss(R3.ART_FISCH, R3.dunkler, this.zufall);
      r.umriss(R3.ART_TIER, R3.dunkler, this.zufall);

      // Blasen: o jung, . im letzten Drittel; 0.3 näher an der Kamera, sonst verdeckt der Fisch sie am Maul
      kam.projiziere(this.bP, BLASEN_MAX, this.bSx, this.bSy, this.bTz);
      const blasenFarbe = R3.farbe("plankton", 0.9);
      for (let i = 0; i < BLASEN_MAX; i++) {
        const a = this.bAlter[i], l = this.bLeben[i];
        if (a >= l) continue;
        r.setze(this.bSx[i], this.bSy[i], this.bTz[i] - 0.3, this.blasenGlyph(i, a / l), blasenFarbe, R3.ART_LEER);
      }

      // Plankton glitzert bei hoher Höhe
      const n = Math.round((80 + 240 * this.hoehe) * this.planktonFaktor);
      const glitzer = this.hoehe > 0.5;
      const hell = R3.farbe("plankton", 0.9), matt = R3.farbe("plankton", 0.35);
      for (let i = 0; i < n; i++) {
        let g = G_PUNKT, f = matt;
        if (glitzer && Math.sin(this.zeit * 9 + this.pp[i] * 7) > 0.7) { g = G_STERN; f = hell; }
        r.setze(this.px[i], this.py[i], this.pz[i], g, f, R3.ART_LEER);
      }

      // Im Panorama gehört die Infozeile nicht ins gemeinsame Bild: der Leiter malt sie in sein Fenster.
      if (!this.panorama) r.text(0, this.zeilen - 1, this.info, R3.FARBEN.text[0]);
      if (this.boerse) this.boerse.berechneOrte(kam);
      return r;
    }
  }

  const API = { Szene3D };
  if (typeof module !== "undefined" && module.exports) module.exports = API;
  else wurzel.Riff3D = Object.assign(wurzel.Riff3D || {}, API);
})(typeof window !== "undefined" ? window : this);
