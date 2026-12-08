// kescher.js – Fisch-Börse: mit der Maus einen Fisch fangen und mitnehmen, einen wieder mitbringen.
// Läuft im Browser (window.Riff3D) und unter Node (require) für die Tests.
//
// naechster(orte, spalte, zeile, radius = 6) → nr | null
//   orte = szene.orte (Map nr → { spalte, zeile, tiefe }). Der nächste Erwachsene innerhalb von `radius` Zellen;
//   Zeilen zählen doppelt (eine Zelle ist etwa doppelt so hoch wie breit). Bei gleichem Abstand der vordere.
// zelleAusKlick(x, y, rechteck, spalten, zeilen, teil) → { spalte, zeile } | null
//   Bildpunkt (clientX, clientY) im Rechteck der Leinwand → Zelle; teil = { spalte0, zeile0 } des Fensters im
//   Panorama (fenster.js), ohne teil das eigene Raster.
// new Kescher(netz, szene, danach)
//   netz   { fang(datei) → Promise<{ ok, art }>, rueck() → Promise<{ ok, daten, art }> }  (browserNetz oder Nachbau)
//   danach wird nach jedem gelungenen Fang und jeder Rückkehr gerufen (die Seite speichert dann sofort den Bestand,
//          sonst käme ein mitgenommener Fisch nach dem Neuladen doppelt vor)
//   fange(spalte, zeile) → Promise<Meldung>   Reihenfolge: Fisch wählen → Datei in den Ordner → erst wenn das
//          gelungen ist, verlässt er das Riff. Scheitert der Ordner (voll, fort), bleibt der Fisch.
//          Vorher fragt der Kescher szene.kannFort(nr): wer nicht weg kann, kommt gar nicht erst auf den Stick.
//          Solange ein Fang oder eine Rückkehr läuft, tut ein weiterer Aufruf nichts (Meldung "").
//   bringe() → Promise<Meldung>   holt den einen Rückkehrer aus dem Ordner. Ist das Riff voll (8), wird der Ordner
//          gar nicht gefragt – der Fisch bliebe sonst auf der Strecke.
// browserNetz(abruf = fetch) → { fang, rueck, da }   spricht mit /boerse/… von panorama_server.py; da() → gibt es
//   den Börsenordner? (Die iPad-Fassung ohne Mac hat keinen.)
(function (wurzel) {
  "use strict";

  const R3 = typeof require === "function" ? require("./leben.js") : wurzel.Riff3D;

  const TEXT = {
    daneben: "Kein Fisch im Kescher",
    bleibt: " kann gerade nicht weg",
    zwilling: " ist entwischt – auf deinem Stick liegt ein Zwilling",
    letzte: "Die letzten zwei bleiben im Riff",
    voll: "Dein Stick ist voll: höchstens zwei Fische",
    ordner: "Kein Börsenordner gefunden",
    fehler: "Das hat nicht geklappt",
    riffVoll: "Das Riff ist voll, komm gleich wieder",
    schonZurueck: "Du hast schon einen Fisch zurückgebracht",
    leer: "Auf deinem Stick ist kein Fisch",
    unlesbar: "Diese Fischdatei ist nicht lesbar",
    ohneMac: "Der Kescher braucht den Mac mit Börsenordner",
    modus: "Kescher: klicken fängt einen Fisch · B bringt einen zurück · Esc beendet",
  };
  const MAX_ERWACHSENE = 8;

  function naechster(orte, spalte, zeile, radius = 6) {
    if (!orte || !Number.isFinite(spalte) || !Number.isFinite(zeile)) return null;
    let bester = null, abstand = Infinity, tiefe = Infinity;
    for (const [nr, o] of orte) {
      const d = Math.hypot(o.spalte - spalte, 2 * (o.zeile - zeile));
      if (d > radius) continue;
      if (d < abstand - 1e-9 || (Math.abs(d - abstand) <= 1e-9 && o.tiefe < tiefe)) { bester = nr; abstand = d; tiefe = o.tiefe; }
    }
    return bester;
  }

  function zelleAusKlick(x, y, rechteck, spalten, zeilen, teil) {
    if (!rechteck || !(rechteck.width > 0) || !(rechteck.height > 0)) return null;
    return { spalte: (x - rechteck.left) / rechteck.width * spalten + (teil ? teil.spalte0 : 0),
      zeile: (y - rechteck.top) / rechteck.height * zeilen + (teil ? teil.zeile0 : 0) };
  }

  class Kescher {
    constructor(netz, szene, danach) {
      this.netz = netz; this.szene = szene; this.danach = danach || null;
      this.laeuft = false;
    }

    async fange(spalte, zeile) {
      const s = this.szene;
      if (this.laeuft || !s || !s.leben) return "";
      const nr = naechster(s.orte, spalte, zeile);
      const w = nr === null ? null : s.leben.erwachsene.find((x) => x.nr === nr);
      if (!w) return TEXT.daneben;
      if (s.leben.erwachsene.length <= 2) return TEXT.letzte;
      if (!s.kannFort(nr)) return w.name + TEXT.bleibt;
      this.laeuft = true;
      try {
        let e;
        try { e = await this.netz.fang(R3.alsDatei(w)); } catch (fehler) { return TEXT.ordner; }
        if (!e || !e.ok) return e && e.art === "voll" ? TEXT.voll : e && e.art === "ordner_fehlt" ? TEXT.ordner : TEXT.fehler;
        // Ist er inzwischen fort (gefressen, ausgezogen), ist er trotzdem auf dem Stick. Gibt ihn das Riff im letzten
        // Augenblick nicht her, gibt es ihn zweimal: das sagt die Meldung.
        if (!this.szene.nimm(nr) && w.ende === null) return w.name + TEXT.zwilling;
        if (this.danach) this.danach();
        return w.name + " ist im Kescher und auf deinem Stick";
      } finally { this.laeuft = false; }
    }

    async bringe() {
      const s = this.szene;
      if (this.laeuft || !s || !s.leben) return "";
      if (s.leben.erwachsene.length >= MAX_ERWACHSENE) return TEXT.riffVoll;
      this.laeuft = true;
      try {
        let e;
        try { e = await this.netz.rueck(); } catch (fehler) { return TEXT.ordner; }
        if (!e || !e.ok) {
          const art = e && e.art;
          return art === "schon_zurueck" ? TEXT.schonZurueck : art === "leer" ? TEXT.leer : art === "ungueltig" ? TEXT.unlesbar
            : art === "ordner_fehlt" ? TEXT.ordner : TEXT.fehler;
        }
        const daten = R3.ausDatei(e.daten);
        if (!daten) return TEXT.unlesbar;
        const w = this.szene.setzeEin(daten);
        if (!w) return TEXT.riffVoll;
        if (this.danach) this.danach();
        return w.name + " ist zurück im Riff";
      } finally { this.laeuft = false; }
    }
  }

  function browserNetz(abruf) {
    const hole = abruf || ((weg, opt) => wurzel.fetch(weg, opt));
    const kopf = { "Content-Type": "application/json" };
    const inhalt = async (antwort) => { try { return await antwort.json(); } catch (e) { return null; } };
    return {
      async fang(datei) {
        const a = await hole("/boerse/fang", { method: "POST", headers: kopf, body: JSON.stringify(datei) });
        const i = a.status === 201 ? null : await inhalt(a);
        return { ok: a.status === 201, art: a.status === 201 ? null : (i && i.art) || "fehler" };
      },
      async rueck() {
        const a = await hole("/boerse/rueck", { method: "POST", headers: kopf, body: "{}" });
        const i = await inhalt(a);
        return a.status === 200 ? { ok: true, daten: i, art: null } : { ok: false, daten: null, art: (i && i.art) || "fehler" };
      },
      async da() {
        try { return (await hole("/boerse/stand", { method: "GET" })).status === 200; } catch (e) { return false; }
      },
    };
  }

  const API = { naechster, zelleAusKlick, Kescher, browserNetz, KESCHER_TEXT: TEXT };
  if (typeof module !== "undefined" && module.exports) module.exports = API;
  else wurzel.Riff3D = Object.assign(wurzel.Riff3D || {}, API);
})(typeof window !== "undefined" ? window : this);
