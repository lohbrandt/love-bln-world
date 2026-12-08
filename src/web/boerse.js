// boerse.js – Fisch-Börse in der Szene: jeder erwachsene Clownfisch aus leben.js bekommt einen Körper und schwimmt.
// Läuft im Browser (window.Riff3D) und unter Node (require) für die Tests.
//
// new Boerse(seed, welt, dichte = 1, opt = { schnell, stand })
//   leben      der Bestand (leben.js); opt.stand = Text aus leben.sichern() → dieselben Fische wie vor dem Neuladen
//   koerper    Map nr → Fisch3D je lebendem Erwachsenen (Länge und Aussehen aus dem Erbgut, Dichte 0.6·dichte)
//   fische     [Fisch3D, Fisch3D]: die zwei Plätze des Paars. verhalten.js und begegnung.js führen diese zwei
//              (Tanz, Kuscheln, Laichen) und lesen ihre Länge aus .groesse. Die Reihe bleibt dasselbe Objekt.
//   platzEin   { tanz: [tanzliebe, tanzliebe], versatz: [(1 − rhythmus)·0.12 Schläge, …] } der zwei Plätze → ein.boerse
//   laichtHier das laufende Date darf laichen (die Brut war bei seinem Beginn leer)
//   orte       Map nr → { spalte, zeile, tiefe } nach berechneOrte(kamera): wo jeder Erwachsene im Raster steht (Kescher)
//   schritt(dt, k, ein)   ein = { taktAn, takt, bpm, knall, brut, gesperrt (das Paar laicht gerade) }
//   zeichne(raster, kamera, t)   alle Erwachsenen außer den zwei Plätzen (die malt die Szene wie bisher)
//   nimm(nr) → { wesen, koerper } | null   Kescher: der Fisch ist fort (Ende „mitgenommen“); die letzten zwei bleiben
//   setzeEin(daten) → wesen | null         Rückkehrer (leben.ausDatei) schwimmt vom Rand herein; null, wenn voll
//   neueDichte(d)
//
// PLATZWECHSEL (Speeddating): Beginnt in leben.js ein Date, zeigen die zwei Plätze auf die Körper des neuen Paars.
//   Kein Fisch bewegt sich dabei: der Körper bleibt, wo er ist, nur wer ihn führt, wechselt (verhalten.js übernimmt
//   die Lage eines neuen Körpers, die bisherigen zwei werden an Ort und Stelle Singles). Ohne Date bleiben die
//   zuletzt Gepaarten auf den Plätzen. Verlässt ein Fisch auf einem Platz das Riff, rückt ein Single nach.
//
// SINGLES: eigener Bewegungskern (wie die Jungfische in brut.js) in einer um 4.5 breiteren Welt: Heimzug um
//   (0, 1.35, 0.1) mit Radius 0.9 + 1.8·mut, Wandern 0.7, Trennung 0.5, Tempo 0.9 + 0.5·mut. Den zwei Plätzen weichen
//   sie aus (Schub innerhalb 0.3·Länge + 0.25). Knall: 2.5 s zur Anemone. Schwanz 1.4 Hz, mit Musik im Gleichtakt.
//   Kommen (zugewandert, zurückgebracht): Start bei ±(X_MAX + 3), der Heimzug holt sie herein.
//   Gehen (Höchstalter, nicht mitten im Date): Ziel ±(X_MAX + 4), Tempo 1.4; bei |x| > X_MAX + 3 Ende „wanderschaft“.
//
// NACHWUCHS (brut.js mit opt.boerse): Wird ein Gelege fertig, mischt die Börse sechs Erbgüter aus dem Paar auf den
//   Plätzen und gibt sie der Brut (setzeErbgut). Schlüpft ein Junges → leben.geburt. brut.reif[i] → wird es erwachsen
//   (höchstens 8), steht an der Stelle des Jungen ein neuer Körper mit skala 0.35/Länge, die in 60 s auf 1 wächst;
//   sonst zieht es aus. Ein Junges, das die Brut verlässt, endet als „wanderschaft“.
//
// ZUFALL: eigene Quelle (Seed + 5011); Yuka würfelt mit Math.random, dafür steht während neuesTier und
//   bewegung.schritt eine zweite eigene Quelle (Seed + 5021). LEISTUNG: ein Körper entsteht nur, wenn ein Fisch
//   dazukommt (erwachsen, zugewandert, zurück, geladen, neue Dichte), nie je Bild; schritt und zeichne legen nichts an.
(function (wurzel) {
  "use strict";

  const R3 = typeof require === "function"
    ? Object.assign({}, require("./raum.js"), require("./raster.js"), require("./bewegung.js"), require("./fisch3d.js"), require("./riff.js"), require("./leben.js"))
    : wurzel.Riff3D;
  const zufallsquelle = R3.zufallsquelle || (wurzel.Riff && wurzel.Riff.zufallsquelle);

  const MAX = 8, DICHTE = 0.6, SCHNELL = 10;
  const HEIM_X = 0, HEIM_Y = 1.35, HEIM_Z = 0.1, HEIM_R = 0.9, HEIM_MUT = 1.8, TEMPO = 0.9, TEMPO_MUT = 0.5, KRAFT = 3, HZ = 1.4;
  const PAAR_R = 0.3, PAAR_PLUS = 0.25, PAAR_SCHUB = 10;
  const SCHRECK_S = 2.5, SCHRECK_TEMPO = 2.4, SCHRECK_KRAFT = 8;
  const WELT_PLUS = 4.5, ZIEL_PLUS = 4, WEG_PLUS = 3, AUSZUG_TEMPO = 1.4, AUSZUG_Y = 1.9;
  const KOEDER_MUT = 0.5, KOEDER_R = 0.25;
  const JUNG_GROSS = 0.35, WACHSEN = 60, VERSATZ = 0.12;
  const TAU_YAW = 0.25, TAU_PITCH = 0.3, ZUG_PHASE = 4, ZWEI_PI = 2 * Math.PI;
  const klemme = (x, lo, hi) => (x < lo ? lo : x > hi ? hi : x);
  const winkel = (a) => Math.atan2(Math.sin(a), Math.cos(a));

  class Boerse {
    constructor(seed, welt, dichte = 1, opt = {}) {
      const o = opt || {}, W = this.welt = welt || R3.RIFF;
      this.seed = seed >>> 0;
      this.tempo = o.schnell ? SCHNELL : 1;
      this.zufall = zufallsquelle(this.seed + 5011);
      this.yuka = zufallsquelle(this.seed + 5021);
      this.leben = typeof o.stand === "string" ? R3.Leben.laden(o.stand, seed, { schnell: !!o.schnell }) : new R3.Leben(seed, { schnell: !!o.schnell });
      this.dichte = dichte;
      this.koerper = new Map();
      this.stand = new Map();          // nr → { wesen, sitz, zieht (0 | ±1), faellig, wachs (0…1), eigen, ort }
      this.orte = new Map();
      this.fische = [null, null];
      this.platz = [null, null];
      this.platzEin = { tanz: [0.5, 0.5], versatz: [0, 0] };
      this.jung = [null, null, null, null, null, null];
      this.jungErbgut = [null, null, null, null, null, null];
      this.eltern = [null, null];
      this.brutZustand = "leer";
      this.schreck = 0; this.seite = 1; this.doppelt = false; this.wartend = false;
      this.xWeg = W.X_MAX + WEG_PLUS; this.xZiel = W.X_MAX + ZIEL_PLUS;
      this.parkX = W.X_MAX + WELT_PLUS; this.parkZ = W.Z_MAX;
      this.ortP = new Float32Array(3); this.ortSx = new Float32Array(1); this.ortSy = new Float32Array(1); this.ortTz = new Float32Array(1);
      this.lage = { brutFrei: false, gesperrt: false };

      const weit = { X_MAX: W.X_MAX + WELT_PLUS, Z_MIN: W.Z_MIN, Z_MAX: W.Z_MAX, Y_MAX: W.Y_MAX, panorama: !!W.panorama };
      const b = this.bewegung = new R3.Bewegung(weit);
      this.ids = []; this.frei = [];
      const orig = Math.random;
      Math.random = this.yuka;
      try {
        for (let i = 0; i < MAX; i++) {
          this.ids.push(b.neuesTier({ x: this.parkX, y: 2, z: this.parkZ, maxTempo: TEMPO, maxKraft: KRAFT, halb: 0.3,
            wander: { radius: 0.6, abstand: 1.2, zittern: 4 } }));
          this.frei.push(MAX - 1 - i);
        }
      } finally { Math.random = orig; }

      while (this.leben.erwachsene.length < 2 && this.leben.wandertZu()) { /* mindestens ein Paar */ }
      const start = this.leben.erwachsene;
      for (let i = 0; i < start.length; i++) {
        const a = ZWEI_PI * i / start.length + 0.4;
        this.nimmAuf(start[i], 1.7 * Math.cos(a), 1.3 + 0.25 * Math.sin(2 * a), 0.3 + 0.9 * Math.sin(a), a + Math.PI / 2);
      }
      this.besetze(start[0], start[1]);
    }

    get laichtHier() { const d = this.leben.date; return !!(d && d.laichtHier); }

    neuerKoerper(w) {
      return new R3.Fisch3D(w.erbgut.laenge, this.seed * 7 + 3000 + w.nr, DICHTE * this.dichte, { erbgut: w.erbgut });
    }

    // Ein Erwachsener bekommt Körper und Sitz im Kern der Singles, an der Lage (x, y, z).
    nimmAuf(w, x, y, z, yaw) {
      const f = this.neuerKoerper(w), sitz = this.frei.pop(), l = f.lage;
      l.x = x; l.y = y; l.z = z; l.yaw = yaw || 0; l.pitch = 0;
      f.schwimm.hz = HZ; f.schwimm.effort = 0.6; f.schwimm.phase = this.zufall.zwischen(0, ZWEI_PI);
      this.koerper.set(w.nr, f);
      this.stand.set(w.nr, { wesen: w, sitz, zieht: 0, faellig: false, wachs: 1, eigen: this.zufall.zwischen(0.85, 1.15),
        ort: { spalte: 0, zeile: 0, tiefe: 0 } });
      this.bewegung.setzeLage(this.ids[sitz], x, y, z);
      return f;
    }

    // Vom Rand herein (zugewandert, zurückgebracht).
    kommHerein(w) {
      const s = this.seite; this.seite = -s;
      return this.nimmAuf(w, s * this.xWeg, this.zufall.zwischen(1.1, 1.8), this.zufall.zwischen(-0.4, 1.4), s > 0 ? Math.PI : 0);
    }

    // Körper und Sitz freigeben (der Fisch ist fort).
    gibFrei(w) {
      const st = this.stand.get(w.nr);
      if (!st) return;
      this.parke(st.sitz);
      this.frei.push(st.sitz);
      this.koerper.delete(w.nr); this.stand.delete(w.nr); this.orte.delete(w.nr);
    }

    parke(sitz) {
      const b = this.bewegung, id = this.ids[sitz];
      for (let q = 0; q < R3.NAMEN.length; q++) b.gewicht(id, R3.NAMEN[q], 0, 0.01);
      b.setzeLage(id, this.parkX, 2, this.parkZ);
    }

    imRiff(w) { const f = this.koerper.get(w.nr); return !!f && Math.abs(f.lage.x) <= this.welt.X_MAX - 0.2; }

    aufPlatz(w) { return w === this.platz[0] ? 0 : w === this.platz[1] ? 1 : -1; }

    // Die zwei Plätze zeigen auf a und b. Wer einen Platz verlässt und noch lebt, schwimmt als Single weiter.
    besetze(a, b) {
      const neu = [a, b];
      for (let i = 0; i < 2; i++) {
        const alt = this.platz[i];
        if (alt && alt !== a && alt !== b && this.stand.has(alt.nr)) {
          const l = this.koerper.get(alt.nr).lage;
          this.bewegung.setzeLage(this.ids[this.stand.get(alt.nr).sitz], l.x, l.y, l.z);
        }
      }
      for (let i = 0; i < 2; i++) {
        const w = neu[i];
        this.platz[i] = w;
        this.fische[i] = this.koerper.get(w.nr);
        this.parke(this.stand.get(w.nr).sitz);
        this.platzEin.tanz[i] = w.erbgut.tanzliebe;
        this.platzEin.versatz[i] = (1 - w.erbgut.rhythmus) * VERSATZ;
      }
    }

    // Platz i braucht einen anderen Fisch (sein Inhaber geht): ein Single, der bleibt; notfalls wandert einer zu.
    // Ein Single, der sofort einen Platz übernehmen kann (im Riff, zieht nicht aus), sonst null.
    ersatz() {
      let w = null;
      for (const x of this.leben.erwachsene) {
        const st = this.stand.get(x.nr);
        if (x !== this.platz[0] && x !== this.platz[1] && st && !st.zieht && !st.faellig) { w = x; break; }
      }
      if (!w) for (const x of this.leben.erwachsene) if (x !== this.platz[0] && x !== this.platz[1] && this.stand.has(x.nr) && !this.stand.get(x.nr).zieht) { w = x; break; }
      return w && this.imRiff(w) ? w : null;
    }

    // Würde entferne(nr) gelingen? Prüft nur, ändert nichts (der Kescher fragt, bevor er die Datei ablegt).
    kannFort(nr) {
      const st = this.stand.get(nr);
      if (!st || st.wesen.ende !== null || this.leben.erwachsene.length <= 2) return false;
      return this.aufPlatz(st.wesen) < 0 || !!this.ersatz() || this.leben.erwachsene.length < MAX;
    }

    ersetze(i) {
      const anderer = this.platz[1 - i];
      let w = this.ersatz();
      if (!w) {                        // niemand da: ein Fremder taucht am Rand des Riffs auf (innerhalb der Welt des Paars)
        w = this.leben.wandertZu();
        if (w) { const s = this.seite; this.seite = -s; this.nimmAuf(w, s * (this.welt.X_MAX - 0.3), 1.5, this.zufall.zwischen(0, 1.2), s > 0 ? Math.PI : 0); }
      }
      if (!w) return false;
      if (i === 0) this.besetze(w, anderer); else this.besetze(anderer, w);
      return true;
    }

    nimm(nr) { return this.entferne(nr, "mitgenommen"); }

    // Ein Erwachsener verlässt das Riff sofort (Kescher, Raubfisch, Angler). null, wenn es ihn nicht gibt, nur noch
    // zwei da sind oder sein Platz im Paar nicht neu besetzt werden kann.
    entferne(nr, art) {
      const st = this.stand.get(nr);
      if (!st || st.wesen.ende !== null || this.leben.erwachsene.length <= 2) return null;
      const w = st.wesen, f = this.koerper.get(nr), i = this.aufPlatz(w);
      if (i >= 0 && !this.ersetze(i)) return null;
      this.leben.beende(w, art);
      this.gibFrei(w);
      return { wesen: w, koerper: f };
    }

    setzeEin(daten) {
      if (!daten) return null;
      const w = this.leben.wandertZu(daten);
      if (!w) return null;
      this.kommHerein(w);
      return w;
    }

    schritt(dt, k, ein) {
      dt = Number.isFinite(dt) ? klemme(dt, 0, 0.1) : 0;
      if (dt <= 0) return this;
      const e = ein || {}, brut = e.brut || null, leben = this.leben, b = this.bewegung;
      this.lage.brutFrei = !!brut && brut.zustand === "leer"; this.lage.gesperrt = !!e.gesperrt;
      const erg = leben.schritt(dt, this.lage);
      for (const w of erg.zugewandert) this.kommHerein(w);
      for (const w of erg.faellig) { const st = this.stand.get(w.nr); if (st) st.faellig = true; }
      // Neues Date: die Plätze wechseln, sobald beide im Riff sind (wer noch vom Rand hereinschwimmt, wird abgewartet –
      // der Kern des Paars kennt nur die Welt bis X_MAX).
      if (erg.dateNeu) this.wartend = true;
      if (this.wartend) {
        const d = leben.date;
        if (!d) this.wartend = false;
        else if (this.imRiff(d.paar[0]) && this.imRiff(d.paar[1])) { this.besetze(d.paar[0], d.paar[1]); this.wartend = false; }
      }

      // Wer gehen muss, bricht auf – nicht mitten im Date; ein Platz bekommt vorher einen anderen.
      const date = leben.date;
      for (const st of this.stand.values()) {
        if (!st.faellig || st.zieht) continue;
        const w = st.wesen;
        if (date && (date.paar[0] === w || date.paar[1] === w)) continue;
        const i = this.aufPlatz(w);
        if (i >= 0 && !this.ersetze(i)) continue;
        const l = this.koerper.get(w.nr).lage;
        st.zieht = l.x >= 0 ? 1 : -1;
      }

      if (brut) this.nachwuchs(brut);
      this.schwimme(dt, k, e);
      return this;
    }

    nachwuchs(brut) {
      const leben = this.leben;
      if (brut.zustand === "gelege" && this.brutZustand !== "gelege") {
        this.eltern[0] = this.platz[0]; this.eltern[1] = this.platz[1];
        for (let i = 0; i < 6; i++) {
          this.jungErbgut[i] = R3.mische(this.eltern[0].erbgut, this.eltern[1].erbgut, this.zufall);
          brut.setzeErbgut(i, this.jungErbgut[i]);
        }
      }
      this.brutZustand = brut.zustand;
      for (let i = 0; i < 6; i++) {
        if (brut.geschluepft[i] && this.eltern[0] && !this.jung[i]) this.jung[i] = leben.geburt(this.eltern[0], this.eltern[1], this.jungErbgut[i]);
        const w = this.jung[i];
        if (!w) continue;
        if (w.ende !== null) { this.jung[i] = null; continue; }
        if (brut.reif[i] && this.frei.length > 0 && leben.wirdErwachsen(w)) {
          const l = brut.fische[i].lage, f = this.nimmAuf(w, l.x, l.y, l.z, l.yaw), st = this.stand.get(w.nr);
          st.wachs = 0; f.skala = JUNG_GROSS / w.erbgut.laenge;
          Object.assign(f.schwimm, brut.fische[i].schwimm);
          brut.entferne(i);
          this.jung[i] = null;
        } else if (!brut.aktiv[i]) { leben.beende(w, "wanderschaft"); this.jung[i] = null; }
      }
    }

    schwimme(dt, k, e) {
      const b = this.bewegung, leben = this.leben, f0 = this.fische[0], f1 = this.fische[1];
      const knall = e.knall === true;
      if (knall) this.schreck = SCHRECK_S; else if (this.schreck > 0) this.schreck -= dt;
      const erschrocken = this.schreck > 0, weit = this.welt.panorama ? 1.6 : 1;

      for (const st of this.stand.values()) {
        const w = st.wesen;
        if (st.wachs < 1) {
          st.wachs = Math.min(1, st.wachs + dt * this.tempo / WACHSEN);
          const klein = JUNG_GROSS / w.erbgut.laenge;
          this.koerper.get(w.nr).skala = st.wachs >= 1 ? 1 : klein + (1 - klein) * st.wachs * st.wachs * (3 - 2 * st.wachs);
        }
        if (w === this.platz[0] || w === this.platz[1]) continue;
        const id = this.ids[st.sitz], l = b.lage(id), mut = w.erbgut.mut;
        if (st.zieht) {
          b.folge(id, "ablauf", st.zieht * this.xZiel, AUSZUG_Y, l.z, 0, 0, 0);
          b.gewicht(id, "ablauf", 2, 0.8); b.gewicht(id, "heim", 0, 0.8); b.gewicht(id, "wander", 0.2, 0.8);
          b.gewicht(id, "trennung", 0, 0.5); b.gewicht(id, "welt", 1, 0.01);
          b.welt(id, true); b.tempo(id, AUSZUG_TEMPO, KRAFT);
        } else if (erschrocken) {
          b.folge(id, "ablauf", 0.25 * Math.cos(2.1 * st.sitz), 0.95 + 0.06 * (st.sitz % 3), 0.2 * Math.sin(2.1 * st.sitz), 0, 0, 0);
          b.gewicht(id, "ablauf", 3, 0.1); b.gewicht(id, "heim", 0, 0.1); b.gewicht(id, "wander", 0, 0.1);
          b.gewicht(id, "trennung", 0.2, 0.1); b.gewicht(id, "welt", 1, 0.01);
          b.welt(id, false); b.tempo(id, SCHRECK_TEMPO, SCHRECK_KRAFT);
        } else {
          // Hängt ein Köder im Wasser (jagd.js), kreisen die Mutigen um den Haken statt um die Anemone
          const kd = e.koeder && mut > KOEDER_MUT ? e.koeder : null;
          if (kd) b.heim(id, kd.x, kd.y, kd.z, KOEDER_R, 0.3, weit);
          else b.heim(id, HEIM_X, HEIM_Y, HEIM_Z, HEIM_R + HEIM_MUT * mut, 0.3, weit);
          b.gewicht(id, "ablauf", 0, 0.3); b.gewicht(id, "heim", 1, 0.5); b.gewicht(id, "wander", 0.7, 0.5);
          b.gewicht(id, "trennung", 0.5, 0.3); b.gewicht(id, "welt", 1, 0.01);
          b.welt(id, true); b.tempo(id, TEMPO + TEMPO_MUT * mut, KRAFT);
          // Dem Paar auf den Plätzen ausweichen (es rechnet in einem anderen Kern)
          for (let p = 0; p < 2; p++) {
            const F = p === 0 ? f0 : f1, E = F.lage, r = PAAR_R * F.groesse + PAAR_PLUS;
            const dx = l.x - E.x, dy = l.y - E.y, dz = l.z - E.z, d = Math.hypot(dx, dy, dz);
            if (d < r && d > 1e-6) { const s = PAAR_SCHUB * (1 - d / r) * dt / d; b.stoss(id, dx * s, dy * s, dz * s); }
          }
        }
      }

      const orig = Math.random;
      Math.random = this.yuka;
      try { b.schritt(dt); } finally { Math.random = orig; }

      // Lage, Blick, Schwanz (im Gleichtakt wie die Jungfische)
      const bpm = +e.bpm || 0;
      if (bpm > 0) { if (bpm <= 90) this.doppelt = true; else if (bpm >= 100) this.doppelt = false; }
      const vielfach = this.doppelt ? 2 : 1, gleich = !!e.taktAn && bpm > 0;
      const zug = gleich ? Math.min(1, ZUG_PHASE * dt) : 0, takt = +e.takt || 0;
      const hzTakt = klemme(vielfach * bpm / 60, 0.6, 3), hoehe = k ? +k.hoehe || 0 : 0;
      const aY = 1 - Math.exp(-dt / TAU_YAW), aP = 1 - Math.exp(-dt / TAU_PITCH);
      let fort = null;
      for (const st of this.stand.values()) {
        const w = st.wesen;
        if (w === this.platz[0] || w === this.platz[1]) continue;
        const f = this.koerper.get(w.nr), L = f.lage, l = b.lage(this.ids[st.sitz]), sw = f.schwimm;
        L.x = l.x; L.y = l.y; L.z = l.z;
        const vh = Math.hypot(l.vx, l.vz), v = Math.hypot(vh, l.vy);
        if (vh > 0.03) L.yaw = winkel(L.yaw + winkel(Math.atan2(-l.vz, l.vx) - L.yaw) * aY);
        L.pitch += (klemme(Math.atan2(l.vy, vh > 0.05 ? vh : 0.05), -0.4, 0.4) - L.pitch) * aP;
        sw.hz += ((gleich ? hzTakt : HZ * st.eigen) - sw.hz) * aY;
        sw.effort += (klemme(0.45 + 0.6 * v, 0.4, 1.6) - sw.effort) * aY;
        sw.phase += ZWEI_PI * sw.hz * dt;
        if (zug > 0) sw.phase += winkel(0.5 * Math.PI + ZWEI_PI * vielfach * takt - sw.phase) * zug;
        if (sw.phase > ZWEI_PI) sw.phase -= ZWEI_PI; else if (sw.phase < 0) sw.phase += ZWEI_PI;
        f.glanz += (0.25 + 0.75 * hoehe - f.glanz) * aY;
        if (st.zieht && Math.abs(L.x) > this.xWeg && !fort) fort = w;      // höchstens einer je Bild verlässt das Riff
      }
      if (fort) { leben.beende(fort, "wanderschaft"); this.gibFrei(fort); }
    }

    zeichne(raster, kamera, t) {
      const f0 = this.fische[0], f1 = this.fische[1];
      for (const f of this.koerper.values()) if (f !== f0 && f !== f1) f.zeichne(raster, kamera, t);
    }

    berechneOrte(kamera) {
      const P = this.ortP;
      for (const st of this.stand.values()) {
        const l = this.koerper.get(st.wesen.nr).lage, o = st.ort;
        P[0] = l.x; P[1] = l.y; P[2] = l.z;
        kamera.projiziere(P, 1, this.ortSx, this.ortSy, this.ortTz);
        o.spalte = this.ortSx[0]; o.zeile = this.ortSy[0]; o.tiefe = this.ortTz[0];
        this.orte.set(st.wesen.nr, o);
      }
      return this.orte;
    }

    neueDichte(d) {
      this.dichte = d;
      for (const st of this.stand.values()) {
        const w = st.wesen, alt = this.koerper.get(w.nr), f = this.neuerKoerper(w);
        Object.assign(f.lage, alt.lage); Object.assign(f.schwimm, alt.schwimm); f.glanz = alt.glanz; f.skala = alt.skala;
        this.koerper.set(w.nr, f);
      }
      for (let i = 0; i < 2; i++) this.fische[i] = this.koerper.get(this.platz[i].nr);
    }
  }

  const API = { Boerse };
  if (typeof module !== "undefined" && module.exports) module.exports = API;
  else wurzel.Riff3D = Object.assign(wurzel.Riff3D || {}, API);
})(typeof window !== "undefined" ? window : this);
