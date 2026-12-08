// zuhause.js – Texte der Seite zuhause.html in sechs Sprachen und die Zeile über dem Fisch vom Stick.
// Läuft im Browser (window.Riff3D) und unter Node (require) für die Tests.
//
//   sprache(navigatorLanguage) → "de" | "en" | "fr" | "es" | "zh" | "ru" (sonst "en")
//   TEXTE[sprache]             alle Texte der Seite
//   zeile(wahl, zuhause, sprache) → Text: Name, Generation, warum dieser Fisch, Begleiter.
//     wahl = Antwort von GET /zuhause/fisch, zuhause = szene.zuhause. Die Seite setzt den Text mit textContent.
(function (wurzel) {
  "use strict";

  const SPRACHEN = Object.freeze(["de", "en", "fr", "es", "zh", "ru"]);

  const TEXTE = Object.freeze({
    de: { start: "Antippen zum Starten", mikrofon: "Dein Fisch tanzt zu den Geräuschen im Raum. Der Browser fragt dafür nach dem Mikrofon: bitte Erlauben. Der Ton bleibt auf diesem Gerät.",
      demo: "Ohne Mikrofon: Demo starten", leer: "Auf dem Stick ist noch kein Fisch. Hol dir einen im Club!", fehlt: "Der Stick ist nicht da. Bitte einstecken und die Seite neu laden.",
      generation: "Generation", zufall: "zufällig gewählt", frisch: "frisch aus dem Club", bleibt: "dein Fisch", mit: "mit", hilfe: "D = Demo   F = Vollbild   H = Hilfe" },
    en: { start: "Tap to start", mikrofon: "Your fish dances to the sounds in the room. The browser will ask for the microphone: please allow it. The sound stays on this device.",
      demo: "Without microphone: start demo", leer: "There is no fish on the stick yet. Get one at the club!", fehlt: "The stick is missing. Please plug it in and reload the page.",
      generation: "generation", zufall: "chosen at random", frisch: "fresh from the club", bleibt: "your fish", mit: "with", hilfe: "D = demo   F = full screen   H = help" },
    fr: { start: "Touchez pour démarrer", mikrofon: "Ton poisson danse au son de la pièce. Le navigateur demande l’accès au micro : merci d’autoriser. Le son reste sur cet appareil.",
      demo: "Sans micro : lancer la démo", leer: "Il n’y a pas encore de poisson sur la clé. Va en chercher un au club !", fehlt: "La clé est absente. Branche-la et recharge la page.",
      generation: "génération", zufall: "choisi au hasard", frisch: "tout juste venu du club", bleibt: "ton poisson", mit: "avec", hilfe: "D = démo   F = plein écran   H = aide" },
    es: { start: "Toca para empezar", mikrofon: "Tu pez baila con los sonidos de la sala. El navegador pedirá el micrófono: por favor, permítelo. El sonido se queda en este dispositivo.",
      demo: "Sin micrófono: iniciar demo", leer: "Todavía no hay ningún pez en la memoria USB. ¡Consigue uno en el club!", fehlt: "Falta la memoria USB. Conéctala y recarga la página.",
      generation: "generación", zufall: "elegido al azar", frisch: "recién traído del club", bleibt: "tu pez", mit: "con", hilfe: "D = demo   F = pantalla completa   H = ayuda" },
    zh: { start: "点击开始", mikrofon: "你的鱼会随着房间里的声音跳舞。浏览器会请求使用麦克风：请允许。声音只留在这台设备上。",
      demo: "没有麦克风：开始演示", leer: "U 盘里还没有鱼。去俱乐部领一条吧！", fehlt: "找不到 U 盘。请插上后重新加载页面。",
      generation: "第几代", zufall: "随机选择", frisch: "刚从俱乐部带回", bleibt: "你的鱼", mit: "和", hilfe: "D = 演示   F = 全屏   H = 帮助" },
    ru: { start: "Нажмите, чтобы начать", mikrofon: "Твоя рыбка танцует под звуки в комнате. Браузер спросит доступ к микрофону: пожалуйста, разреши. Звук остаётся на этом устройстве.",
      demo: "Без микрофона: запустить демо", leer: "На флешке пока нет рыбки. Возьми её в клубе!", fehlt: "Флешка не найдена. Вставь её и обнови страницу.",
      generation: "поколение", zufall: "выбрана случайно", frisch: "только что из клуба", bleibt: "твоя рыбка", mit: "с", hilfe: "D = демо   F = полный экран   H = помощь" },
  });

  function sprache(tag) {
    const s = typeof tag === "string" ? tag.slice(0, 2).toLowerCase() : "";
    return SPRACHEN.indexOf(s) >= 0 ? s : "en";
  }

  function zeile(wahl, zuhause, spr) {
    const t = TEXTE[sprache(spr)];
    const grund = wahl && (wahl.grund === "frisch" || wahl.grund === "zufall") ? t[wahl.grund] : t.bleibt;
    let z = zuhause.name + " · " + t.generation + " " + zuhause.generation + " · " + grund;
    if (zuhause.begleiter) z += " · " + t.mit + " " + zuhause.begleiter;
    return z;
  }

  const API = { SPRACHEN, TEXTE, sprache, zeile };
  if (typeof module !== "undefined" && module.exports) module.exports = API;
  else wurzel.Riff3D = Object.assign(wurzel.Riff3D || {}, API);
})(typeof window !== "undefined" ? window : globalThis);
