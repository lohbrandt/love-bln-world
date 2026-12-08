// verbund.js – mehrere Fenster bilden ein Riff: wer leitet, wer ist da, Bild und Tasten verteilen.
// Läuft im Browser (window.Riff3D) und unter Node (require) für die Tests.
//
// new Verbund(kanal, waehler, id, bildKanal = kanal)
//   kanal     { postMessage(nachricht), onmessage }   kleine Meldungen (Bibliothek broadcast-channel)
//   waehler   { awaitLeadership(): Promise, onduplicate }   Leiterwahl der Bibliothek
//   bildKanal wie kanal, für das Bild je Bild: im Browser das eingebaute BroadcastChannel (es reicht
//             Uint8Array ohne Umweg über JSON durch; die Bibliothek verlangt JSON-fähige Nachrichten).
//   Eine Nachricht kommt entweder direkt an (Bibliothek) oder als Ereignis mit .data (eingebaut).
// Felder   istLeiter, fenster: Map<id, { id, x, y, breite, hoehe, skala, versatz, gesehen }>
// melde(rechteck, jetzt)   trägt das eigene Fenster ein und sagt es den anderen (etwa einmal je Sekunde)
// sendeBild(bild)          nur der Leiter: { spalten, zeilen, zeichen, farbe, art, glut, licht, teile, gesendet }
//                          gesendet = Date.now() des Leiters (für das Bildalter in der Messanzeige)
// sendeTaste(taste)        an alle anderen
// sendeStand(stand)        Fisch-Börse: Register als { kopf, zeilen } an alle anderen (aufStand)
// sendeFang({ spalte, zeile }), sendeBring(), sendeMeldung(text)   Kescher: an alle anderen (aufFang, aufBring, aufMeldung)
// aufraeumen(jetzt) → true, wenn Fenster weggefallen sind (über 3 s keine Meldung; das eigene bleibt). Ein neuer
//   Leiter ist erst `bereit`, wenn 1.2 s seit der Übernahme vergangen sind; dann streicht er, wer sich seither nicht
//   gemeldet hat (der alte Leiter, ohne Abschied geschlossen).
// abmelden()               Abschied an alle: sie streichen dieses Fenster sofort
// ruhe() / wecke()         verdecktes Fenster: Abschied, Leitung abgeben, Wähler beenden (Feld ruht) / wieder sichtbar:
//                          mit frischem Wähler (neuerWaehler()) neu bewerben. Wer ruht, wird nicht Leiter.
// new Verbund(kanal, waehler, id, bildKanal, uhr)   uhr() → ms des Empfängers (Ankunftszeit für `gesehen`);
//                          ohne uhr gilt die Zeit der letzten eigenen Meldung bzw. Aufräumung
// aufBild(fn), aufTaste(fn), aufLeiter(fn), aufDoppelt(fn)   Rückrufe
// verbinde(name = "riff-panorama") → Verbund   nur im Browser, braucht window.RiffKanal (broadcast-channel.min.js)
(function (wurzel) {
  "use strict";

  const WEG_NACH_MS = 3000;
  const UEBERNAHME_MS = 1200;   // so lange sammelt ein neuer Leiter Meldungen, bevor er baut (Meldung je 1 s)
  const zahl = Number.isFinite;
  const MAX_MELDUNG = 200;
  const MAX_ZEILEN = 60;        // Register der Börse: höchstens so viele Zeilen je Stand

  class Verbund {
    constructor(kanal, waehler, id, bildKanal, uhr) {
      this.kanal = kanal; this.waehler = waehler; this.id = id; this.bildKanal = bildKanal || kanal;
      this.uhr = typeof uhr === "function" ? uhr : () => this.jetzt;
      this.istLeiter = false; this.bereit = false; this.leiterSeit = 0;
      this.fenster = new Map();
      this.jetzt = 0;
      this.bildFn = null; this.tasteFn = null; this.leiterFn = null; this.doppeltFn = null;
      const empfange = (n) => this.empfange(n);
      kanal.onmessage = empfange;
      if (this.bildKanal !== kanal) this.bildKanal.onmessage = empfange;
      this.ruht = false; this.neuerWaehler = null;
      this.bewirb(waehler);
    }

    bewirb(waehler) {
      this.waehler = waehler;
      waehler.onduplicate = () => { if (this.doppeltFn) this.doppeltFn(); };
      waehler.awaitLeadership().then(() => {
        if (this.waehler !== waehler) return;          // inzwischen zur Ruhe gegangen: dieser Sieg zählt nicht
        this.istLeiter = true; this.bereit = false; this.leiterSeit = this.uhr();
        if (this.leiterFn) this.leiterFn();
      });
    }

    // Verdecktes Fenster: es malt nicht (der Browser hält es an), darf also nicht leiten und zählt nicht mit.
    ruhe() {
      if (this.ruht) return;
      this.ruht = true;
      const w = this.waehler;
      this.waehler = null; this.istLeiter = false; this.bereit = false;
      this.abmelden();
      if (w && typeof w.die === "function") Promise.resolve(w.die()).catch(() => {});
    }

    // Wieder sichtbar: neu um die Leitung bewerben (ein beendeter Wähler lässt sich nicht wiederverwenden).
    wecke() {
      if (!this.ruht) return;
      this.ruht = false;
      if (this.neuerWaehler) this.bewirb(this.neuerWaehler());
    }

    aufBild(fn) { this.bildFn = fn; }
    aufTaste(fn) { this.tasteFn = fn; }
    aufStand(fn) { this.standFn = fn; }
    aufFang(fn) { this.fangFn = fn; }
    aufBring(fn) { this.bringFn = fn; }
    aufMeldung(fn) { this.meldungFn = fn; }
    aufLeiter(fn) { this.leiterFn = fn; }
    aufDoppelt(fn) { this.doppeltFn = fn; }

    trage(m, gesehen) {
      this.fenster.set(m.id, { id: m.id, x: m.x, y: m.y, breite: m.breite, hoehe: m.hoehe,
        skala: m.skala > 0 ? m.skala : 1, versatz: zahl(m.versatz) ? m.versatz : 0, gesehen });
    }

    empfange(n) {
      const m = n && typeof n === "object" ? (typeof n.typ === "string" ? n : n.data) : null;
      if (!m || typeof m !== "object") return;
      if (m.typ === "fenster") {
        if (typeof m.id === "string" && zahl(m.x) && zahl(m.y) && m.breite > 0 && m.hoehe > 0) this.trage(m, this.uhr());
      } else if (m.typ === "weg") {
        if (typeof m.id === "string" && m.id !== this.id) this.fenster.delete(m.id);
      } else if (m.typ === "bild") {
        const n2 = m.spalten * m.zeilen;
        if (this.bildFn && n2 > 0 && m.zeichen && m.farbe && m.art && m.zeichen.length === n2 && m.farbe.length === n2 &&
          m.art.length === n2 && Array.isArray(m.teile)) this.bildFn(m);
      } else if (m.typ === "taste") {
        if (this.tasteFn && typeof m.taste === "string") this.tasteFn(m.taste);
      } else if (m.typ === "stand") {
        const s = m.stand;
        if (this.standFn && s && typeof s.kopf === "string" && Array.isArray(s.zeilen) && s.zeilen.length <= MAX_ZEILEN &&
          s.zeilen.every((z) => typeof z === "string")) this.standFn(s);
      } else if (m.typ === "fang") {
        if (this.fangFn && zahl(m.spalte) && zahl(m.zeile)) this.fangFn({ spalte: m.spalte, zeile: m.zeile });
      } else if (m.typ === "bring") {
        if (this.bringFn) this.bringFn();
      } else if (m.typ === "meldung") {
        if (this.meldungFn && typeof m.text === "string" && m.text.length <= MAX_MELDUNG) this.meldungFn(m.text);
      }
    }

    melde(r, jetzt) {
      this.jetzt = jetzt;
      const m = { typ: "fenster", id: this.id, x: r.x, y: r.y, breite: r.breite, hoehe: r.hoehe, skala: r.skala, versatz: r.versatz };
      this.trage(m, jetzt);
      this.kanal.postMessage(m);
    }

    sendeBild(b) {
      if (!this.istLeiter) return;
      this.bildKanal.postMessage({ typ: "bild", spalten: b.spalten, zeilen: b.zeilen, zeichen: b.zeichen, farbe: b.farbe,
        art: b.art, glut: b.glut, licht: b.licht, teile: b.teile, gesendet: b.gesendet });
    }

    sendeTaste(taste) { this.kanal.postMessage({ typ: "taste", taste }); }

    // Fisch-Börse: der Leiter schickt das Register als fertige Zeilen ({ kopf, zeilen }, register.js)
    sendeStand(stand) { this.kanal.postMessage({ typ: "stand", stand }); }
    // Kescher: ein Klick (Zelle im ganzen Panorama) und die Bitte, einen Fisch zurückzubringen, gehen an den Leiter;
    // seine Meldung dazu geht an alle Fenster.
    sendeFang(zelle) { this.kanal.postMessage({ typ: "fang", spalte: zelle.spalte, zeile: zelle.zeile }); }
    sendeBring() { this.kanal.postMessage({ typ: "bring" }); }
    sendeMeldung(text) { this.kanal.postMessage({ typ: "meldung", text }); }

    // Abschied (pagehide): die anderen streichen dieses Fenster sofort
    abmelden() { this.kanal.postMessage({ typ: "weg", id: this.id }); }

    aufraeumen(jetzt) {
      this.jetzt = jetzt;
      let weg = false;
      // neuer Leiter: nach UEBERNAHME_MS streichen, wer sich seit der Übernahme nicht gemeldet hat (etwa der alte Leiter)
      const pruefe = this.istLeiter && !this.bereit && jetzt - this.leiterSeit >= UEBERNAHME_MS;
      for (const [id, f] of this.fenster) {
        if (id === this.id) continue;
        if (jetzt - f.gesehen > WEG_NACH_MS || (pruefe && f.gesehen < this.leiterSeit)) { this.fenster.delete(id); weg = true; }
      }
      if (pruefe) this.bereit = true;
      return weg;
    }
  }

  function verbinde(name = "riff-panorama") {
    const K = wurzel.RiffKanal;
    const kanal = new K.BroadcastChannel(name);
    // Die Wahl läuft je Bewerbung über einen eigenen Kanal gleichen Namens (die Bibliothek erlaubt je Kanal nur eine Wahl).
    const wahl = () => K.createLeaderElection(new K.BroadcastChannel(name));
    const v = new Verbund(kanal, wahl(), wurzel.crypto.randomUUID(), new wurzel.BroadcastChannel(name + "-bild"),
      () => wurzel.performance.now());
    v.neuerWaehler = wahl;
    return v;
  }

  const API = { Verbund, verbinde };
  if (typeof module !== "undefined" && module.exports) module.exports = API;
  else wurzel.Riff3D = Object.assign(wurzel.Riff3D || {}, API);
})(typeof window !== "undefined" ? window : this);
