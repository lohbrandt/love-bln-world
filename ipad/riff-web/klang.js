// Klang: macht aus dem FFT-Spektrum Bänder und Dynamik (Bass, Mitte, Höhen, Schlag, Knall, BPM, Stille).
(function (wurzel) {
  "use strict";

  const BAND_TIEF = [40, 100], BAND_BASS = [40, 250], BAND_MITTE = [250, 2000], BAND_HOEHE = [2000, 8000];

  const KNALL_MIN = 0.35, KNALL_FAKTOR = 3, KNALL_FENSTER = 4;
  const SCHLAG_RING = 16;                 // bei ≥ 0.28 s Abstand passen höchstens 15 Schläge in 4 s
  const KLATSCH_ALLE = 20, KLATSCH_BEI = 10.3, KLATSCH_DAUER = 0.06;   // Demo-Klatscher (abseits des Kicks)

  const ergebnis = { tief: 0, bass: 0, mitte: 0, hoehe: 0 };

  function bandMittel(spektrum, sampleRate, fftSize, von, bis) {
    const f = sampleRate / fftSize;
    let i0 = Math.ceil(von / f), i1 = Math.ceil(bis / f);     // Bin i liegt bei i*f; Band [von, bis)
    if (i1 > spektrum.length) i1 = spektrum.length;
    if (i0 >= i1) return 0;
    let s = 0;
    for (let i = i0; i < i1; i++) s += spektrum[i];
    return s / ((i1 - i0) * 255);
  }

  // Mittelwert der Bytes/255 je Band. Liefert ein wiederverwendetes Objekt (kein Anlegen im Bildablauf).
  function baender(spektrum, sampleRate, fftSize) {
    ergebnis.tief = bandMittel(spektrum, sampleRate, fftSize, BAND_TIEF[0], BAND_TIEF[1]);
    ergebnis.bass = bandMittel(spektrum, sampleRate, fftSize, BAND_BASS[0], BAND_BASS[1]);
    ergebnis.mitte = bandMittel(spektrum, sampleRate, fftSize, BAND_MITTE[0], BAND_MITTE[1]);
    ergebnis.hoehe = bandMittel(spektrum, sampleRate, fftSize, BAND_HOEHE[0], BAND_HOEHE[1]);
    return ergebnis;
  }

  // Künstliches Spektrum bei 120 BPM: Kick auf Vierteln, Hi-Hat auf Achteln, Mitte schwillt an,
  // alle 16 s 4 s Pause (t mod 16 >= 12). Läuft durch dieselbe Dynamik wie das Mikrofon.
  // Der Kick ist mäßig (Bass-Fluss ≈ 0.26 < KNALL_MIN), darum erschreckt er die Fische nie.
  // Alle 20 s (bei t mod 20 = 10.3, zwischen zwei Kicks) ein Klatscher: alle Bänder 60 ms lang 255.
  function demoSpektrum(t, aus, sampleRate, fftSize) {
    const tk = t % KLATSCH_ALLE;
    if (tk >= KLATSCH_BEI && tk < KLATSCH_BEI + KLATSCH_DAUER) { aus.fill(255); return aus; }
    const pause = (t % 16) >= 12;
    const kick = 5 + 70 * Math.exp(-8 * (t % 0.5));
    const hat = 160 * Math.exp(-25 * (t % 0.25));
    const mitte = 90 + 70 * Math.sin(t * 0.4);
    const f = sampleRate / fftSize;
    for (let i = 0; i < aus.length; i++) {
      const hz = i * f;
      let w = 0;
      if (hz >= BAND_BASS[0] && hz < BAND_BASS[1]) w = pause ? 5 : kick;
      else if (hz >= BAND_MITTE[0] && hz < BAND_MITTE[1]) w = pause ? 5 : mitte;
      else if (hz >= BAND_HOEHE[0] && hz < BAND_HOEHE[1]) w = pause ? 5 : hat;
      aus[i] = w < 0 ? 0 : w > 255 ? 255 : w;
    }
    return aus;
  }

  // Künstlicher Techno-Track für das Panorama, Zyklus 88 s (läuft durch dieselbe Dynamik wie das Mikrofon):
  //   [0, 24)  Groove 120 BPM   Kick auf Vierteln, Hi-Hat auf Achteln
  //   [24, 40) Aufbau           kein Kick, die Mitten steigen von 90 auf 200, Hi-Hat auf Sechzehnteln
  //   [40, 64) Groove 140 BPM
  //   [64, 80) Aufbau
  //   [80, 88) Stille
  // Der Aufbau dauert 16 s: nach dem Erkennen (rund 4 s) bleibt Zeit zum Sammeln. Kein Klatscher.
  const FESTIVAL = 88;
  function demoFestival(t, aus, sampleRate, fftSize) {
    const u = ((t % FESTIVAL) + FESTIVAL) % FESTIVAL;
    let kick = 0, hat = 0, mitte = 0;
    if (u < 80) {
      const zweiter = u >= 40, v = zweiter ? u - 40 : u, schlag = zweiter ? 60 / 140 : 0.5;
      if (v < 24) {
        kick = 5 + 70 * Math.exp(-8 * (v % schlag));
        hat = 160 * Math.exp(-25 * (v % (schlag / 2)));
        mitte = 90 + 40 * Math.sin(v * 0.4);
      } else {
        kick = 5;
        hat = 160 * Math.exp(-25 * (v % (schlag / 4)));
        mitte = 90 + 110 * (v - 24) / 16;
      }
    }
    const f = sampleRate / fftSize;
    for (let i = 0; i < aus.length; i++) {
      const hz = i * f;
      let w = 0;
      if (hz >= BAND_BASS[0] && hz < BAND_BASS[1]) w = kick;
      else if (hz >= BAND_MITTE[0] && hz < BAND_MITTE[1]) w = mitte;
      else if (hz >= BAND_HOEHE[0] && hz < BAND_HOEHE[1]) w = hat;
      aus[i] = w < 0 ? 0 : w > 255 ? 255 : w;
    }
    return aus;
  }

  const FLUSS_FENSTER = 1 / 60, VERLAUF = 16, EINSATZ = 0.06;   // Bass-Verlauf für den Fluss

  class Dynamik {
    constructor() {
      this.spitze = [0, 0, 0];
      this.glatt = [0, 0, 0];
      this.lautGlatt = 0;
      this.xBassVorher = 0;
      this.verlaufT = new Float64Array(VERLAUF); this.verlaufX = new Float32Array(VERLAUF); this.verlaufKopf = 0;
      this.fm = 0;
      this.tiefSpitze = 0; this.tiefGlatt = 0;
      this.tiefT = new Float64Array(VERLAUF); this.tiefX = new Float32Array(VERLAUF); this.tiefKopf = 0;
      this.tiefFm = 0; this.letzterTief = -1e9;
      this.zeit = 0;
      this.letzterSchlag = -1e9;
      this.letzterKnall = -1e9;
      this.abstaende = new Float32Array(8);     // Ring der letzten Schlagabstände
      this.anzahlAbstaende = 0;
      this.kopf = 0;
      this.sortiert = new Float32Array(8);
      this.stilleZeit = 0;
      this.schlagZeit = new Float32Array(SCHLAG_RING);   // Ring der letzten Schläge: Zeit und Stärke (Bass-Fluss)
      this.schlagStaerke = new Float32Array(SCHLAG_RING);
      this.schlagKopf = 0;
      this.z = { pegel: 0, tief: 0, tiefSchlag: 0, bass: 0, mitte: 0, hoehe: 0, schlag: 0, knall: false, bpm: 0, stille: 0, laut: 0 };
    }

    schritt(dt, roh, empfindlichkeit = 1) {
      const z = this.z;
      this.zeit += dt;
      const aufwaerts = 1 - Math.exp(-dt / 0.03), abwaerts = 1 - Math.exp(-dt / 0.25);
      const abfall = Math.exp(-dt / 8);
      const eingang = [roh.bass, roh.mitte, roh.hoehe];
      let xBass = 0, laut = 0;
      for (let b = 0; b < 3; b++) {
        const e = eingang[b] * empfindlichkeit;
        const x = Math.max(0, Math.min(1, e) - 0.05) / 0.95;
        if (b === 0) xBass = x;
        laut += (b === 0 ? 0.5 : b === 1 ? 0.3 : 0.2) * x;
        const sp = Math.max(x, this.spitze[b] * abfall);
        this.spitze[b] = sp;
        const norm = x / Math.max(sp, 0.25);
        const g = this.glatt[b];
        this.glatt[b] = g + (norm - g) * (norm > g ? aufwaerts : abwaerts);
      }
      z.bass = this.glatt[0]; z.mitte = this.glatt[1]; z.hoehe = this.glatt[2];
      z.pegel = 0.5 * z.bass + 0.3 * z.mitte + 0.2 * z.hoehe;
      // laut: dieselbe Gewichtung, aber vor der Spitzen-Normierung (für die Stimmung: leise Stellen
      // bleiben leise, statt sich binnen ~10 s wieder auf 1 hochzunormieren).
      this.lautGlatt += (laut - this.lautGlatt) * (laut > this.lautGlatt ? aufwaerts : abwaerts);
      z.laut = this.lautGlatt;

      this.tiefSchritt(dt, roh.tief || 0, empfindlichkeit, aufwaerts, abwaerts, abfall);

      // Fluss gegen den Wert von vor FLUSS_FENSTER: bei 120 Bildern/s gleich groß wie bei 60.
      const f = Math.max(0, xBass - this.bassVor(FLUSS_FENSTER));
      this.verlaufT[this.verlaufKopf] = this.zeit; this.verlaufX[this.verlaufKopf] = xBass;
      this.verlaufKopf = (this.verlaufKopf + 1) % VERLAUF;
      this.fm += (f - this.fm) * Math.min(1, dt / 1.0);
      z.knall = false;
      if (f > 2.5 * this.fm + 0.04 && this.zeit - this.letzterSchlag >= 0.28) {
        const abstand = this.zeit - this.letzterSchlag;
        if (abstand >= 0.3 && abstand <= 1.5) {
          this.abstaende[this.kopf] = abstand;
          this.kopf = (this.kopf + 1) % 8;
          if (this.anzahlAbstaende < 8) this.anzahlAbstaende++;
        }
        this.letzterSchlag = this.zeit;
        z.schlag = 1;
        this.knallPruefen(f, z);
        this.schlagZeit[this.schlagKopf] = this.zeit;
        this.schlagStaerke[this.schlagKopf] = f;
        this.schlagKopf = (this.schlagKopf + 1) % SCHLAG_RING;
      } else {
        z.schlag *= Math.exp(-dt * 4);
        // Ein Anstieg über mehrere Bilder (120 Bilder/s) löst den Schlag schon am Anfang aus;
        // bis EINSATZ danach zählt der weiter wachsende Fluss noch zu diesem Schlag.
        if (this.zeit - this.letzterSchlag <= EINSATZ) {
          const letzter = (this.schlagKopf + SCHLAG_RING - 1) % SCHLAG_RING;
          this.schlagStaerke[letzter] = Math.max(this.schlagStaerke[letzter], f);
          this.knallPruefen(f, z, letzter);
        }
      }

      z.bpm = this.anzahlAbstaende < 4 ? 0 : 60 / this.median();
      // Stille erst, wenn auch keine Schläge mehr kommen: leise Stellen mit Bass zählen als Musik.
      this.stilleZeit = z.pegel < 0.06 && this.zeit - this.letzterSchlag > 1.5 ? this.stilleZeit + dt : 0;
      z.stille = this.stilleZeit;
      return z;
    }

    // Bass-Wert vor mindestens `fenster` s (der jüngste solche Eintrag); sonst der älteste vorhandene.
    bassVor(fenster) { return this.wertVor(this.verlaufT, this.verlaufX, fenster); }

    // Tief-Band: normiert und geglättet wie der Bass, eigener Einsatz (tiefSchlag) mit derselben Regel.
    tiefSchritt(dt, roh, empfindlichkeit, aufwaerts, abwaerts, abfall) {
      const z = this.z;
      const x = Math.max(0, Math.min(1, roh * empfindlichkeit) - 0.05) / 0.95;
      const sp = Math.max(x, this.tiefSpitze * abfall);
      this.tiefSpitze = sp;
      const norm = x / Math.max(sp, 0.25);
      this.tiefGlatt += (norm - this.tiefGlatt) * (norm > this.tiefGlatt ? aufwaerts : abwaerts);
      z.tief = this.tiefGlatt;
      const f = Math.max(0, x - this.wertVor(this.tiefT, this.tiefX, FLUSS_FENSTER));
      this.tiefT[this.tiefKopf] = this.zeit; this.tiefX[this.tiefKopf] = x;
      this.tiefKopf = (this.tiefKopf + 1) % VERLAUF;
      this.tiefFm += (f - this.tiefFm) * Math.min(1, dt / 1.0);
      if (f > 2.5 * this.tiefFm + 0.04 && this.zeit - this.letzterTief >= 0.28) {
        this.letzterTief = this.zeit;
        z.tiefSchlag = 1;
      } else z.tiefSchlag *= Math.exp(-dt * 4);
    }

    wertVor(verlaufT, verlaufX, fenster) {
      let bester = 0, besteZeit = -Infinity, aeltester = 0, aeltesteZeit = Infinity;
      for (let i = 0; i < VERLAUF; i++) {
        const t = verlaufT[i];
        if (t <= 0) continue;
        if (t < aeltesteZeit) { aeltesteZeit = t; aeltester = verlaufX[i]; }
        if (this.zeit - t >= fenster - 1e-9 && t > besteZeit) { besteZeit = t; bester = verlaufX[i]; }
      }
      return besteZeit > -Infinity ? bester : aeltester;
    }

    // Knall = Ausreißer: Fluss über KNALL_MIN und über dem Dreifachen der Schläge der letzten 4 s
    // (ohne den laufenden Schlag). Ein gleichmäßiger Kick erreicht das nie, ein Klatscher nach Stille sofort.
    knallPruefen(f, z, ohne = -1) {
      if (f > KNALL_MIN && f > KNALL_FAKTOR * this.schlagMittel(ohne) && this.zeit - this.letzterKnall >= 1.5) {
        z.knall = true; this.letzterKnall = this.zeit;
      }
    }

    // Mittlere Stärke der Schläge in den letzten KNALL_FENSTER Sekunden (0, wenn keiner).
    schlagMittel(ohne = -1) {
      let summe = 0, n = 0;
      for (let i = 0; i < SCHLAG_RING; i++) {
        if (i === ohne) continue;
        const t = this.schlagZeit[i];
        if (t > 0 && this.zeit - t <= KNALL_FENSTER) { summe += this.schlagStaerke[i]; n++; }
      }
      return n ? summe / n : 0;
    }

    median() {
      const n = this.anzahlAbstaende, s = this.sortiert;
      for (let i = 0; i < n; i++) s[i] = this.abstaende[i];
      for (let i = 1; i < n; i++) {             // Einfügesortierung, n <= 8
        const v = s[i]; let j = i - 1;
        while (j >= 0 && s[j] > v) { s[j + 1] = s[j]; j--; }
        s[j + 1] = v;
      }
      return n % 2 ? s[(n - 1) >> 1] : (s[n / 2 - 1] + s[n / 2]) / 2;
    }
  }

  // Pegelregler: stellt die Empfindlichkeit selbst ein, bis laute Stellen bei ZIEL des Rohwerts liegen.
  // Hebt langsam (τ 3 s) und nur bei Musik an (Schlag-Einsatz in den letzten 2 s), senkt schnell (τ 0.5 s).
  // In echter Stille bleibt er stehen, damit kein Rauschen verstärkt wird.
  class Pegelregler {
    constructor(start = 1) {
      this.auto = Number.isFinite(start) ? Math.max(AUTO_MIN, Math.min(AUTO_MAX, start)) : 1;
      this.spitze = 0;
      this.musikRest = 0;
    }

    // roh: Bänder vor der Empfindlichkeit; k: KlangZustand des letzten Bilds (schlag); gibt auto zurück.
    schritt(dt, roh, k) {
      if (!(dt > 0)) return this.auto;
      const x = Math.max(roh.bass || 0, roh.mitte || 0);
      this.spitze = Math.max(x, this.spitze * Math.exp(-dt / 4));
      if (k && k.schlag > 0.99) this.musikRest = 2;
      else this.musikRest = Math.max(0, this.musikRest - dt);
      const wunsch = Math.max(AUTO_MIN, Math.min(AUTO_MAX, ZIEL / Math.max(this.spitze, 1e-3)));
      if (wunsch < this.auto) this.auto += (wunsch - this.auto) * (1 - Math.exp(-dt / 0.5));
      else if (this.musikRest > 0) this.auto += (wunsch - this.auto) * (1 - Math.exp(-dt / 3));
      return this.auto;
    }
  }
  const ZIEL = 0.6, AUTO_MIN = 0.25, AUTO_MAX = 48;

  const API = { baender, demoSpektrum, demoFestival, Dynamik, Pegelregler };
  if (typeof module !== "undefined" && module.exports) module.exports = API;
  else wurzel.Riff3D = Object.assign(wurzel.Riff3D || {}, API);
})(typeof window !== "undefined" ? window : this);
