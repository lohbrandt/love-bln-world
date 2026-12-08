// Hält die Seite auf dem iPad vor: nach dem ersten Laden läuft das Riff auch,
// wenn iSH (der kleine Webserver) nicht mehr läuft. Neue Fassung: STAND erhöhen.
const STAND = "riff-3d-24";
const DATEIEN = ["./", "index.html", "riff.js", "welt.js", "klang.js", "raum.js", "raster.js", "fisch3d.js", "anemone3d.js", "qualle3d.js", "seepferd3d.js", "yuka.min.js", "bewegung.js", "tanz.js", "seepferde.js", "seestern3d.js", "verhalten.js", "stimmung.js", "begegnung.js", "brut.js", "leben.js", "boerse.js", "jagd.js", "szene3d.js", "register.js", "kescher.js", "maler.js", "quallen.html", "quallen.js", "quallen-netz.js", "leuchtbild.js"];
const FRIST_MS = 1500;

// Erst das Netz, damit Seite und Module immer aus derselben Fassung stammen (Vorrat zuerst
// mischte nach jedem "ipad web" neue Seite mit alten Modulen). Ist iSH eingefroren, hängt die
// Anfrage an localhost ewig: nach FRIST_MS gilt der Vorrat, Parameter wie ?messen zählen nicht.
async function antworte(anfrage, vorrat, netz, frist) {
  let uhr;
  const ablauf = new Promise((_, nein) => { uhr = setTimeout(() => nein(new Error("Frist")), frist); });
  try {
    const antwort = await Promise.race([netz(anfrage), ablauf]);
    if (antwort && antwort.ok) {
      Promise.resolve(vorrat.put(anfrage, antwort.clone())).catch(() => {});
      return antwort;
    }
    return (await vorrat.match(anfrage, { ignoreSearch: true })) || antwort;
  } catch (fehler) {
    const alt = await vorrat.match(anfrage, { ignoreSearch: true });
    if (alt) return alt;
    throw fehler;
  } finally {
    clearTimeout(uhr);
  }
}

// Börsenordner (/boerse/…) und Stick zu Hause (/zuhause/…, riff_server.py) sind kein Teil der Seite: Ihre Antworten gelten nur im Augenblick
// (Stick gezogen, Ordner voll) und dürfen nie aus dem Vorrat kommen.
function zustaendig(methode, adresse) {
  if (methode !== "GET") return false;
  let pfad = "";
  try { pfad = new URL(adresse).pathname; } catch (fehler) { return true; }
  return !pfad.startsWith("/boerse/") && !pfad.startsWith("/zuhause/");
}

if (typeof module !== "undefined" && module.exports) {
  module.exports = { antworte, zustaendig, STAND, DATEIEN };
} else {
  self.addEventListener("install", (e) => {
    e.waitUntil(caches.open(STAND).then((c) => c.addAll(DATEIEN.map((d) => new Request(d, { cache: "reload" }))))
      .then(() => self.skipWaiting()));
  });

  self.addEventListener("activate", (e) => {
    e.waitUntil(caches.keys().then((alle) => Promise.all(alle.filter((k) => k !== STAND).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()));
  });

  self.addEventListener("fetch", (e) => {
    if (!zustaendig(e.request.method, e.request.url)) return;
    e.respondWith(caches.open(STAND).then((c) => antworte(e.request, c, (r) => fetch(r, { cache: "no-store" }), FRIST_MS)));
  });
}
