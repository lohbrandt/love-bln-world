// bewegung.js – Bewegungskern: Yuka-Fahrzeuge (Vehicle) mit gleichzeitig laufenden, gewichteten Verhalten.
// Läuft im Browser (window.Riff3D, braucht window.YUKA aus yuka.min.js) und unter Node (require).
//
// IDEE
//   Jedes Tier hat alle Verhalten zugleich. Wer sie benutzt (verhalten.js, seepferde.js), setzt nur
//   Zielgewichte; das wirksame Gewicht folgt geglättet (1 − exp(−dt/tau)). So gibt es keine harten
//   Wechsel, nur Überblendungen. Yuka summiert die Kräfte der Reihe nach, bis maxKraft verbraucht ist
//   (Vorrang): welt, ablauf, tanz, trennung, heim, wander.
//
// VERHALTEN (Namen für gewicht/gewichtJetzt)
//   welt      Boden (Hügel der Anemone oder eigene Boden-Funktion) + halb + 0.05, Kuppel über den Spitzen
//             (vorausschauend 0.4 s, abschaltbar), weiche Wände 0.3 vor den Grenzen, Decke Y_MAX − 0.2.
//   ablauf    Folgen: Soll-Lage und Soll-Geschwindigkeit (Flucht, Trost, Kuscheln, Frontal, Folgen).
//   tanz      Folgen wie ablauf, eigene Soll-Lage (Paartanz).
//   trennung  Yuka-Separation zu allen Tieren dieses Kerns näher als 1.2. Tiere ohne Körper
//             (neuesTier mit ohneKoerper: true, z. B. die unsichtbare Paarmitte) stoßen niemanden ab.
//   heim      Zug in eine Kugel (Mitte, radius; in x um streckX gedehnt, die Welt ist breit): 0 innerhalb 0.7·radius, wächst weich nach außen; dazu ein
//             langsames Pendeln der Höhe um die Mitte (±hoehe, 0.07…0.12 Hz je Tier), damit Wandern
//             nicht flach in einer Ebene bleibt.
//   wander    Yuka-Wander (Kreis vor dem Tier, Zittern je Sekunde) – umherstreifen; die Höhenkraft nur zu 20 %.
//   Folgen: Wunsch = sollV + (soll − lage)/0.6 (höchstens 1.2·maxTempo), Kraft = (Wunsch − v)·masse/0.3.
//
// ZEIT
//   dt geklemmt 0…0.1 (NaN → 0), Unterschritte höchstens 1/60 s. Nach jedem Unterschritt harte Grenzen:
//   x ±X_MAX, z Z_MIN…Z_MAX, y ≥ Boden + halb, y ≤ Y_MAX (die Geschwindigkeit in die Wand fällt weg).
//   Die Grenzen kommen aus der Welt des Kerns (new Bewegung(welt), siehe welt.js); ohne Angabe gilt RIFF:
//   x ±6, z −2.8…2.5, y ≤ 2.4.
//   Die Geschwindigkeit ändert sich je Unterschritt höchstens um maxKraft/masse·h, auch wenn maxTempo
//   plötzlich sinkt (das Tier bremst dann weich ab, statt dass Yuka die Geschwindigkeit sofort kappt).
//   yaw und pitch rechnet der Benutzer aus der Geschwindigkeit; Yuka dreht das Fahrzeug nur für Wander mit.
//
// LEISTUNG
//   Alle Puffer im Konstruktor bzw. in neuesTier; schritt legt nichts an (Yuka rechnet mit Modul-Vektoren).
//   Messung (Node, 5 Tiere): unter 0.05 ms je schritt, Heap nach 6000 Schritten ohne Zuwachs.
(function (wurzel) {
  "use strict";

  const Y = typeof require === "function" && typeof module !== "undefined" ? require("./yuka.min.js") : wurzel.YUKA;

  const RIFF = Object.freeze({
    X_MAX: 6, Z_MIN: -2.8, Z_MAX: 2.5, Y_MAX: 2.4,
    HUEGEL_X: 0.715, HUEGEL_Y: 0.234, HUEGEL_Z: 0.52, SPITZE_Y: 0.78, KUPPEL_INNEN: 1.0, KUPPEL_AUSSEN: 1.6,
  });
  const NAMEN = ["welt", "ablauf", "tanz", "trennung", "heim", "wander", "zusammenhalt", "ausrichtung"];
  const WELT = 0, ABLAUF = 1, TANZ = 2, TRENNUNG = 3, HEIM = 4, WANDER = 5, ZUSAMMENHALT = 6, AUSRICHTUNG = 7;
  const H_MAX = 1 / 60, NACHBAR = 1.2, RAND = 0.3, VORAUS = 0.4;
  const FOLGE_T = 0.6, KRAFT_T = 0.3, WELT_T = 0.1;

  const klemme = (x, lo, hi) => (x < lo ? lo : x > hi ? hi : x);

  // Höhe der Hügeloberfläche über (x, z); 0 neben dem Hügel.
  function huegel(x, z) {
    const q = 1 - (x / RIFF.HUEGEL_X) * (x / RIFF.HUEGEL_X) - (z / RIFF.HUEGEL_Z) * (z / RIFF.HUEGEL_Z);
    return q > 0 ? RIFF.HUEGEL_Y * Math.sqrt(q) : 0;
  }

  // Mindesthöhe der Mitte, damit der Bauch über den Spitzen bleibt (0 außerhalb der Kuppel).
  function kuppel(x, z, halb) {
    const r = Math.hypot(x, z);
    if (r >= RIFF.KUPPEL_AUSSEN) return 0;
    const voll = RIFF.SPITZE_Y + halb + 0.04;
    if (r <= RIFF.KUPPEL_INNEN) return voll;
    const u = (RIFF.KUPPEL_AUSSEN - r) / (RIFF.KUPPEL_AUSSEN - RIFF.KUPPEL_INNEN);
    return voll * u * u * (3 - 2 * u);
  }

  class WeltVerhalten extends Y.SteeringBehavior {
    constructor(halb, welt) { super(); this.halb = halb; this.welt = welt; this.kuppelAn = true; this.boden = huegel; }
    calculate(v, force) {
      const p = v.position, u = v.velocity, m = v.mass, W = this.welt;
      let b = this.boden(p.x, p.z) + this.halb + 0.05;
      if (this.kuppelAn) {
        const k1 = kuppel(p.x, p.z, this.halb), k2 = kuppel(p.x + u.x * VORAUS, p.z + u.z * VORAUS, this.halb);
        if (k1 > b) b = k1;
        if (k2 > b) b = k2;
      }
      let fx = 0, fy = 0, fz = 0;
      if (p.y < b) fy = (6 * (b - p.y) + 0.5 - u.y) * m / WELT_T;
      else if (p.y > W.Y_MAX - 0.2) fy = (-6 * (p.y - W.Y_MAX + 0.2) - u.y) * m / WELT_T;
      if (p.x > W.X_MAX - RAND) fx = (-10 * (p.x - W.X_MAX + RAND) - u.x) * m / WELT_T;
      else if (p.x < RAND - W.X_MAX) fx = (10 * (RAND - W.X_MAX - p.x) - u.x) * m / WELT_T;
      if (p.z > W.Z_MAX - RAND) fz = (-10 * (p.z - W.Z_MAX + RAND) - u.z) * m / WELT_T;
      else if (p.z < W.Z_MIN + RAND) fz = (10 * (W.Z_MIN + RAND - p.z) - u.z) * m / WELT_T;
      force.set(fx, fy, fz);
      return force;
    }
  }

  class FolgeVerhalten extends Y.SteeringBehavior {
    constructor() { super(); this.soll = new Y.Vector3(); this.sollV = new Y.Vector3(); }
    calculate(v, force) {
      const p = v.position, u = v.velocity, s = this.soll, sv = this.sollV;
      let wx = sv.x + (s.x - p.x) / FOLGE_T, wy = sv.y + (s.y - p.y) / FOLGE_T, wz = sv.z + (s.z - p.z) / FOLGE_T;
      const w = Math.hypot(wx, wy, wz), wMax = 1.2 * v.maxSpeed;
      if (w > wMax) { const k = wMax / w; wx *= k; wy *= k; wz *= k; }
      const k = v.mass / KRAFT_T;
      force.set((wx - u.x) * k, (wy - u.y) * k, (wz - u.z) * k);
      return force;
    }
  }

  class HeimzugVerhalten extends Y.SteeringBehavior {
    constructor(phase, hz) {
      super(); this.mitte = new Y.Vector3(0, 1.2, 0); this.radius = 2; this.hoehe = 0.3; this.streckX = 1;
      this.phase = phase; this.hz = hz; this.uhr = 0;
    }
    calculate(v, force, delta) {
      this.uhr += delta;
      const p = v.position, u = v.velocity, m = this.mitte, r = this.radius > 0.05 ? this.radius : 0.05;
      const sx = this.streckX, dx = (m.x - p.x) / sx, dy = m.y - p.y, dz = m.z - p.z, d = Math.hypot(dx, dy, dz), innen = 0.7 * r;
      let fx = 0, fy = 0, fz = 0;
      if (d > innen && d > 1e-9) {
        const t = klemme((d - innen) / (0.5 * r), 0, 1), zug = t * t * (3 - 2 * t) * v.maxForce;
        fx = dx / d * zug; fy = dy / d * zug; fz = dz / d * zug;
      }
      // Höhe pendelt langsam um die Mitte (weiche Feder)
      const sollY = m.y + this.hoehe * Math.sin(2 * Math.PI * this.hz * this.uhr + this.phase);
      fy += (3 * (sollY - p.y) - 1.5 * u.y) * v.mass;
      force.set(fx, fy, fz);
      return force;
    }
  }

  // Wander eben halten: Yuka rechnet im (auch geneigten) Blickrahmen; die Höhe steuert der Heimzug.
  class FlachWander extends Y.WanderBehavior {
    calculate(v, force, delta) { super.calculate(v, force, delta); force.y *= 0.2; return force; }
  }

  class Bewegung {
    constructor(welt) {
      this.weltMasse = welt || RIFF;   // { X_MAX, Z_MIN, Z_MAX, Y_MAX }; `welt(id, …)` ist die Methode je Tier
      this.tiere = [];
      this.lagen = [];
      this.ziel = [];     // Float64Array(6) je Tier: Zielgewichte
      this.jetzt = [];    // wirksame Gewichte
      this.tau = [];
      this.halb = [];
      this.koerper = [];  // false: unsichtbarer Hilfspunkt, zählt nicht als Nachbar
      this.verh = [];     // je Tier die Verhalten in NAMEN-Reihenfolge
      this.nachbar = [];  // je Tier der Radius seiner Nachbarliste
    }

    neuesTier(o) {
      const id = this.tiere.length, v = new Y.Vehicle();
      v.position.set(+o.x || 0, +o.y || 0, +o.z || 0);
      v.maxSpeed = o.maxTempo > 0 ? o.maxTempo : 1;
      v.maxForce = o.maxKraft > 0 ? o.maxKraft : 1;
      v.mass = o.masse > 0 ? o.masse : 1;
      v.updateOrientation = true;      // Wander rechnet im Blickrahmen des Fahrzeugs
      v.boundingRadius = 0.3;
      const wa = o.wander || {};
      const halb = o.halb > 0 ? o.halb : 0;
      const welt = new WeltVerhalten(halb, this.weltMasse), ablauf = new FolgeVerhalten(), tanz = new FolgeVerhalten();
      const trennung = new Y.SeparationBehavior();
      const heim = new HeimzugVerhalten(1.7 * id, 0.07 + 0.012 * (id % 5));
      const wander = new FlachWander(wa.radius || 0.6, wa.abstand || 1.2, wa.zittern || 4);
      // Schwarm: zur Mitte der Nachbarn (Cohesion) und in ihre Richtung (Alignment); Nachbarn im Radius o.nachbar
      const liste = [welt, ablauf, tanz, trennung, heim, wander, new Y.CohesionBehavior(), new Y.AlignmentBehavior()];
      for (const b of liste) { b.weight = 0; b.active = false; v.steering.add(b); }
      this.tiere.push(v);
      this.verh.push(liste);
      this.ziel.push(new Float64Array(NAMEN.length));
      this.jetzt.push(new Float64Array(NAMEN.length));
      const t = new Float64Array(NAMEN.length); t.fill(1);
      this.tau.push(t);
      this.halb.push(halb);
      this.nachbar.push(o.nachbar > 0 ? o.nachbar : NACHBAR);
      this.koerper.push(o.ohneKoerper !== true);
      this.lagen.push({ x: v.position.x, y: v.position.y, z: v.position.z, vx: 0, vy: 0, vz: 0 });
      return id;
    }

    gewicht(id, name, ziel, tau = 1.0) {
      const k = NAMEN.indexOf(name);
      if (k < 0 || !this.tiere[id]) return;
      this.ziel[id][k] = Number.isFinite(ziel) ? ziel : 0;
      this.tau[id][k] = tau > 1e-3 ? tau : 1e-3;
    }

    gewichtJetzt(id, name) { return this.jetzt[id][NAMEN.indexOf(name)]; }

    tempo(id, maxTempo, maxKraft) {
      const v = this.tiere[id];
      if (maxTempo > 0) v.maxSpeed = maxTempo;
      if (maxKraft > 0) v.maxForce = maxKraft;
    }

    heim(id, x, y, z, radius, hoehe, streckX) {
      const h = this.verh[id][HEIM];
      h.mitte.set(x, y, z); h.radius = radius;
      if (hoehe >= 0) h.hoehe = hoehe;
      if (streckX > 0) h.streckX = streckX;
    }

    folge(id, name, x, y, z, vx, vy, vz) {
      const b = this.verh[id][name === "tanz" ? TANZ : ABLAUF];
      b.soll.set(x, y, z); b.sollV.set(vx || 0, vy || 0, vz || 0);
    }

    // kuppelAn: Kuppel über den Anemonenspitzen; boden(x, z) → Bodenhöhe (Standard: Hügel der Anemone).
    welt(id, kuppelAn, boden) {
      const w = this.verh[id][WELT];
      w.kuppelAn = !!kuppelAn;
      if (typeof boden === "function") w.boden = boden;
    }

    schritt(dt) {
      dt = Number.isFinite(dt) ? klemme(dt, 0, 0.1) : 0;
      if (dt <= 0) return this;
      const n = this.tiere.length;
      for (let i = 0; i < n; i++) {
        const z = this.ziel[i], j = this.jetzt[i], ta = this.tau[i], liste = this.verh[i];
        for (let k = 0; k < NAMEN.length; k++) {
          j[k] += (z[k] - j[k]) * (1 - Math.exp(-dt / ta[k]));
          liste[k].weight = j[k];
          liste[k].active = j[k] > 1e-4;
        }
      }
      const schritte = Math.ceil(dt / H_MAX - 1e-9), h = dt / schritte;
      for (let s = 0; s < schritte; s++) {
        for (let i = 0; i < n; i++) {
          const v = this.tiere[i], nb = v.neighbors;
          nb.length = 0;
          const vh = this.verh[i];
          if (vh[TRENNUNG].active || vh[ZUSAMMENHALT].active || vh[AUSRICHTUNG].active) {
            const radius = this.nachbar[i];
            for (let m = 0; m < n; m++) {
              if (m !== i && this.koerper[m] && v.position.distanceTo(this.tiere[m].position) < radius) nb.push(this.tiere[m]);
            }
          }
        }
        for (let i = 0; i < n; i++) {
          const v = this.tiere[i], p = v.position, u = v.velocity;
          const px = p.x, py = p.y, pz = p.z, ux = u.x, uy = u.y, uz = u.z;
          v.update(h);
          // Beschleunigung begrenzen, auch wenn Yuka die Geschwindigkeit auf ein gesenktes maxTempo kappt
          const ex = u.x - ux, ey = u.y - uy, ez = u.z - uz, e = Math.hypot(ex, ey, ez), eMax = v.maxForce / v.mass * h;
          if (e > eMax) {
            const k = eMax / e;
            u.set(ux + ex * k, uy + ey * k, uz + ez * k);
            p.set(px + u.x * h, py + u.y * h, pz + u.z * h);
          }
          this.grenzen(i);
        }
      }
      for (let i = 0; i < n; i++) this.uebertrage(i);
      return this;
    }

    grenzen(i) {
      const v = this.tiere[i], p = v.position, u = v.velocity, w = this.verh[i][WELT], W = this.weltMasse;
      if (p.x > W.X_MAX) { p.x = W.X_MAX; if (u.x > 0) u.x = 0; } else if (p.x < -W.X_MAX) { p.x = -W.X_MAX; if (u.x < 0) u.x = 0; }
      if (p.z > W.Z_MAX) { p.z = W.Z_MAX; if (u.z > 0) u.z = 0; } else if (p.z < W.Z_MIN) { p.z = W.Z_MIN; if (u.z < 0) u.z = 0; }
      const yMin = w.boden(p.x, p.z) + this.halb[i];
      if (p.y < yMin) { p.y = yMin; if (u.y < 0) u.y = 0; }
      if (p.y > W.Y_MAX) { p.y = W.Y_MAX; if (u.y > 0) u.y = 0; }
    }

    uebertrage(i) {
      const v = this.tiere[i], l = this.lagen[i];
      l.x = v.position.x; l.y = v.position.y; l.z = v.position.z;
      l.vx = v.velocity.x; l.vy = v.velocity.y; l.vz = v.velocity.z;
    }

    lage(id) { return this.lagen[id]; }

    // Kurzer Anstoß (Seufzer sinkt): Geschwindigkeit sofort ändern.
    stoss(id, dvx, dvy, dvz) {
      this.tiere[id].velocity.x += dvx; this.tiere[id].velocity.y += dvy; this.tiere[id].velocity.z += dvz;
      this.uebertrage(id);
    }

    // Lage verschieben ohne Geschwindigkeit (Vorwärtsschub des Shimmys); danach harte Grenzen.
    schiebe(id, dx, dy, dz) {
      const p = this.tiere[id].position;
      p.x += dx; p.y += dy; p.z += dz;
      this.grenzen(id);
      this.uebertrage(id);
    }

    setzeLage(id, x, y, z) {
      const v = this.tiere[id];
      v.position.set(x, y, z); v.velocity.set(0, 0, 0);
      this.uebertrage(id);
    }
  }

  const API = { RIFF, huegel, kuppel, Bewegung, NAMEN };
  if (typeof module !== "undefined" && module.exports) module.exports = API;
  else wurzel.Riff3D = Object.assign(wurzel.Riff3D || {}, API);
})(typeof window !== "undefined" ? window : this);
