// pflege.js – Pflegen, Altern, Sterben und Sehnsucht des Fischs zu Hause (Tamagotchi), Texte in sechs Sprachen.
// Läuft im Browser (window.Riff3D.Pflege) und unter Node (require) für die Tests.
//
// DATENSCHUTZ (RFC 0001, Anonymität): gezählt wird nur in ganzen Kalendertagen ("JJJJ-MM-TT"), nie mit Uhrzeit.
//   Der Zustand liegt nur im Browser des eigenen Geräts (zuhause.html, localStorage), nicht auf dem Stick und nicht
//   beim Server, und nur für die höchstens zwei Fische eines Sticks. Schlüssel ist der Dateiname auf dem Stick.
//
// REGELN (alle Zahlen in Tagen)
//   Ankunft: ein unbekannter Fisch ist frisch aus dem Club, satt und hat frisches Wasser (seit = futter = wasser = heute).
//   Pflege:  Füttern und Wasser wechseln (Regel 1: Es gibt Wasser) braucht er einmal am Tag.
//            1 Tag ohne → "bedarf", ab SCHWACH_AB → "schwach" (tanzt müde), ab TOD_PFLEGE → "tot" (todesgrund "pflege").
//   Alter:   LEBEN Tage nach dem letzten Club → "tot" (todesgrund "alter"). Jung wird ein Fisch nur im Club: ein Fisch,
//            der aus dem Club kommt, hat einen neuen Dateinamen und fängt bei Tag 0 an.
//   Sehnsucht: ab SEHNSUCHT_AB Tagen ohne Club 1, ab SEHNSUCHT_SEHR 2. Wochenende = Freitag, Samstag, Sonntag.
//   Lust (0…1): wie stark der Fisch zur Musik tanzt (daempfe).
//
//   tag(datum) → "JJJJ-MM-TT"         tageZwischen(a, b) → ganze Tage von a bis b
//   lade(text) → speicher             ankunft(speicher, datei, heute) → speicher
//   pflege(speicher, datei, "futter" | "wasser", heute) → speicher   (Eingaben werden nicht verändert)
//   zustand(eintrag, heute) → { stufe "gut" | "bedarf" | "schwach" | "tot", todesgrund, tageSeitClub, hunger, durst,
//                               sehnsucht 0 | 1 | 2, wochenende, lust }
//   meldung(name, zustand, sprache), sehnsuchtText(name, zustand, sprache) → reiner Text (die Seite setzt textContent)
//   daempfe(klang, lust) → Klang mit leiserem Tanz
(function (wurzel) {
  "use strict";

  const LEBEN = 365, SCHWACH_AB = 3, TOD_PFLEGE = 30, SEHNSUCHT_AB = 7, SEHNSUCHT_SEHR = 28, MAX_FISCHE = 2;
  const TANZEN = "https://ra.co/events/de/berlin";
  const DATEI = /^fisch-[0-9a-z]{8}\.json$/;
  const TAG = /^(\d{4})-(\d{2})-(\d{2})$/;
  const FELDER = Object.freeze(["seit", "futter", "wasser"]);

  const TEXTE = Object.freeze({
    de: { futter: "Füttern", wasser: "Wasser wechseln", tanzen: "Wo kann ich tanzen gehen?", tanzenZiel: "RA-Event-Guide Berlin, öffnet eine Seite im Netz",
      satt: "{name} ist satt und hat frisches Wasser.", beides: "{name} hat Hunger und braucht frisches Wasser. Füttere ihn und wechsle das Wasser.",
      hunger: "{name} hat Hunger. Füttere ihn.", durst: "{name} braucht frisches Wasser. Wechsle das Wasser.",
      schwach: "{name} ist schwach: {n} Tage ohne Pflege. Füttern und frisches Wasser machen ihn wieder munter.",
      totPflege: "{name} ist gestorben, weil er zu lange ohne Pflege war. Auf dem Stick bleibt er erhalten. Im Club bekommst du einen neuen Fisch.",
      totAlter: "{name} ist gestorben: Ein Fisch lebt ein Jahr und wird nur im Club wieder jung. Auf dem Stick bleibt er erhalten. Im Club bekommst du einen neuen Fisch.",
      schonFutter: "{name} ist für heute schon satt.", schonWasser: "Das Wasser von {name} ist heute schon frisch.",
      sehnsucht: "{name} sehnt sich nach dem Club: {n} Tage nicht getanzt.", sehnsuchtSehr: "{name} sehnt sich sehr nach dem Club: {n} Tage nicht getanzt.",
      wochenende: "Endlich Wochenende, ich will tanzen! ({name})" },
    en: { futter: "Feed", wasser: "Change the water", tanzen: "Where can I go dancing?", tanzenZiel: "RA event guide Berlin, opens a page on the web",
      satt: "{name} is fed and has fresh water.", beides: "{name} is hungry and needs fresh water. Feed it and change the water.",
      hunger: "{name} is hungry. Feed it.", durst: "{name} needs fresh water. Change the water.",
      schwach: "{name} is weak: {n} days without care. Food and fresh water will perk it up again.",
      totPflege: "{name} has died because it went too long without care. It stays on the stick. You can get a new fish at the club.",
      totAlter: "{name} has died: a fish lives for one year and only gets young again at the club. It stays on the stick. You can get a new fish at the club.",
      schonFutter: "{name} has already eaten today.", schonWasser: "{name}'s water is already fresh today.",
      sehnsucht: "{name} longs for the club: {n} days without dancing.", sehnsuchtSehr: "{name} longs badly for the club: {n} days without dancing.",
      wochenende: "Finally the weekend, I want to dance! ({name})" },
    fr: { futter: "Nourrir", wasser: "Changer l’eau", tanzen: "Où aller danser ?", tanzenZiel: "Guide des soirées RA Berlin, ouvre une page sur le web",
      satt: "{name} a mangé et a de l’eau fraîche.", beides: "{name} a faim et a besoin d’eau fraîche. Nourris-le et change l’eau.",
      hunger: "{name} a faim. Nourris-le.", durst: "{name} a besoin d’eau fraîche. Change l’eau.",
      schwach: "{name} est faible : {n} jours sans soins. À manger et de l’eau fraîche le remettront d’aplomb.",
      totPflege: "{name} est mort, car il est resté trop longtemps sans soins. Il reste sur la clé. Au club, tu peux avoir un nouveau poisson.",
      totAlter: "{name} est mort : un poisson vit un an et ne rajeunit qu’au club. Il reste sur la clé. Au club, tu peux avoir un nouveau poisson.",
      schonFutter: "{name} a déjà mangé aujourd’hui.", schonWasser: "L’eau de {name} est déjà fraîche aujourd’hui.",
      sehnsucht: "{name} a envie du club : {n} jours sans danser.", sehnsuchtSehr: "{name} a très envie du club : {n} jours sans danser.",
      wochenende: "Enfin le week-end, je veux danser ! ({name})" },
    es: { futter: "Dar de comer", wasser: "Cambiar el agua", tanzen: "¿Dónde puedo ir a bailar?", tanzenZiel: "Guía de eventos de RA Berlín, abre una página en la web",
      satt: "{name} ha comido y tiene agua fresca.", beides: "{name} tiene hambre y necesita agua fresca. Dale de comer y cambia el agua.",
      hunger: "{name} tiene hambre. Dale de comer.", durst: "{name} necesita agua fresca. Cambia el agua.",
      schwach: "{name} está débil: {n} días sin cuidados. Comida y agua fresca lo animarán de nuevo.",
      totPflege: "{name} ha muerto porque pasó demasiado tiempo sin cuidados. Se queda en la memoria USB. En el club puedes conseguir un pez nuevo.",
      totAlter: "{name} ha muerto: un pez vive un año y solo rejuvenece en el club. Se queda en la memoria USB. En el club puedes conseguir un pez nuevo.",
      schonFutter: "{name} ya ha comido hoy.", schonWasser: "El agua de {name} ya está fresca hoy.",
      sehnsucht: "{name} echa de menos el club: {n} días sin bailar.", sehnsuchtSehr: "{name} echa mucho de menos el club: {n} días sin bailar.",
      wochenende: "¡Por fin fin de semana, quiero bailar! ({name})" },
    zh: { futter: "喂食", wasser: "换水", tanzen: "我可以去哪里跳舞？", tanzenZiel: "RA 柏林活动指南，会打开一个网页",
      satt: "{name} 吃饱了，水也是新鲜的。", beides: "{name} 饿了，也需要新鲜的水。请喂它并换水。",
      hunger: "{name} 饿了。请喂它。", durst: "{name} 需要新鲜的水。请换水。",
      schwach: "{name} 很虚弱：已经 {n} 天没人照顾。喂食和换水会让它重新精神起来。",
      totPflege: "{name} 死了，因为它太久没人照顾。它仍保存在 U 盘里。在俱乐部可以领一条新鱼。",
      totAlter: "{name} 死了：一条鱼能活一年，只有在俱乐部才能重新变年轻。它仍保存在 U 盘里。在俱乐部可以领一条新鱼。",
      schonFutter: "{name} 今天已经吃过了。", schonWasser: "{name} 的水今天已经是新鲜的。",
      sehnsucht: "{name} 想念俱乐部：已经 {n} 天没跳舞了。", sehnsuchtSehr: "{name} 非常想念俱乐部：已经 {n} 天没跳舞了。",
      wochenende: "终于周末了，我想跳舞！（{name}）" },
    ru: { futter: "Покормить", wasser: "Сменить воду", tanzen: "Где можно потанцевать?", tanzenZiel: "Гид по вечеринкам RA Берлин, откроется страница в интернете",
      satt: "{name} сыта, и вода свежая.", beides: "{name} голодна, и ей нужна свежая вода. Покорми её и смени воду.",
      hunger: "{name} голодна. Покорми её.", durst: "{name} нужна свежая вода. Смени воду.",
      schwach: "{name} ослабла: {n} дн. без ухода. Корм и свежая вода снова её взбодрят.",
      totPflege: "{name} умерла, потому что слишком долго оставалась без ухода. Она остаётся на флешке. В клубе можно получить новую рыбку.",
      totAlter: "{name} умерла: рыбка живёт один год и молодеет только в клубе. Она остаётся на флешке. В клубе можно получить новую рыбку.",
      schonFutter: "{name} сегодня уже поела.", schonWasser: "Вода у {name} сегодня уже свежая.",
      sehnsucht: "{name} скучает по клубу: {n} дн. без танцев.", sehnsuchtSehr: "{name} очень скучает по клубу: {n} дн. без танцев.",
      wochenende: "Наконец выходные, хочу танцевать! ({name})" },
  });

  function zweistellig(n) { return (n < 10 ? "0" : "") + n; }

  function tag(datum) {
    return datum.getFullYear() + "-" + zweistellig(datum.getMonth() + 1) + "-" + zweistellig(datum.getDate());
  }

  // Tag als Zahl (Tage seit 1970) oder NaN, wenn es kein gültiger Kalendertag ist.
  function tagnummer(t) {
    const m = typeof t === "string" ? TAG.exec(t) : null;
    if (!m) return NaN;
    const ms = Date.UTC(+m[1], +m[2] - 1, +m[3]), d = new Date(ms);
    if (d.getUTCFullYear() !== +m[1] || d.getUTCMonth() !== +m[2] - 1 || d.getUTCDate() !== +m[3]) return NaN;
    return Math.round(ms / 86400000);
  }

  function tageZwischen(a, b) { return tagnummer(b) - tagnummer(a); }

  function istEintrag(e) {
    return !!e && typeof e === "object" && FELDER.every((f) => Number.isFinite(tagnummer(e[f])));
  }

  // Höchstens MAX_FISCHE Einträge, die mit dem jüngsten "seit" bleiben.
  function kuerze(speicher) {
    const namen = Object.keys(speicher).sort((a, b) => tagnummer(speicher[b].seit) - tagnummer(speicher[a].seit) || (a < b ? -1 : 1));
    const neu = {};
    for (const n of namen.slice(0, MAX_FISCHE)) neu[n] = speicher[n];
    return neu;
  }

  function lade(text) {
    let roh;
    try { roh = JSON.parse(text); } catch (e) { return {}; }
    if (!roh || typeof roh !== "object" || Array.isArray(roh)) return {};
    const speicher = {};
    for (const n of Object.keys(roh)) {
      const e = roh[n];
      if (DATEI.test(n) && istEintrag(e)) speicher[n] = { seit: e.seit, futter: e.futter, wasser: e.wasser };
    }
    return kuerze(speicher);
  }

  function ankunft(speicher, datei, heute) {
    if (speicher[datei]) return speicher;
    return kuerze(Object.assign({}, speicher, { [datei]: { seit: heute, futter: heute, wasser: heute } }));
  }

  function zustand(e, heute) {
    const tageSeitClub = tageZwischen(e.seit, heute);
    const hunger = Math.max(0, tageZwischen(e.futter, heute)), durst = Math.max(0, tageZwischen(e.wasser, heute));
    const ohnePflege = Math.max(hunger, durst);
    let stufe = "gut", todesgrund = null;
    if (tageSeitClub >= LEBEN) { stufe = "tot"; todesgrund = "alter"; }
    else if (ohnePflege >= TOD_PFLEGE) { stufe = "tot"; todesgrund = "pflege"; }
    else if (ohnePflege >= SCHWACH_AB) stufe = "schwach";
    else if (ohnePflege >= 1) stufe = "bedarf";
    const sehnsucht = stufe === "tot" ? 0 : tageSeitClub >= SEHNSUCHT_SEHR ? 2 : tageSeitClub >= SEHNSUCHT_AB ? 1 : 0;
    const wochentag = new Date(tagnummer(heute) * 86400000).getUTCDay();
    let lust = stufe === "tot" ? 0 : stufe === "schwach" ? 0.5 : 1;
    lust *= [1, 0.8, 0.6][sehnsucht];
    return { stufe, todesgrund, tageSeitClub, hunger, durst, ohnePflege, sehnsucht,
      wochenende: wochentag === 5 || wochentag === 6 || wochentag === 0, lust };
  }

  function pflege(speicher, datei, was, heute) {
    const e = speicher[datei];
    if (!e || (was !== "futter" && was !== "wasser") || zustand(e, heute).stufe === "tot") return speicher;
    return Object.assign({}, speicher, { [datei]: Object.assign({}, e, { [was]: heute }) });
  }

  function texte(sprache) { return TEXTE[sprache] || TEXTE.en; }
  function fuelle(vorlage, name, n) { return vorlage.split("{name}").join(name).split("{n}").join(String(n)); }

  function meldung(name, z, sprache) {
    const t = texte(sprache);
    let v;
    if (z.stufe === "tot") v = z.todesgrund === "alter" ? t.totAlter : t.totPflege;
    else if (z.stufe === "schwach") v = t.schwach;
    else if (z.hunger && z.durst) v = t.beides;
    else if (z.hunger) v = t.hunger;
    else if (z.durst) v = t.durst;
    else v = t.satt;
    return fuelle(v, name, z.ohnePflege);
  }

  function sehnsuchtText(name, z, sprache) {
    if (!z.sehnsucht) return "";
    const t = texte(sprache);
    return fuelle(z.wochenende ? t.wochenende : z.sehnsucht === 2 ? t.sehnsuchtSehr : t.sehnsucht, name, z.tageSeitClub);
  }

  function daempfe(k, lust) {
    if (lust >= 1) return k;
    return Object.assign({}, k, { pegel: k.pegel * lust, bass: k.bass * lust, mitte: k.mitte * lust, hoehe: k.hoehe * lust,
      schlag: k.schlag * lust, knall: k.knall && lust >= 0.75 });
  }

  const API = { LEBEN, SCHWACH_AB, TOD_PFLEGE, SEHNSUCHT_AB, SEHNSUCHT_SEHR, TANZEN, TEXTE,
    tag, tageZwischen, lade, ankunft, zustand, pflege, meldung, sehnsuchtText, daempfe };
  if (typeof module !== "undefined" && module.exports) module.exports = API;
  else wurzel.Riff3D = Object.assign(wurzel.Riff3D || {}, { Pflege: API });
})(typeof window !== "undefined" ? window : globalThis);
