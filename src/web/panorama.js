// panorama.js – die Seite des Riff-Panoramas: je Monitor ein Fenster, zusammen ein Riff.
// Nur Browser (panorama.html). Die Rechnung steckt in fenster.js, verbund.js und szene3d.js.
//
// Jedes Fenster meldet einmal je Sekunde, wo es steht und wie viele Zeichen es zeigt.
// LEITER (gewählt von der Bibliothek broadcast-channel): hört das Mikrofon, rechnet die Welt,
//   malt das ganze Panorama in ein Zeichenraster und schickt es je Bild an alle.
// ZUSCHAUER: schneiden ihren Teil aus dem Bild und malen ihn.
// Schließt der Leiter, übernimmt ein anderes Fenster mit einem frischen Riff.
(function () {
  "use strict";
  const R3 = window.Riff3D;
  const ZELLE_B = 8.4, ZELLE_H = 14, SCHRIFT = 12;   // Nennmaße einer Zeichenzelle (CSS-Pixel), wie am iPad
  const FFT = 2048, UMBAU_NACH_MS = 600;
  const suche = new URLSearchParams(location.search);
  const leinwand = document.getElementById("bild"), messDiv = document.getElementById("messen");
  const startDiv = document.getElementById("start"), hilfe = document.getElementById("hilfe");
  const maler = new R3.Maler(leinwand);
  const verbund = R3.verbinde();
  const dynamik = new R3.Dynamik();
  const zahl = (name, vorgabe) => { const v = parseFloat(localStorage.getItem(name)); return v > 0 ? v : vorgabe; };
  const regler = new R3.Pegelregler(zahl("riff.auto", 1));

  let zelleB = ZELLE_B, spalten = 0, zeilen = 0, eigen = null;   // eigenes Raster (Ausschnitt)
  let abgleich = { skala: 1, versatz: 0 };
  let szene = null, plan = null, planSchluessel = "", umbauAb = 0;
  let analyse = null, spektrum = null, abtastrate = 48000, mikroVersucht = false, gestartet = false;
  let demo = false, korrektur = zahl("riff.korrektur", 1), messen = suche.has("messen");
  let hinweis = "", hinweisBis = 0, letzteSpeicherung = 0;
  let neuesBild = null, letztesBild = 0;
  const demoRoh = new Uint8Array(FFT / 2);

  // --- eigenes Fenster: Größe, Feinabgleich, Meldung ---
  const merkName = () => "riff.fenster." + screenX + "," + screenY;
  function ladeAbgleich() {
    try {
      const a = JSON.parse(localStorage.getItem(merkName()) || "null");
      if (a && a.skala > 0 && Number.isFinite(a.versatz)) abgleich = { skala: a.skala, versatz: a.versatz };
    } catch (e) { /* kaputter Eintrag: Vorgabe */ }
  }
  function dpr() { const w = parseFloat(suche.get("dpr")); return w > 0 ? w : (window.devicePixelRatio || 1); }
  // Zellgröße, wie der Maler sie wirklich malt (ganze Gerätepixel), in CSS-Pixeln
  function zelle() {
    const d = dpr();
    return { b: Math.ceil(zelleB * abgleich.skala * d) / d, h: Math.ceil(ZELLE_H * abgleich.skala * d) / d };
  }
  function groesse() {
    const probe = document.createElement("canvas").getContext("2d");
    probe.font = SCHRIFT + "px ui-monospace, Menlo, monospace";
    zelleB = probe.measureText("M").width || ZELLE_B;
    const z = zelle();
    const s = Math.max(1, Math.floor(innerWidth / z.b)), ze = Math.max(1, Math.floor(innerHeight / z.h));
    if (s !== spalten || ze !== zeilen || !eigen) { spalten = s; zeilen = ze; eigen = new R3.Raster(s, ze); }
    const g = maler.groesse(spalten, zeilen, zelleB * abgleich.skala, ZELLE_H * abgleich.skala, dpr());
    leinwand.style.width = g.breite + "px";
    leinwand.style.height = g.hoehe + "px";
  }
  // Die Meldung trägt Nennmaße: so viele Zellen zu 8.4 × 14, wie dieses Fenster wirklich zeigt
  // (anordnung rechnet dann für jedes Fenster genau dessen Spalten und Zeilen aus).
  function melde() {
    if (document.hidden) return;   // verdeckt: dieses Fenster ruht (siehe sichtbar)
    verbund.melde({
      x: screenX, y: screenY / zelle().h * ZELLE_H, breite: (spalten + 0.5) * ZELLE_B, hoehe: (zeilen + 0.5) * ZELLE_H,
      skala: 1, versatz: abgleich.versatz,
    }, performance.now());
  }
  addEventListener("resize", () => { groesse(); melde(); });
  setInterval(() => { ladeAbgleichWennVerschoben(); melde(); }, 1000);
  let ort = "";
  function ladeAbgleichWennVerschoben() {
    if (merkName() === ort) return;
    ort = merkName(); ladeAbgleich(); groesse();
  }

  // --- Leiter: Mikrofon, Welt, Bild ---
  async function mikrofon() {
    const meldung = document.getElementById("meldung");
    if (!window.isSecureContext || !navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      meldung.textContent = "Der Browser erlaubt das Mikrofon hier nicht (nur über http://localhost). Demo läuft.";
      return;
    }
    const audio = new (window.AudioContext || window.webkitAudioContext)();
    audio.resume().catch(() => {});
    try {
      const strom = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
      });
      const a = audio.createAnalyser();
      a.fftSize = FFT; a.smoothingTimeConstant = 0.5; a.minDecibels = -85; a.maxDecibels = -25;
      spektrum = new Uint8Array(a.frequencyBinCount);
      abtastrate = audio.sampleRate;
      audio.createMediaStreamSource(strom).connect(a);
      analyse = a;
      const weiter = () => { if (!document.hidden && audio.state !== "running" && audio.state !== "closed") audio.resume().catch(() => {}); };
      audio.onstatechange = weiter;
      document.addEventListener("pointerdown", weiter);
      for (const spur of strom.getAudioTracks()) spur.addEventListener("ended", () => { analyse = null; });
    } catch (e) {
      audio.close().catch(() => {});
      meldung.textContent = "Kein Mikrofon (" + e.name + "). Demo läuft.";
    }
  }
  // Das Mikrofon braucht einen Klick in diesem Fenster (Starten): erst dann und nur beim Leiter.
  function mikrofonWennLeiter() {
    if (!verbund.istLeiter || !gestartet || mikroVersucht) return;
    mikroVersucht = true;
    mikrofon();
  }

  function planeNeu(jetzt) {
    const liste = Array.from(verbund.fenster.values());
    const schluessel = liste.map((f) => [f.id, f.x, Math.round(f.y), f.breite, f.hoehe, f.versatz].join(":")).sort().join("|");
    if (schluessel === planSchluessel) return;
    planSchluessel = schluessel;
    plan = R3.anordnung(liste, ZELLE_B, ZELLE_H);
    if (szene && szene.spalten === plan.spalten && szene.zeilen === plan.zeilen) szene.ein.monitore = R3.monitore(plan);
    else if (!umbauAb) umbauAb = szene ? jetzt + UMBAU_NACH_MS : jetzt;   // erst bauen, wenn die Fenster zur Ruhe gekommen sind
  }
  function baueSzene() {
    umbauAb = 0;
    if (!plan || plan.spalten < 1 || plan.zeilen < 1) { R3.merke(szene, localStorage); szene = null; return; }
    // Fisch-Börse: der Bestand zieht in die neue Szene um; ein neuer Leiter liest ihn aus dem Speicher
    const bo = R3.boerseOptionen(location.search, localStorage);
    if (szene && szene.leben) bo.stand = szene.leben.sichern();
    szene = new R3.Szene3D(plan.spalten, plan.zeilen, 7, Object.assign(bo, { panorama: true, monitore: R3.monitore(plan), laichenSchnell: suche.has("laichen") ? 10 : 0 }));
  }

  function korrigiere(f) {
    korrektur = Math.max(0.25, Math.min(4, korrektur * f));
    localStorage.setItem("riff.korrektur", korrektur.toFixed(3));
    hinweis = "Empfindlichkeit " + (f > 1 ? "hoeher" : "niedriger") + ": Korrektur x" + korrektur.toFixed(2);
    hinweisBis = performance.now() + 1500;
  }
  // Tasten, die für alle gelten: G in jedem Fenster, D + − nur beim Leiter
  function wirke(taste) {
    if (taste === "g") maler.leuchten = !maler.leuchten;
    else if (!verbund.istLeiter) return;
    else if (taste === "d") demo = !demo;
    else if (taste === "+") korrigiere(1.25);
    else if (taste === "-") korrigiere(1 / 1.25);
  }

  let meinTeilJetzt = null;      // Ausschnitt dieses Fensters im ganzen Bild (für den Kescher)
  function meinTeil(teile) { for (const t of teile) if (t.id === verbund.id) return t; return null; }

  let vorher = performance.now(), start = vorher;
  let mRechnen = 0, mMalen = 0, mAnzahl = 0, mStart = vorher, mSenden = 0, mAlter = 0, mBilder = 0;
  function leite(jetzt, dt) {
    if (verbund.aufraeumen(jetzt)) planSchluessel = "";
    if (!verbund.bereit) return false;   // neuer Leiter: erst eine Meldungsrunde abwarten (verbund.js)
    planeNeu(jetzt);
    if (umbauAb && jetzt >= umbauAb) baueSzene();
    if (!szene) return false;
    let roh;
    // Die Demo läuft nur auf Taste D. Ohne Mikrofon und ohne Demo hört das Riff Stille: die Tiere schwimmen frei.
    const ohneMikro = demo || !analyse;
    if (demo) {
      R3.demoFestival((jetzt - start) / 1000, demoRoh, 48000, FFT);
      roh = R3.baender(demoRoh, 48000, FFT);
      szene.quelle = "Demo   H = Hilfe";
    } else if (!analyse) {
      demoRoh.fill(0);
      roh = R3.baender(demoRoh, 48000, FFT);
      szene.quelle = "Kein Mikrofon (Starten, Erlauben)  D = Demo   H = Hilfe";
    } else {
      analyse.getByteFrequencyData(spektrum);
      roh = R3.baender(spektrum, abtastrate, FFT);
      regler.schritt(dt, roh, dynamik.z);
      if (jetzt - letzteSpeicherung > 5000) { localStorage.setItem("riff.auto", regler.auto.toFixed(3)); letzteSpeicherung = jetzt; }
      szene.quelle = jetzt < hinweisBis ? hinweis
        : "Mikrofon  Empfindlichkeit auto x" + regler.auto.toFixed(1) + " Korrektur x" + korrektur.toFixed(2) + "   H = Hilfe";
    }
    const k = dynamik.schritt(dt, roh, ohneMikro ? 1 : regler.auto * korrektur);
    szene.schritt(dt, k);
    const r = szene.bild();
    const bild = { spalten: r.spalten, zeilen: r.zeilen, zeichen: r.zeichen, farbe: r.farbe, art: r.art,
      glut: szene.glut, licht: szene.licht, teile: plan.teile, gesendet: Date.now() };
    // Fisch-Börse: Register alle 2 s an alle Fenster, Bestand alle 5 s in den Speicher
    if (szene.leben && jetzt - standGesendet > 2000) {
      standGesendet = jetzt;
      registerStand = R3.registerZeilen(szene.leben.register, szene.leben.zeit);
      verbund.sendeStand(registerStand);
      registerZeigen();
    }
    if (szene.leben && jetzt - boerseGemerkt > 5000) { boerseGemerkt = jetzt; R3.merke(szene, localStorage); }
    const s0 = performance.now();
    verbund.sendeBild(bild);
    mSenden += performance.now() - s0;
    const teil = meinTeil(plan.teile);
    meinTeilJetzt = teil;
    if (!teil) return false;
    R3.schneide(bild, teil, eigen);
    eigen.text(0, zeilen - 1, szene.info + "  " + verbund.fenster.size + " Fenster", R3.FARBEN.text[0]);
    return bild;
  }

  function schau() {
    if (!neuesBild) return false;
    const bild = neuesBild, teil = meinTeil(bild.teile);
    meinTeilJetzt = teil;
    neuesBild = null;
    if (bild.gesendet > 0) { mAlter += Date.now() - bild.gesendet; mBilder++; }
    if (!teil) return false;
    R3.schneide(bild, teil, eigen);
    return bild;
  }

  function schritt(jetzt) {
    const dt = Math.min(0.1, (jetzt - vorher) / 1000);
    vorher = jetzt;
    const t0 = performance.now();
    const bild = verbund.istLeiter ? leite(jetzt, dt) : schau();
    const t1 = performance.now();
    if (bild) { maler.male(eigen, bild.glut, bild.licht); letztesBild = jetzt; }
    const t2 = performance.now();
    mAnzahl++; mRechnen += t1 - t0; mMalen += t2 - t1;   // rechnen enthält das Senden; es wird unten abgezogen
    if (jetzt - mStart >= 1000) {
      if (messen) {
        // Leiter: Bilder/s, Rechnen, Senden, Malen, Dichte. Zuschauer: Bilder/s, Malen, Alter des Bildes beim Eintreffen.
        const bps = Math.round(mAnzahl * 1000 / (jetzt - mStart)), ms = (x) => (x / mAnzahl).toFixed(1);
        messDiv.textContent = (verbund.istLeiter
          ? "Leiter  " + bps + " Bilder/s  rechnen " + ms(mRechnen - mSenden) + "  senden " + ms(mSenden) + "  malen " + ms(mMalen) +
            "  dichte " + (szene ? szene.dichte.toFixed(2) : "-")
          : "Zuschauer  " + bps + " Bilder/s  malen " + ms(mMalen) + "  alter " + (mBilder ? (mAlter / mBilder).toFixed(0) : "-") + " ms") +
          "  " + spalten + "x" + zeilen +
          (plan && verbund.istLeiter ? "  gesamt " + plan.spalten + "x" + plan.zeilen : "") + "  x " + screenX + " y " + screenY;
      }
      mAnzahl = 0; mRechnen = 0; mMalen = 0; mSenden = 0; mAlter = 0; mBilder = 0; mStart = jetzt;
    }
    requestAnimationFrame(schritt);
  }

  // --- Verbund ---
  verbund.aufBild((b) => { if (!verbund.istLeiter) neuesBild = b; });
  addEventListener("pagehide", () => { if (verbund.istLeiter) R3.merke(szene, localStorage); verbund.abmelden(); });   // die anderen schließen sofort die Lücke
  verbund.aufTaste(wirke);
  verbund.aufStand((s) => { if (!verbund.istLeiter) { registerStand = s; registerZeigen(); } });
  verbund.aufLeiter(() => { planSchluessel = ""; szene = null; umbauAb = 0; neuesBild = null; start = performance.now(); mikrofonWennLeiter(); });
  verbund.aufDoppelt(() => location.reload());
  // Ein verdecktes Fenster (anderer Tab, minimiert, ganz überdeckt) hält der Browser an: es darf nicht leiten,
  // sonst bleiben alle anderen schwarz. Es gibt die Leitung ab und meldet sich erst wieder, wenn es sichtbar ist.
  function sichtbar() {
    if (document.hidden) { if (verbund.istLeiter) R3.merke(szene, localStorage); verbund.ruhe(); szene = null; neuesBild = null; }
    else { verbund.wecke(); planSchluessel = ""; melde(); }
  }
  document.addEventListener("visibilitychange", sichtbar);

  // --- Bedienung ---
  function starten() {
    gestartet = true;
    startDiv.style.display = "none";
    if (document.documentElement.requestFullscreen && !suche.has("fenster")) document.documentElement.requestFullscreen().catch(() => {});
    try { if (navigator.wakeLock) navigator.wakeLock.request("screen").catch(() => {}); } catch (e) { /* egal */ }
    mikrofonWennLeiter();
  }
  document.getElementById("los").addEventListener("click", starten);
  // Register der Fisch-Börse (Taste R): jedes Fenster zeigt den letzten Stand des Leiters
  const registerDiv = document.getElementById("register");
  let registerStand = null, standGesendet = 0, boerseGemerkt = 0;
  function registerZeigen() { if (registerStand && registerDiv.style.display === "block") R3.zeigeZeilen(registerDiv, registerStand); }
  const registerUmschalten = () => { registerDiv.style.display = registerDiv.style.display === "block" ? "none" : "block"; registerZeigen(); };
  const hilfeUmschalten = () => { hilfe.style.display = hilfe.style.display === "flex" ? "none" : "flex"; };
  // Kescher (Shift+H) in jedem Fenster: der Klick geht als Zelle des ganzen Panoramas an den Leiter, der fängt und
  // seine Meldung an alle schickt. Ohne Börsenordner am Server gibt es nur einen Hinweis.
  const kescherZeile = document.getElementById("kescherzeile"), netz = R3.browserNetz();
  const kescher = new R3.Kescher(netz, null, () => R3.merke(szene, localStorage));
  let kescherAn = false, meldungBis = 0, meldungText = "";
  function zeile() {
    const text = performance.now() < meldungBis ? meldungText : kescherAn ? R3.KESCHER_TEXT.modus : "";
    kescherZeile.textContent = text;
    kescherZeile.style.display = text ? "block" : "none";
  }
  function zeigeMeldung(text) {
    if (!text) return;
    meldungText = text; meldungBis = performance.now() + 4000;
    zeile(); setTimeout(zeile, 4100);
  }
  const fuerAlle = (text) => { if (text) { zeigeMeldung(text); verbund.sendeMeldung(text); } };
  function fuehreFang(z) { if (verbund.istLeiter && szene) { kescher.szene = szene; kescher.fange(z.spalte, z.zeile).then(fuerAlle); } }
  function fuehreBring() { if (verbund.istLeiter && szene) { kescher.szene = szene; kescher.bringe().then(fuerAlle); } }
  verbund.aufFang(fuehreFang); verbund.aufBring(fuehreBring); verbund.aufMeldung(zeigeMeldung);
  function kescherSetzen(an) { kescherAn = an; document.body.classList.toggle("kescher", an); zeile(); }
  function kescherUmschalten() {
    if (kescherAn) return kescherSetzen(false);
    netz.da().then((da) => { if (da) kescherSetzen(true); else zeigeMeldung(R3.KESCHER_TEXT.ohneMac); });
  }
  leinwand.addEventListener("click", (e) => {
    if (!kescherAn) return hilfeUmschalten();
    const z = R3.zelleAusKlick(e.clientX, e.clientY, leinwand.getBoundingClientRect(), spalten, zeilen, meinTeilJetzt);
    if (!z) return;
    if (verbund.istLeiter) fuehreFang(z); else verbund.sendeFang(z);
  });
  hilfe.addEventListener("click", hilfeUmschalten);
  addEventListener("keydown", (e) => {
    const neu = R3.feinabgleich(abgleich, e.key);
    if (neu !== abgleich) {
      e.preventDefault();
      abgleich = neu;
      localStorage.setItem(merkName(), JSON.stringify(abgleich));
      groesse(); melde();
      return;
    }
    if (e.key === "H" && e.shiftKey) { kescherUmschalten(); return; }      // vor dem Kleinschreiben: H allein ist die Hilfe
    if (kescherAn && e.key === "Escape") { kescherSetzen(false); return; }
    if (kescherAn && e.key.toLowerCase() === "b") { if (verbund.istLeiter) fuehreBring(); else verbund.sendeBring(); return; }
    let k = e.key.toLowerCase();
    if (k === "=") k = "+"; else if (k === "−") k = "-";
    if (k === "d" || k === "+" || k === "-" || k === "g") { wirke(k); verbund.sendeTaste(k); }
    else if (k === "m") { messen = !messen; messDiv.style.display = messen ? "block" : "none"; }
    else if (k === "h" || k === "?") hilfeUmschalten();
    else if (k === "r") registerUmschalten();
    else if (k === "f" && document.documentElement.requestFullscreen) document.documentElement.requestFullscreen().catch(() => {});
  });

  ladeAbgleichWennVerschoben();
  groesse();
  if (document.hidden) verbund.ruhe();   // verdeckt geöffnet (Tab im Hintergrund): gar nicht erst mitmachen
  melde();
  if (messen) messDiv.style.display = "block";
  if (suche.get("glanz") === "0") maler.leuchten = false;
  if (suche.has("demo")) { demo = true; gestartet = true; mikroVersucht = true; startDiv.style.display = "none"; }
  requestAnimationFrame(schritt);
})();
