// begegnung.js – Paar-Ablauf der beiden Clownfische: Kuscheln in ruhigen Stellen.
// Läuft im Browser (window.Riff3D) und unter Node (require) für die Tests.
//
// Rein: liest Stimmung, Zustand, Schlag und Flucht sowie die Lagen der Fische 0 (groß) und 1 (klein)
// und liefert je Fisch Ziel, Zielgeschwindigkeit und Wunsch-Blickrichtung. Die Bewegung selbst
// (Dämpfung, Grenzen, Kuppel) bleibt in verhalten.js.
//
// MODI
//   keine     nichts zu tun; `pause` läuft ab.
//   (Antanzen am Höhepunkt gibt es nicht mehr: es geht im Paartanz auf, siehe tanz.js und verhalten.js.)
//   kuscheln  Start bei ruhiger Stelle aus erkunden/tanzen. Das Ausweichen ist bis zum Ende aus.
//             annaehern  Nasen 0.04 auseinander, gegenüber; ohne Kuss nach der Frist → loesen
//                        (Frist = 2/3·Startabstand der Mitten / 0.8 + 3 s; der kleine legt 2/3 zurück).
//             kuss       0.5…1 s, Nasenabstand pendelt 0…0.05 (Stups).
//             schmiegen  3…6 s: der kleine dreht sich in die Blickrichtung des großen, beide liegen
//                        Flanke an Flanke (Mitten in z um 0.136·(g0+g1) + 0.02 versetzt, Wiegen ±0.02
//                        bei 0.5 Hz; Körper-Halbbreite 0.1165·g, mit Pochen/Seufzer ≈ 1.16× – nie Überlappung),
//                        der große schließt erst auf, wenn beide parallel und seitlich versetzt sind,
//                        dann gleiten sie gemeinsam mit 0.15 Einheiten/s vorwärts.
//             loesen     1.5 s, Mittenabstand auf 1.0 (nie näher heran als schon), danach Pause 15 s.
//             Kippt die Stimmung beim Annähern → loesen; bei kuss/schmiegen erst die Phase zu Ende.
//   laichen   Start, wenn ein.laichen (die Brut ist bereit, siehe brut.js) und Zustand erkunden oder stilles
//             ruhen (ein.still), mit ein.dringend (die Brut wartet schon lange) auch aus tanzen; Vorrang vor dem
//             Kuscheln, dessen Pause zählt hier nicht. Ort: ein.platz { x, y, z, dx, dz } auf dem Sand neben der
//             Anemone; (dx, dz) ist die Richtung der Bahn (ohne Angabe +x), s der Weg entlang der Bahn ab dem Platz.
//             Körpermitten 0.24·g + 0.08 über dem Boden, das Ausweichen ist aus.
//             anflug   der kleine vor den Platz (s = −0.5·g1, Nase am Platz), der große dahinter
//                      (s = 0.3 + 0.5·g0, 0.15 höher, schaut zum Platz); bis beide < 0.35 am Ziel sind, höchstens 8 s.
//             putzen   3…4 s: der kleine pickt (y +0…0.08 bei 1.5 Hz, Nase gesenkt: neig[1] = −0.3), der große steht.
//             legen    die Paarmitte c fährt 3 Bahnen zwischen s = 0.75 und s = −0.55 mit 0.45/s, der kleine bei
//                      c − 0.75, der große bei c + 0.55: beide ziehen mit dem Bauch über den Platz, beide schauen
//                      in Fahrtrichtung (wer vorn ist, führt). c läuft nur, solange ein Fisch < 0.5 an seinem Ziel
//                      ist; gelegt = Weg/3.9 (0…1). Nach 30 s → loesen.
//             loesen   1.5 s auseinander und hinauf (y 1.3 und 1.2), danach keine.
//             gelegt bleibt nach dem Ende stehen (die Brut liest es) und beginnt beim nächsten Start bei 0.
//             Musik (Zustand tanzen) bricht nicht ab.
//   Vorrang: flucht (oder Zustand ruhen/flucht) bricht sofort ab; stilles ruhen (ein.still) bricht das Laichen nicht ab.
//
// TREFFPUNKT
//   Gewichtete Mitte: der große Fisch legt 1/3 des Wegs zurück, der kleine 2/3. Geklemmt auf
//   |x| ≤ 3, y 1.2…2.2 (über der Kuppel der Anemone), z −1…2. Dort treffen sich die Nasen.
//   Nase = lage + 0.5·groesse·(cos yaw, 0, −sin yaw).
//
// `schritt` legt nichts an; alle Puffer entstehen im Konstruktor.
(function (wurzel) {
  "use strict";

  const R3 = typeof require === "function"
    ? { zufallsquelle: require("./riff.js").zufallsquelle }
    : { zufallsquelle: (wurzel.Riff3D && wurzel.Riff3D.zufallsquelle) || wurzel.Riff.zufallsquelle };

  // Treffpunkt
  const TREFF_X = 3, TREFF_Y_MIN = 1.2, TREFF_Y_MAX = 2.2, TREFF_Z_MIN = -1, TREFF_Z_MAX = 2;
  // Kuscheln
  const KUSS_SPALT = 0.04, KUSS_NAH = 0.1, STUPS = 0.05;
  const ANNAEHERN_V = 0.8, ANNAEHERN_PUFFER = 3;   // Frist: 2/3 des Startabstands bei 0.8 Einheiten/s + 3 s
  const KUSS_MIN = 0.5, KUSS_MAX = 1;
  const SCHMIEG_MIN = 3, SCHMIEG_MAX = 6, KONTAKT_JE = 0.136, GLEITEN = 0.15, WIEGEN = 0.02, WIEGEN_HZ = 0.5;
  const PARALLEL = 0.95, SEITE_FERTIG = 0.05, NEBEN = 0.3, SCHMIEG_WARTEN = 6, GLEIT_X = 4.5;
  const LOESEN_ZEIT = 1.5, LOESEN_ABSTAND = 1.0, KUSCHEL_PAUSE = 15;
  // Laichen
  const LAICH_HALB = 0.24, LAICH_UEBER = 0.08, LAICH_NAH = 0.35, ANFLUG_MAX = 8, PUTZ_MIN = 3, PUTZ_MAX = 4;
  const PICK = 0.04, PICK_HZ = 1.5, PICK_NEIG = -0.3, BAHN_A = 0.75, BAHN_B = -0.55, BAHNEN = 3, BAHN_V = 0.45, BAHN_NAH = 0.5;
  const LEGE_S0 = 0.55, LEGE_S1 = -0.75, WARTE_S = 0.3, LEGEN_MAX = 30, LAICH_LOESEN = 1.5;
  const ZWEI_PI = 2 * Math.PI;

  const klemme = (w, lo, hi) => (w < lo ? lo : w > hi ? hi : w);

  class Begegnung {
    constructor(seed) {
      this.zufall = R3.zufallsquelle((seed >>> 0) + 4099);
      this.laichZufall = R3.zufallsquelle((seed >>> 0) + 8191);   // eigene Quelle: das Kuscheln würfelt wie bisher
      this.gelegt = 0;                    // 0…1: Anteil der gelegten Eier (bleibt nach dem Ende stehen)
      this.neig = new Float64Array(2);    // Wunsch-Neigung je Fisch (0 = keine)
      this.px = 0; this.py = 0; this.pz = 0; this.dx = 1; this.dz = 0; this.weg = 0; this.legeUhr = 0;
      this.modus = "keine";
      this.phase = "";
      this.aktiv = false;
      this.ausweichenAus = false;
      this.ziel = new Float64Array(6);    // x, y, z je Fisch
      this.zielV = new Float64Array(6);
      this.yaw = new Float64Array(2);
      this.hatYaw = new Uint8Array(2);
      this.pause = 0;
      // innen
      this.mx = 0; this.my = 0; this.mz = 0;   // Treffpunkt (Nasenmitte)
      this.u = 1;                              // +1: Fisch 0 links von Fisch 1
      this.uhr = 0; this.dauer = 0; this.gesamt = 0; this.abbruch = false; this.frist = 0;
      this.bx = 0; this.by = 0; this.bz = 0; this.blick = 0;
      this.eingereiht = false; this.nebenher = false; this.wiegPhase = 0;
    }

    schritt(dt, ein, fische) {
      if (!(dt > 0) || !fische || fische.length < 2) return this;
      const f0 = fische[0], f1 = fische[1];
      const zustand = ein.zustand, stimmung = ein.stimmung;

      const still = zustand === "ruhen" && ein.still === true;
      const laichStart = ein.laichen === true && !!ein.platz && (zustand === "erkunden" || still || (zustand === "tanzen" && ein.dringend === true));
      const haelt = still && (this.modus === "laichen" || (this.modus === "keine" && laichStart));
      if (ein.flucht || zustand === "flucht" || (zustand === "ruhen" && !haelt)) {
        if (this.modus !== "keine") this.beende(KUSCHEL_PAUSE, fische);
        else this.ruhe(dt, fische);
        return this;
      }

      if (this.modus === "keine" && laichStart && !ein.flucht) {
        this.ruhe(dt, fische);
        this.starteLaichen(ein.platz, f0, f1);
      }
      if (this.modus === "laichen") { this.laichen(dt, f0, f1, fische); return this; }

      if (this.modus === "keine") {
        this.ruhe(dt, fische);
        if (this.pause > 0) return this;
        if (stimmung === "ruhig" && (zustand === "erkunden" || zustand === "tanzen")) this.starteKuscheln(f0, f1);
        else return this;
      }

      this.kuscheln(dt, stimmung, f0, f1, fische);
      return this;
    }

    // ---------- Grundzustand ----------

    ruhe(dt, fische) {
      this.pause = Math.max(0, this.pause - dt);
      for (let i = 0; i < 2; i++) {
        const l = fische[i].lage, j = 3 * i;
        this.ziel[j] = l.x; this.ziel[j + 1] = l.y; this.ziel[j + 2] = l.z;
        this.zielV[j] = this.zielV[j + 1] = this.zielV[j + 2] = 0;
      }
      this.hatYaw[0] = this.hatYaw[1] = 0;
      this.neig[0] = this.neig[1] = 0;
    }

    beende(pause, fische) {
      this.modus = "keine"; this.phase = "";
      this.aktiv = false; this.ausweichenAus = false;
      this.pause = pause;
      this.ruhe(0, fische);
    }

    treffpunkt(f0, f1) {
      const a = f0.lage, b = f1.lage;
      this.mx = klemme(a.x + (b.x - a.x) / 3, -TREFF_X, TREFF_X);
      this.my = klemme(a.y + (b.y - a.y) / 3, TREFF_Y_MIN, TREFF_Y_MAX);
      this.mz = klemme(a.z + (b.z - a.z) / 3, TREFF_Z_MIN, TREFF_Z_MAX);
      this.u = a.x <= b.x ? 1 : -1;
      this.yaw[0] = this.u > 0 ? 0 : Math.PI;
      this.yaw[1] = this.u > 0 ? Math.PI : 0;
      this.hatYaw[0] = this.hatYaw[1] = 1;
    }

    // Nase zu Nase am Treffpunkt, `spalt` zwischen den Nasen.
    gegenueber(f0, f1, spalt) {
      const u = this.u, h = 0.5 * spalt;
      this.ziel[0] = this.mx - u * (h + 0.5 * f0.groesse); this.ziel[1] = this.my; this.ziel[2] = this.mz;
      this.ziel[3] = this.mx + u * (h + 0.5 * f1.groesse); this.ziel[4] = this.my; this.ziel[5] = this.mz;
      for (let j = 0; j < 6; j++) this.zielV[j] = 0;
    }

    // ---------- Laichen ----------

    starteLaichen(platz, f0, f1) {
      this.modus = "laichen"; this.phase = "anflug";
      this.aktiv = true; this.ausweichenAus = true;
      this.px = +platz.x || 0; this.py = +platz.y || 0; this.pz = +platz.z || 0;
      const dx = Number.isFinite(platz.dx) ? platz.dx : 1, dz = Number.isFinite(platz.dz) ? platz.dz : 0, d = Math.hypot(dx, dz);
      this.dx = d > 1e-6 ? dx / d : 1; this.dz = d > 1e-6 ? dz / d : 0;
      this.uhr = 0; this.gelegt = 0; this.weg = 0; this.legeUhr = 0;
      this.dauer = this.laichZufall.zwischen(PUTZ_MIN, PUTZ_MAX);
      this.amPlatz(f0, f1, 0);
    }

    // Ziel von Fisch i auf der Bahn: s entlang (dx, dz) ab dem Platz, `hoch` über der Grundhöhe.
    aufBahn(i, f, sBahn, hoch) {
      const j = 3 * i, z = this.ziel;
      z[j] = this.px + this.dx * sBahn; z[j + 1] = this.py + LAICH_HALB * f.groesse + LAICH_UEBER + hoch; z[j + 2] = this.pz + this.dz * sBahn;
    }

    // Blick entlang der Bahn (vor = in Richtung +s) oder dagegen.
    bahnYaw(vor) { const y = Math.atan2(-this.dz, this.dx); return vor ? y : y + Math.PI; }

    // Der kleine steht vor dem Platz (Nase am Platz, pick: Höhenversatz), der große wartet dahinter und schaut her.
    amPlatz(f0, f1, pick) {
      this.aufBahn(0, f0, WARTE_S + 0.5 * f0.groesse, 0.15);
      this.aufBahn(1, f1, -0.5 * f1.groesse, pick);
      for (let j = 0; j < 6; j++) this.zielV[j] = 0;
      this.yaw[0] = this.bahnYaw(false); this.yaw[1] = this.bahnYaw(true);
    }

    zielAbstand(f, i) {
      const l = f.lage, j = 3 * i;
      return Math.hypot(this.ziel[j] - l.x, this.ziel[j + 1] - l.y, this.ziel[j + 2] - l.z);
    }

    laichen(dt, f0, f1, fische) {
      this.uhr += dt;
      this.neig[0] = this.neig[1] = 0;
      switch (this.phase) {
        case "anflug": {
          this.amPlatz(f0, f1, 0);
          const d0 = this.zielAbstand(f0, 0), d1 = this.zielAbstand(f1, 1);
          this.hatYaw[0] = d0 < 0.6 ? 1 : 0; this.hatYaw[1] = d1 < 0.6 ? 1 : 0;   // unterwegs schaut jeder, wohin er schwimmt
          if ((d0 < LAICH_NAH && d1 < LAICH_NAH) || this.uhr >= ANFLUG_MAX) { this.phase = "putzen"; this.uhr = 0; }
          break;
        }
        case "putzen":
          this.amPlatz(f0, f1, PICK * (1 + Math.sin(ZWEI_PI * PICK_HZ * this.uhr)));   // nie tiefer als die Grundhöhe
          this.zielV[4] = PICK * ZWEI_PI * PICK_HZ * Math.cos(ZWEI_PI * PICK_HZ * this.uhr);
          this.hatYaw[0] = this.hatYaw[1] = 1;
          this.neig[1] = PICK_NEIG;
          if (this.uhr >= this.dauer) { this.phase = "legen"; this.uhr = 0; this.weg = 0; this.legeUhr = 0; this.bahn(f0, f1, 0); }
          break;
        case "legen": {
          this.legeUhr += dt;
          const nah = this.zielAbstand(f0, 0) < BAHN_NAH || this.zielAbstand(f1, 1) < BAHN_NAH;
          const v = nah ? BAHN_V : 0;
          this.weg = Math.min((BAHN_A - BAHN_B) * BAHNEN, this.weg + v * dt);
          this.gelegt = this.weg / ((BAHN_A - BAHN_B) * BAHNEN);
          this.bahn(f0, f1, v);
          if (this.gelegt >= 1 || this.legeUhr >= LEGEN_MAX) this.starteLaichLoesen(f0, f1);
          break;
        }
        case "loesen":
          if (this.uhr >= LAICH_LOESEN) this.beende(0, fische);
          break;
      }
    }

    // Lage der Paarmitte auf der Bahn aus dem zurückgelegten Weg; Ziele und Blick beider Fische.
    bahn(f0, f1, v) {
      const lang = BAHN_A - BAHN_B, n = Math.min(BAHNEN - 1, Math.floor(this.weg / lang)), t = this.weg - n * lang;
      const hin = n % 2 === 0, c = hin ? BAHN_A - t : BAHN_B + t, vs = hin ? -v : v;   // die erste Bahn führt zum Platz hin
      this.aufBahn(0, f0, c + LEGE_S0, 0);
      this.aufBahn(1, f1, c + LEGE_S1, 0);
      for (let j = 0; j < 6; j++) this.zielV[j] = 0;
      this.zielV[0] = this.zielV[3] = vs * this.dx; this.zielV[2] = this.zielV[5] = vs * this.dz;
      this.yaw[0] = this.yaw[1] = this.bahnYaw(!hin);
      this.hatYaw[0] = this.hatYaw[1] = 1;
    }

    starteLaichLoesen(f0, f1) {
      this.phase = "loesen"; this.uhr = 0;
      const z = this.ziel;
      z[0] = f0.lage.x + 0.6 * this.dx; z[1] = 1.3; z[2] = f0.lage.z + 0.6 * this.dz;
      z[3] = f1.lage.x - 0.6 * this.dx; z[4] = 1.2; z[5] = f1.lage.z - 0.6 * this.dz;
      for (let j = 0; j < 6; j++) this.zielV[j] = 0;
      this.hatYaw[0] = this.hatYaw[1] = 0;
    }

    // ---------- Kuscheln ----------

    starteKuscheln(f0, f1) {
      this.modus = "kuscheln"; this.phase = "annaehern";
      this.aktiv = true; this.ausweichenAus = true;
      this.treffpunkt(f0, f1);
      this.uhr = 0; this.abbruch = false;
      const a = f0.lage, b = f1.lage;
      this.frist = (2 / 3) * Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z) / ANNAEHERN_V + ANNAEHERN_PUFFER;
    }

    kuscheln(dt, stimmung, f0, f1, fische) {
      const kippt = stimmung === "normal" || stimmung === "hoehepunkt";
      this.uhr += dt;
      switch (this.phase) {
        case "annaehern":
          if (kippt || this.uhr >= this.frist) { this.starteLoesen(f0, f1); break; }
          if (nasenAbstand(f0, f1) <= KUSS_NAH) {
            this.phase = "kuss"; this.uhr = 0;
            this.dauer = this.zufall.zwischen(KUSS_MIN, KUSS_MAX);
            this.gegenueber(f0, f1, 0);
            break;
          }
          this.gegenueber(f0, f1, KUSS_SPALT);
          break;
        case "kuss":
          if (kippt) this.abbruch = true;
          if (this.uhr >= this.dauer) {
            if (this.abbruch) this.starteLoesen(f0, f1);
            else this.starteSchmiegen(f0, f1);
            break;
          }
          this.gegenueber(f0, f1, 0.5 * STUPS * (1 - Math.cos(ZWEI_PI * this.uhr / this.dauer)));
          break;
        case "schmiegen":
          if (kippt) this.abbruch = true;
          this.schmiegen(dt, f0, f1);
          break;
        case "loesen":
          if (this.uhr >= LOESEN_ZEIT) this.beende(KUSCHEL_PAUSE, fische);
          break;
      }
    }

    starteSchmiegen(f0, f1) {
      this.phase = "schmiegen"; this.uhr = 0; this.gesamt = 0;
      this.dauer = this.zufall.zwischen(SCHMIEG_MIN, SCHMIEG_MAX);
      this.wiegPhase = this.zufall.zwischen(0, ZWEI_PI);
      this.blick = this.yaw[0];           // der große behält seinen Blick, der kleine dreht sich mit
      this.yaw[1] = this.blick;
      this.bx = f1.lage.x; this.by = this.my; this.bz = this.mz;
      this.eingereiht = false; this.nebenher = false;
      this.schmiegen(0, f0, f1);           // Ziele schon in diesem Bild, nicht erst im nächsten
    }

    schmiegen(dt, f0, f1) {
      this.gesamt += dt;
      const l0 = f0.lage, l1 = f1.lage;
      if (!this.eingereiht && Math.cos(l0.yaw - this.blick) > PARALLEL && Math.cos(l1.yaw - this.blick) > PARALLEL) this.eingereiht = true;
      const halb = 0.5 * (KONTAKT_JE * (f0.groesse + f1.groesse) + WIEGEN + WIEGEN * Math.sin(ZWEI_PI * WIEGEN_HZ * this.gesamt + this.wiegPhase));
      const z0 = this.bz + halb, z1 = this.bz - halb;   // der kleine liegt vorn (näher an der Kamera)
      if (this.eingereiht && !this.nebenher && Math.abs(l0.x - this.bx) < NEBEN) this.nebenher = true;
      let vx = 0;
      if (this.nebenher) {
        vx = GLEITEN * Math.cos(this.blick);
        if (Math.abs(this.bx + vx * dt) > GLEIT_X) vx = 0;
        this.bx += vx * dt;
      } else this.uhr = 0;                               // Dauer zählt erst Seite an Seite
      // Fisch 0 schließt erst auf, wenn beide parallel sind und er seitlich versetzt ist.
      if (this.eingereiht && Math.abs(l0.z - z0) < SEITE_FERTIG) this.ziel[0] = this.bx;
      this.ziel[1] = this.by; this.ziel[2] = z0;
      this.ziel[3] = this.bx; this.ziel[4] = this.by; this.ziel[5] = z1;
      for (let j = 0; j < 6; j++) this.zielV[j] = 0;
      this.zielV[3] = vx;
      if (this.nebenher) this.zielV[0] = vx;
      if (this.uhr >= this.dauer || this.gesamt >= this.dauer + SCHMIEG_WARTEN) this.starteLoesen(f0, f1);
    }

    starteLoesen(f0, f1) {
      this.phase = "loesen"; this.uhr = 0;
      const a = f0.lage, b = f1.lage;
      let dx = b.x - a.x, dz = b.z - a.z;
      const d = Math.hypot(dx, dz);
      if (d > 1e-6) { dx /= d; dz /= d; } else { dx = this.u; dz = 0; }
      const h = 0.5 * Math.max(LOESEN_ABSTAND, d);
      const cx = 0.5 * (a.x + b.x), cy = 0.5 * (a.y + b.y), cz = 0.5 * (a.z + b.z);
      this.ziel[0] = cx - dx * h; this.ziel[1] = cy; this.ziel[2] = cz - dz * h;
      this.ziel[3] = cx + dx * h; this.ziel[4] = cy; this.ziel[5] = cz + dz * h;
      for (let j = 0; j < 6; j++) this.zielV[j] = 0;
    }
  }

  function nasenAbstand(f0, f1) {
    const a = f0.lage, b = f1.lage, ha = 0.5 * f0.groesse, hb = 0.5 * f1.groesse;
    return Math.hypot(a.x + ha * Math.cos(a.yaw) - b.x - hb * Math.cos(b.yaw), a.y - b.y,
      a.z - ha * Math.sin(a.yaw) - b.z + hb * Math.sin(b.yaw));
  }

  const API = { Begegnung };
  if (typeof module !== "undefined" && module.exports) module.exports = API;
  else wurzel.Riff3D = Object.assign(wurzel.Riff3D || {}, API);
})(typeof window !== "undefined" ? window : this);
