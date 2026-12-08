// riff.js – Clownfisch-Riff für Safari auf dem iPad: Logik und Aussehen.
// Übertragen aus ../riff/riff.py (iSH-Fassung). Hier ohne Tempo-Sparmaßnahmen:
// volle Farbschattierung, Bild für Bild über requestAnimationFrame.
// Läuft im Browser (window.Riff) und unter Node (require) für die Tests.
(function (wurzel) {
  "use strict";

  // ANSI-256-Farbnummern wie in der iSH-Fassung, jeweils dunkel → hell
  const SCHWARZ = 16;
  const ORANGE_STUFEN = [94, 130, 166, 202, 208, 214];
  const WEISS_STUFEN = [242, 246, 250, 253, 255, 231];
  const FLOSSE_STUFEN = [94, 130, 166, 172, 208];
  const RAND = 238;          // dunkle Säume an den Streifen, Augenring
  const SAUM = 60;           // violetter Flossensaum
  const ANEMONE_STUFEN = [52, 88, 124, 160, 196, 202, 208, 214];
  const STROEMUNG = 236;     // Strömungsstriche, Schwebeteilchen
  const BODEN = 236;
  const BLASE = 110;
  const TEXT = 245;
  const RAMPE = ".:-=+*o%&#$8B@";   // dünn → dicht
  const POSEN = 12;
  const TAUSCH = { "/": "\\", "\\": "/", "(": ")", ")": "(", "<": ">", ">": "<" };

  // ---------- Hilfen ----------

  function zufallsquelle(seed) {      // mulberry32: gleiche Szene bei gleichem seed
    let a = seed >>> 0;
    const r = () => {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    r.zwischen = (lo, hi) => lo + (hi - lo) * r();
    r.wahl = (liste) => liste[Math.floor(r() * liste.length)];
    return r;
  }

  const stufe = (stufen, w) => stufen[Math.max(0, Math.min(stufen.length - 1, Math.floor(w * stufen.length)))];
  const zeichenFuer = (w) => RAMPE[Math.max(0, Math.min(RAMPE.length - 1, Math.floor(w * RAMPE.length)))];

  function richtungszeichen(dx, dy) {
    if (Math.abs(dx) > 2.2 * Math.abs(dy)) return "-";
    if (Math.abs(dy) > 2.2 * Math.abs(dx)) return "|";
    return dx * dy > 0 ? "/" : "\\";
  }

  function cssFarbe(n) {
    let r, g, b;
    if (n < 16) {
      const basis = [[0, 0, 0], [128, 0, 0], [0, 128, 0], [128, 128, 0], [0, 0, 128], [128, 0, 128], [0, 128, 128],
        [192, 192, 192], [128, 128, 128], [255, 0, 0], [0, 255, 0], [255, 255, 0], [0, 0, 255], [255, 0, 255],
        [0, 255, 255], [255, 255, 255]];
      [r, g, b] = basis[n];
    } else if (n < 232) {
      const v = [0, 95, 135, 175, 215, 255];
      const k = n - 16;
      r = v[Math.floor(k / 36)]; g = v[Math.floor(k / 6) % 6]; b = v[k % 6];
    } else {
      r = g = b = 8 + 10 * (n - 232);
    }
    return `rgb(${r},${g},${b})`;
  }

  // ---------- Lautstärke ----------

  // RMS eines Blocks (Werte −1..1) auf der dB-Skala: −60 dB → 0, 0 dB → 1.
  // empfindlichkeit > 1 hebt leise Geräusche an (das iPad-Mikrofon regelt selbst).
  function pegelAusSamples(samples, empfindlichkeit = 1) {
    if (!samples.length) return 0;
    let summe = 0;
    for (let i = 0; i < samples.length; i++) summe += samples[i] * samples[i];
    const rms = Math.sqrt(summe / samples.length) * empfindlichkeit;
    if (rms <= 0) return 0;
    const db = 20 * Math.log10(rms);
    return Math.max(0, Math.min(1, (db + 60) / 60));
  }

  const glaetten = (alt, neu) => alt + (neu - alt) * (neu > alt ? 0.6 : 0.15);

  function demoPegel(t) {
    const schlag = Math.pow(Math.max(0, Math.sin(t * Math.PI * 2)), 3);
    const welle = 0.5 + 0.5 * Math.sin(t * 0.4);
    return Math.max(0, Math.min(1, 0.15 + 0.75 * schlag * welle));
  }

  // ---------- Clownfisch ----------

  function koerperHalbhoehe(u) {
    const t = (u - 0.10) / 0.78;
    if (Math.abs(t) >= 1) return 0;
    const schmal = 0.55 + 0.45 * Math.min(1, (t + 1) / 0.9);
    let hb = 0.64 * Math.sqrt(1 - t * t) * schmal;
    if (u < -0.30) hb = Math.max(hb, 0.15);   // Schwanzstiel
    return hb;
  }

  // Zeichen und Farbe bei (u, v) oder null. u: −1 Schwanz … +1 Maul, v: −1 unten … +1 oben
  function fischZelle(u, v, schlag) {
    const hb = koerperHalbhoehe(u);
    if (hb && Math.abs(v) < hb) {
      const n = v / hb;
      const rand = 1 - Math.pow(Math.max(Math.abs((u - 0.10) / 0.78), Math.abs(n)), 2);
      const licht = 0.20 + 0.40 * (0.5 + 0.5 * n) + 0.45 * Math.min(1, rand * 2.5) - 0.05;
      const auge = Math.pow((u - 0.64) * 2.2, 2) + Math.pow(v - 0.14, 2);
      if (auge < 0.010) return ["@", WEISS_STUFEN[5]];
      if (auge < 0.040) return ["O", RAND];
      for (const [mitte, breite] of [[0.47 + 0.10 * v, 0.07], [-0.02 + 0.07 * (1 - n * n), 0.09], [-0.60, 0.045]]) {
        const abstand = Math.abs(u - mitte);
        if (abstand < breite) return [zeichenFuer(licht), stufe(WEISS_STUFEN, licht)];
        if (abstand < breite + 0.035) return [":", RAND];
      }
      const bu = u - 0.30, bv = v + 0.12;               // Brustflosse
      const winkel = Math.atan2(bv, -bu);
      if (-bu > 0 && -bu < 0.24 && Math.abs(winkel - 0.35 * schlag) < 0.55) {
        return [richtungszeichen(-1, Math.tan(winkel)), stufe(FLOSSE_STUFEN, 0.6 + 0.3 * licht)];
      }
      return [zeichenFuer(licht), stufe(ORANGE_STUFEN, licht)];
    }
    if (u > -1 && u < -0.62) {                           // Schwanzflosse
      const tiefe = (-0.62 - u) / 0.38;
      const vs = v - 0.30 * schlag * tiefe;
      const halb = 0.14 + 0.78 * tiefe;
      if (Math.abs(vs) < halb && !(tiefe > 0.85 && Math.abs(vs) < 0.16)) {
        if (Math.abs(vs) > halb - 0.10 || tiefe > 0.92) return [richtungszeichen(-1, vs / Math.max(0.2, tiefe)), SAUM];
        const licht = 0.85 - 0.45 * tiefe + 0.15 * vs;
        if (Math.trunc(vs * 9) % 2) return [richtungszeichen(-1, vs / Math.max(0.2, tiefe)), stufe(FLOSSE_STUFEN, licht)];
        return [zeichenFuer(licht * 0.8), stufe(ORANGE_STUFEN, licht)];
      }
    }
    if (u > -0.55 && u < 0.38 && v > 0) {                // Rückenflosse
      const oben = hb + 0.42 * Math.pow(Math.sin(Math.PI * (u + 0.55) / 0.93), 0.6);
      if (v >= hb && v < Math.min(1, oben)) {
        if (v > oben - 0.08) return ["/", SAUM];
        const licht = 0.9 - 0.6 * (v - hb) / Math.max(0.05, oben - hb);
        return [u < 0.20 ? "/" : "|", stufe(FLOSSE_STUFEN, licht)];
      }
    }
    if (u > -0.52 && u < 0.36 && v < 0) {                // After- und Bauchflossen
      for (const [anfang, ende, laenge, strich] of [[-0.52, -0.06, 0.34, "\\"], [0.04, 0.36, 0.40, "|"]]) {
        if (u > anfang && u < ende) {
          const unten = hb + laenge * Math.pow(Math.sin(Math.PI * (u - anfang) / (ende - anfang)), 0.6);
          if (-v >= hb && -v < Math.min(1, unten)) {
            if (-v > unten - 0.08) return [strich, SAUM];
            const licht = 0.8 - 0.6 * (-v - hb) / Math.max(0.05, unten - hb);
            return [strich, stufe(FLOSSE_STUFEN, licht)];
          }
        }
      }
    }
    return null;
  }

  // Ein Fischbild: je Zeile Abschnitte [x, zeichen[], farben[]]
  function fischSprite(breite, hoehe, schlag, richtung) {
    const zeilen = [];
    for (let y = 0; y < hoehe; y++) {
      const v = 1 - (y + 0.5) / hoehe * 2;
      let zellen = [];
      for (let x = 0; x < breite; x++) zellen.push(fischZelle((x + 0.5) / breite * 2 - 1, v, schlag));
      if (richtung < 0) zellen = zellen.reverse().map((z) => (z ? [TAUSCH[z[0]] || z[0], z[1]] : null));
      const abschnitte = [];
      for (let x = 0; x < breite;) {
        if (!zellen[x]) { x++; continue; }
        const start = x;
        while (x < breite && zellen[x]) x++;
        abschnitte.push([start, zellen.slice(start, x).map((z) => z[0]), zellen.slice(start, x).map((z) => z[1])]);
      }
      zeilen.push(abschnitte);
    }
    return zeilen;
  }

  function spriteAlsText(sprite, breite) {
    return sprite.map((abschnitte) => {
      const zeile = new Array(breite).fill(" ");
      for (const [x, zs] of abschnitte) zs.forEach((z, i) => { zeile[x + i] = z; });
      return zeile.join("");
    });
  }

  const SPRITES = new Map();
  function fischSprites(breite, hoehe) {
    const schluessel = breite + "x" + hoehe;
    if (!SPRITES.has(schluessel)) {
      const bilder = {};
      for (const r of [1, -1]) {
        bilder[r] = [];
        for (let k = 0; k < POSEN; k++) bilder[r].push(fischSprite(breite, hoehe, Math.sin(2 * Math.PI * k / POSEN), r));
      }
      SPRITES.set(schluessel, bilder);
    }
    return SPRITES.get(schluessel);
  }

  // ---------- Szene ----------

  class Fisch {
    constructor(breite, hoehe, heimatX, richtung, phase, tiefe) {
      Object.assign(this, { breite, hoehe, heimatX, richtung, phase, tiefe });
      this.sprites = fischSprites(breite, hoehe);
      this.x = 0; this.y = 0; this.mitteY = 0;
      this.vx = 0; this.vy = 0;
      this.ziel = null; this.zielZeit = 0;
      this.sprint = 0;
    }
  }

  class Szene {
    constructor(breite, hoehe, seed = 7) {
      this.breite = breite; this.hoehe = hoehe;
      this.zufall = zufallsquelle(seed);
      this.pegel = 0; this.t = 0; this.mittel = 0; this.schlag = 0; this.roh = 0;
      this.blasen = [];
      this.quelle = "";
      this.boden = Math.max(1, hoehe - 3);
      this.anemonenHoehe = Math.max(3, Math.min(16, Math.floor(hoehe * 0.32)));
      const anzahl = Math.max(2, Math.floor(breite / 28));
      this.anemonen = [];
      for (let i = 0; i < anzahl; i++) this.anemonen.push({ x: (i + 0.5) * breite / anzahl, phase: this.zufall.zwischen(0, 6) });
      this.tentakel = Math.floor(breite / anzahl) >= 22 ? 5 : 3;
      this.laengen = this.anemonen.map(() => Array.from({ length: this.tentakel }, () => this.zufall.zwischen(0.55, 1.0)));
      this.staub = [];
      for (let i = 0; i < Math.max(4, Math.floor(breite * hoehe / 120)); i++) {
        this.staub.push([this.zufall.zwischen(0, breite), this.zufall.zwischen(0, this.boden), this.zufall.wahl([".", "'", "+", "*"])]);
      }
      this.hintergrund();
      this.fische = [];
      [[0.50, 0.0], [0.34, 0.8]].forEach(([anteil, tiefe], i) => {
        const [fb, fh] = this.fischmass(anteil);
        const a = this.anemonen[(i * (anzahl - 1)) % anzahl];
        const f = new Fisch(fb, fh, a.x, i % 2 === 0 ? 1 : -1, this.zufall.zwischen(0, 6), tiefe);
        f.x = Math.min(Math.max(0, a.x - fb / 2), this.maxX(f));
        f.y = f.mitteY = this.ruheY(f);
        this.fische.push(f);
      });
    }

    hintergrund() {
      const b = this.breite, h = this.hoehe;
      this.fixZ = []; this.fixF = [];
      for (let y = 0; y < h; y++) {
        const z = new Array(b).fill(" "), f = new Array(b).fill(STROEMUNG);
        if (y < this.boden) {
          for (let x = 0; x < b; x++) if ((x + 2 * y) % 11 === 0 && this.zufall() < 0.35) z[x] = "/";
        } else if (y < h - 1) {
          for (let x = 0; x < b; x++) { z[x] = (x + y) % 2 === 0 ? ":" : "."; f[x] = BODEN; }
        }
        this.fixZ.push(z); this.fixF.push(f);
      }
    }

    fischmass(anteil) {
      const fb = Math.max(12, Math.min(72, Math.floor(this.breite * anteil)));
      const fh = Math.max(4, Math.round(fb * 0.36));
      return [fb, Math.min(fh, Math.max(2, this.boden - 1))];
    }
    maxX(f) { return Math.max(0, this.breite - f.breite); }
    maxY(f) { return Math.max(0, this.boden - f.hoehe); }
    ruheY(f) {
      const tief = this.boden - f.hoehe - Math.floor(this.anemonenHoehe / 3) + f.tiefe * this.anemonenHoehe * 0.5;
      return Math.min(this.maxY(f), Math.max(0, tief));
    }

    schritt(dt, pegel) {
      // Dynamik: Abstand des neuen Werts zum langsamen Mittel = Schlag (Klatschen, Takt)
      const anstieg = pegel - this.mittel;
      this.mittel += (pegel - this.mittel) * Math.min(1, dt / 1.5);
      this.schlag = Math.max(this.schlag * Math.exp(-dt * 3), Math.min(1, Math.max(0, anstieg - 0.12) * 2.5));
      const knall = this.schlag > 0.5 && this.roh <= pegel - 0.2;
      this.roh = pegel;
      this.pegel = glaetten(this.pegel, pegel);
      const p = this.pegel;
      this.t += dt;
      for (const a of this.anemonen) a.phase += dt * (1.2 + 4 * p + 6 * this.schlag);
      for (const f of this.fische) {
        if (knall) { f.sprint = 1; this.fluchtZiel(f); }
        this.bewegeFisch(f, dt, p);
      }
      this.blasenSchritt(dt, p + this.schlag);
      for (const st of this.staub) st[0] = (st[0] + dt * (0.3 + 1.5 * p)) % this.breite;
    }

    deckung(f, x, y, g) {
      let summe = 0;
      for (const [gx, gy] of [[g.x, g.y]].concat(g.ziel ? [g.ziel] : [])) {
        const breit = Math.min(x + f.breite, gx + g.breite) - Math.max(x, gx);
        const hoch = Math.min(y + f.hoehe, gy + g.hoehe) - Math.max(y, gy);
        if (breit > 0 && hoch > 0) summe += breit * hoch;
      }
      return summe;
    }

    // Neugierig: nach Hause, zu einer anderen Anemone, an den Boden oder irgendwohin.
    neuesZiel(f, p) {
      const gx = this.maxX(f), gy = this.maxY(f), ruhe = this.ruheY(f), z = this.zufall;
      const arten = [["heim", 3 - 2 * p], ["anemone", 1.5 + p], ["frei", 0.5 + 3 * p], ["boden", 0.8]];
      let wahl = z.zwischen(0, arten.reduce((s, a) => s + a[1], 0)), art = arten[0][0];
      for (const [name, gewicht] of arten) { wahl -= gewicht; if (wahl <= 0) { art = name; break; } }
      const vorschlag = () => {
        let mitte, y;
        if (art === "heim") { mitte = f.heimatX + z.zwischen(-12, 12); y = ruhe - z.zwischen(0, 3); }
        else if (art === "anemone") { mitte = z.wahl(this.anemonen).x + z.zwischen(-6, 6); y = ruhe - z.zwischen(0, 4 + ruhe * p); }
        else if (art === "boden") { mitte = z.zwischen(0, this.breite); y = gy; }
        else { mitte = z.zwischen(0, this.breite); y = z.zwischen(0, ruhe); }
        return [Math.min(gx, Math.max(0, mitte - f.breite / 2)), Math.min(gy, Math.max(0, y))];
      };
      let bester = null, besteWertung = Infinity;
      for (let i = 0; i < 6; i++) {
        const [x, y] = vorschlag();
        let deckung = 0;
        for (const g of this.fische) if (g !== f) deckung += this.deckung(f, x, y, g);
        const wertung = 2 * deckung / (f.breite * f.hoehe) - 0.6 * Math.abs(x - f.x) / Math.max(1, gx);
        if (wertung < besteWertung) { bester = [x, y]; besteWertung = wertung; }
      }
      f.ziel = bester;
      f.zielZeit = z.zwischen(1.5, 4.0) * (1.2 - 0.6 * p);
    }

    // Erschrecken: weg auf die andere Seite des Riffs, irgendwo in der Höhe
    fluchtZiel(f) {
      const gx = this.maxX(f), z = this.zufall;
      const x = f.x < gx / 2 ? z.zwischen(gx * 0.6, gx) : z.zwischen(0, gx * 0.4);
      f.ziel = [x, z.zwischen(0, this.maxY(f))];
      f.zielZeit = 2.5;
    }

    bewegeFisch(f, dt, p) {
      f.zielZeit -= dt;
      if (f !== this.fische[0] && f.zielZeit > 0.3 && this.deckung(f, f.x, f.y, this.fische[0]) > 0.4 * f.breite * f.hoehe) {
        f.zielZeit = 0.3;   // der kleine weicht dem großen aus
      }
      if (!f.ziel || f.zielZeit <= 0 || (Math.abs(f.ziel[0] - f.x) < 1.5 && Math.abs(f.ziel[1] - f.mitteY) < 0.8)) {
        this.neuesZiel(f, p);
      }
      f.sprint *= Math.exp(-dt * 1.5);
      const schub = 1 + 2 * f.sprint;   // im Browser ruckelt nichts: kräftiger Sprint
      const tempoX = (3 + 32 * p) * schub, tempoY = (1 + 10 * p) * schub;
      const sollX = Math.max(-tempoX, Math.min(tempoX, (f.ziel[0] - f.x) * 1.5));
      const sollY = Math.max(-tempoY, Math.min(tempoY, (f.ziel[1] - f.mitteY) * 1.5));
      const weich = Math.min(1, dt * (3 + 6 * f.sprint));
      f.vx += (sollX - f.vx) * weich;
      f.vy += (sollY - f.vy) * weich;
      f.x = Math.min(this.maxX(f), Math.max(0, f.x + f.vx * dt));
      f.mitteY = Math.min(this.maxY(f), Math.max(0, f.mitteY + f.vy * dt));
      if (Math.abs(f.vx) > 0.4) f.richtung = f.vx > 0 ? 1 : -1;
      f.phase += dt * (4 + 10 * p + Math.abs(f.vx) * 0.4 + 8 * f.sprint);
      const wippen = (0.6 + 2 * p) * Math.sin(f.phase * 0.5);
      f.y = Math.min(this.maxY(f), Math.max(0, f.mitteY + wippen));
    }

    blasenSchritt(dt, p) {
      if (this.zufall() < p * 6 * dt) {
        const f = this.zufall.wahl(this.fische);
        this.blasen.push([f.x + (f.richtung > 0 ? f.breite : -1), f.y + f.hoehe / 2]);
      }
      for (const bl of this.blasen) { bl[1] -= 3 * dt; bl[0] += this.zufall.zwischen(-0.3, 0.3); }
      this.blasen = this.blasen.filter((bl) => bl[1] >= 0 && bl[0] >= 0 && bl[0] < this.breite);
    }

    tentakel_(n, i) {
      const a = this.anemonen[n];
      const h = Math.max(2, Math.round(this.anemonenHoehe * this.laengen[n][i]));
      const mitte = (this.tentakel - 1) / 2;
      const fussX = a.x + (i - mitte) * 3.0, neigung = (i - mitte) * 0.22, schwung = 1 + 4 * this.pegel;
      const punkte = [];
      for (let j = 0; j <= h; j++) {
        const anteil = j / h;
        punkte.push([fussX + neigung * j + schwung * Math.sin(a.phase + i * 1.1 + j * 0.35) * Math.pow(anteil, 1.5),
          this.boden - 1 - j]);
      }
      return punkte;
    }

    tentakelSpitzen() {
      const spitzen = [];
      this.anemonen.forEach((_, n) => { for (let i = 0; i < this.tentakel; i++) { const p = this.tentakel_(n, i); spitzen.push(p[p.length - 1]); } });
      return spitzen;
    }

    bild() {
      const b = this.breite, h = this.hoehe;
      const zeichen = this.fixZ.map((z) => z.slice()), farben = this.fixF.map((f) => f.slice());
      const setze = (x, y, z, f) => {
        x = Math.round(x); y = Math.round(y);
        if (x >= 0 && x < b && y >= 0 && y < h - 1) { zeichen[y][x] = z; farben[y][x] = f; }
      };
      for (const st of this.staub) setze(st[0], st[1], st[2], STROEMUNG + 2);
      const glut = this.pegel;
      this.anemonen.forEach((a, n) => {
        for (let i = 0; i < this.tentakel; i++) {
          const punkte = this.tentakel_(n, i), letzte = punkte.length - 1;
          let vorher = punkte[0][0];
          punkte.forEach(([x, y], j) => {
            const anteil = j / Math.max(1, letzte);
            const licht = 0.25 + 0.55 * anteil + 0.25 * glut * anteil;
            const f = stufe(ANEMONE_STUFEN, licht), dunkel = stufe(ANEMONE_STUFEN, licht - 0.25);
            if (j === letzte) {
              const z = glut < 0.5 ? "o" : "O", sp = stufe(ANEMONE_STUFEN, licht + 0.2);
              setze(x, y, z, sp); setze(x + 1, y, z, sp);
              return;
            }
            const dx = x - vorher;
            const [links, rechts] = Math.abs(dx) < 0.35 ? ["(", ")"] : dx > 0 ? ["/", "/"] : ["\\", "\\"];
            const fuell = anteil < 0.35 ? "8" : anteil < 0.7 ? "0" : "o";
            setze(x - 1, y, links, dunkel); setze(x, y, fuell, f); setze(x + 1, y, fuell, f); setze(x + 2, y, rechts, dunkel);
            vorher = x;
          });
        }
        const fuss = Math.floor(this.tentakel * 3) + 3;
        for (let dx = -Math.floor(fuss / 2); dx <= Math.floor(fuss / 2); dx++) setze(a.x + dx, this.boden - 1, "#", ANEMONE_STUFEN[1]);
      });
      for (const bl of this.blasen) setze(bl[0], bl[1], bl[1] > 3 ? "o" : ".", BLASE);
      for (const f of this.fische) {
        const pose = ((Math.floor(f.phase * POSEN / (2 * Math.PI)) % POSEN) + POSEN) % POSEN;
        const fx = Math.round(f.x), fy = Math.round(f.y);
        f.sprites[f.richtung][pose].forEach((abschnitte, dy) => {
          const y = fy + dy;
          if (y < 0 || y >= h - 1) return;
          for (const [x0, zs, fs] of abschnitte) {
            for (let i = 0; i < zs.length; i++) {
              const x = fx + x0 + i;
              if (x >= 0 && x < b) { zeichen[y][x] = zs[i]; farben[y][x] = fs[i]; }
            }
          }
        });
      }
      const balken = Math.round(this.pegel * 10);
      const text = (" Lautstärke [" + "#".repeat(balken) + ".".repeat(10 - balken) + "] " + this.quelle).slice(0, b).padEnd(b);
      zeichen[h - 1] = [...text];
      farben[h - 1] = new Array(b).fill(TEXT);
      return { zeichen, farben };
    }
  }

  // Eine Zeile als Läufe [x, text, farbe]; Leerzeichen-Läufe entfallen (schwarzer Grund)
  function zeileInLaeufe(zeichen, farben) {
    const laeufe = [];
    let x = 0;
    while (x < zeichen.length) {
      const f = farben[x];
      const start = x;
      while (x < zeichen.length && farben[x] === f) x++;
      const text = zeichen.slice(start, x).join("");
      if (text.trim()) laeufe.push([start, text, f]);
    }
    return laeufe;
  }

  const API = {
    Szene, zufallsquelle, pegelAusSamples, glaetten, demoPegel, zeileInLaeufe, cssFarbe, spriteAlsText, fischSprites,
    SCHWARZ, ORANGE_STUFEN, WEISS_STUFEN, ANEMONE_STUFEN,
  };
  if (typeof module !== "undefined" && module.exports) module.exports = API;
  else wurzel.Riff = API;
})(typeof window !== "undefined" ? window : this);
