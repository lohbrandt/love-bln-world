// register.js – Geburten- und Sterberegister der Fisch-Börse als Text, dazu Schalter und Speicher der Börse.
// Läuft im Browser (window.Riff3D) und unter Node (require) für die Tests.
//
// registerZeilen(register, zeit) → { kopf, zeilen }   register = leben.register, zeit = leben.zeit
//   kopf    „lebend 6 · geboren 31 · gestorben 25 · Generation 4“
//   zeilen  höchstens 40, Lebende zuerst, sonst neueste zuerst:
//           „#17 Ayo · Gen 2 · von #9 Mika und #12 Noor · geboren vor 12 min · 2 Paarungen · lebt“
//           „#14 Sora · Gen 1 · von #3 Kim und #5 Juno · Raubfisch nach 23 min“   (Wanderschaft, Angler, mitgenommen)
//           ohne Eltern „zugewandert“ bzw. „zurückgekehrt“ (mit dem Kescher mitgenommen und wiedergebracht)
// zeigeRegister(element, register, zeit, dokument = document)   schreibt Kopf, Zeilen und den Hinweis als Text
//   (textContent, nie HTML: Namen kommen auch aus Dateien von außen).
// boerseOptionen(suche, speicher) → { boerse, boerseSchnell, stand }   aus location.search und localStorage:
//   die Börse ist immer an, „?boerse=0“ schaltet sie ab, „?boerse“ lässt sie zehnmal so schnell laufen.
// merke(szene, speicher) → bool   schreibt szene.leben.sichern() nach localStorage["riff.boerse"].
(function (wurzel) {
  "use strict";

  const R3 = typeof require === "function" ? require("./leben.js") : wurzel.Riff3D;
  const MAX_ZEILEN = 40, SCHLUESSEL = "riff.boerse";
  const ENDE = { wanderschaft: "Wanderschaft", raubfisch: "Raubfisch", angler: "Angler", mitgenommen: "mitgenommen" };
  const minuten = (s) => Math.max(0, Math.round((Number.isFinite(s) ? s : 0) / 60));

  function registerZeilen(register, zeit) {
    const r = register && typeof register === "object" ? register : {};
    const alle = (Array.isArray(r.eintraege) ? r.eintraege : []).filter((w) => w && typeof w === "object" && Number.isFinite(w.nr));
    const zahl = (v) => (Number.isFinite(v) ? v : 0);
    const kopf = "lebend " + zahl(r.lebend) + " · geboren " + zahl(r.geboren) + " · gestorben " + zahl(r.gestorben) +
      " · Generation " + zahl(r.hoechsteGeneration);
    const namen = new Map();
    for (const w of alle) namen.set(w.nr, w.name);
    const elter = (nr) => "#" + nr + (namen.has(nr) ? " " + namen.get(nr) : "");
    const lebende = alle.filter((w) => w.ende == null), beendete = alle.filter((w) => w.ende != null);
    const zeilen = [];
    for (const w of lebende.concat(beendete)) {
      if (zeilen.length >= MAX_ZEILEN) break;
      const herkunft = w.elterA != null && w.elterB != null ? "von " + elter(w.elterA) + " und " + elter(w.elterB)
        : w.zurueck ? "zurückgekehrt" : "zugewandert";
      let z = "#" + w.nr + " " + w.name + " · Gen " + zahl(w.generation) + " · " + herkunft;
      if (w.ende == null) {
        z += " · " + (w.elterA != null ? "geboren" : "im Riff") + " vor " + minuten(zeit - w.geboren) + " min";
        if (w.paarungen > 0) z += " · " + w.paarungen + (w.paarungen === 1 ? " Paarung" : " Paarungen");
        z += " · lebt";
      } else z += " · " + (ENDE[w.ende] || "fort") + " nach " + minuten(w.endeZeit - w.geboren) + " min";
      zeilen.push(z);
    }
    return { kopf, zeilen };
  }

  function zeigeRegister(element, register, zeit, dokument) {
    const d = dokument || wurzel.document, e = registerZeilen(register, zeit);
    zeigeZeilen(element, e, d);
  }

  // { kopf, zeilen } als Text ins Element (auch für den Stand, den der Leiter an die anderen Fenster schickt).
  function zeigeZeilen(element, e, dokument) {
    const d = dokument || wurzel.document;
    element.textContent = "";
    const zeile = (art, text) => { const k = d.createElement(art); k.textContent = text; element.appendChild(k); };
    zeile("h3", e.kopf);
    for (const z of e.zeilen) zeile("div", z);
    zeile("p", R3.HINWEIS);
  }

  function boerseOptionen(suche, speicher) {
    const teile = String(suche || "").replace(/^\?/, "").split("&");
    const aus = teile.indexOf("boerse=0") >= 0;
    const schnell = !aus && teile.some((t) => t === "boerse" || (t.startsWith("boerse=") && t !== "boerse=0"));
    let stand = null;
    if (!aus && speicher) { try { stand = speicher.getItem(SCHLUESSEL); } catch (e) { stand = null; } }
    return { boerse: !aus, boerseSchnell: schnell, stand: typeof stand === "string" ? stand : null };
  }

  function merke(szene, speicher) {
    if (!szene || !szene.leben || !speicher) return false;
    try { speicher.setItem(SCHLUESSEL, szene.leben.sichern()); return true; } catch (e) { return false; }
  }

  const API = { registerZeilen, zeigeRegister, zeigeZeilen, boerseOptionen, merke };
  if (typeof module !== "undefined" && module.exports) module.exports = API;
  else wurzel.Riff3D = Object.assign(wurzel.Riff3D || {}, API);
})(typeof window !== "undefined" ? window : this);
