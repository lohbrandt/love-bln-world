// leuchtbild.js – Neon-Quallen: WebGL-Zeichner mit Nachzieh-Spuren, Bloom und Tonwert.
// Läuft im Browser (window.Riff3D). Unter Node lassen sich nur die reinen Funktionen (verblassen, tonwert) prüfen.
// Im Bildablauf (male) werden keine Objekte angelegt: alle Typed Arrays entstehen einmal.
(function (wurzel) {
  "use strict";

  const imKnoten = typeof module !== "undefined" && module.exports;
  const { neonFarbe, TENTAKEL, GLIEDER, SCHWIMMER, SCHWANZ_PUNKTE, KOPF_LAENGE, KOPF_BREITE } = imKnoten ? require("./quallen.js") : wurzel.Riff3D;
  const { GLOCKE_ECKEN, SCHWIMMER_ECKEN, RINGE_ECKEN, QUALLE_ECKEN, istArm, glockenNetz, ringeNetz, bandNetz, armNetz, kopfNetz, netzGroesse } = imKnoten ? require("./quallen-netz.js") : wurzel.Riff3D;

  const SPUR_REST = 0.95;           // Spurrest je Bild bei 60 Bildern/s (Halbwertszeit ≈ 0.23 s: sichtbare Nachzieh-Spuren)
  const TONWERT_HUB = 1.6;
  const DT_MAX = 0.1;
  const GLEICHGEWICHT = 0.6;        // so hell wird eine ruhende Qualle (Deckkraft 1) im halbhellen Spurpuffer
  const GEWINN = GLEICHGEWICHT * (1 - SPUR_REST);   // Szene je Bild bei 60 Bildern/s
  const DITHER = 1 / 255;           // Rauschen ±0.5/255 vor dem Quantisieren in den RGBA8-Spurpuffer: keine Ringe, keine stehenden Reste
  const BELICHTUNG = 2;             // Spur liegt halb hell im RGBA8-Puffer (kein Kappen bei 1), das Bild hebt sie wieder an
  // Glocke: farbig durchscheinende Mitte (≈ 50 % des Randes), heller Neonrand, Fransen (rand = 1) voll
  const GLOCKE_GRUND = 0.4, GLOCKE_KERN = 0.06, RAND_POTENZ = 4;
  const TENTAKEL_HELL = 1.0, TENTAKEL_SPITZE = 0.35, FUNKEL_HELL = 1.6;
  const BAND_ANFANG = 0.012, BAND_ENDE = 0.003;     // Breite der feinen Randtentakel · groesse
  const ARM_ANFANG = 0.09, ARM_ENDE = 0.04;         // Breite der Mundarme · groesse
  const ARM_HELL = 0.9, RING_HELL = 1.6, RING_WEISS = 0.7, RAND_WEISS = 0.5;   // Ringe und Rand mit weißem Glanz
  const BLOOM_SCHRITT = 2.5;        // Abstand der 9 Abgriffe in Texeln des 1/4-Puffers beim Bezug dpr 1, skala 1
  const ECKEN_JE_QUALLE = QUALLE_ECKEN;
  // Schwimmer: warm cremeweiß leuchtender, glatter Ovalkopf mit weichem Hof, dünne Geißel, die zur Spitze
  // etwas verblasst und dort sanft glimmt. Farbe unabhängig von den Neonfarben der Quallen.
  const SCHWIMMER_LEUCHT = 1.0, SCHWIMMER_SAETTIGUNG = 0.32, SCHWIMMER_HELL = 0.95;
  const KOPF_HELL = 2.1, KOPF_HOF = 0.6, KOPF_KERN = 0.78;   // Kern bis rand 0.78 (der Fächer ist 1/0.78 so groß: Hof)
  const KOPF_WEISS = 1.6, SCHWANZ_HELL = 0.95, SCHWANZ_REST = 0.4, SCHWANZ_GLIMMEN = 0.6;
  const MITTELSTUECK = 0.1;         // Anteil der Geißel nahe am Kopf, etwas heller
  const SCHWANZ_BREITE_ANFANG = 0.0034, SCHWANZ_BREITE_ENDE = 0.0016;
  const HINTERGRUND = [7 / 255, 2 / 255, 15 / 255];   // #07020f

  // Spurrest je Bild bei Bildzeit dt (s): bei 120 Bildern/s zweimal √0.88, also gleich schnell wie bei 60.
  function verblassen(dt) { return Math.pow(SPUR_REST, dt * 60); }

  // Bloom-Abstand in Texeln: wächst mit dpr·skala, damit das Leuchten bei jeder Pufferauflösung gleich breit wirkt.
  function bloomSchritt(dpr, skala) { return BLOOM_SCHRITT * dpr * skala; }

  // Szene je Bild so gewichtet, dass eine ruhende Qualle bei jeder Bildrate gleich hell wird:
  // Gleichgewicht zufuhr/(1 − verblassen) = GEWINN/(1 − SPUR_REST) = GLEICHGEWICHT.
  function zufuhr(dt) { return GEWINN * (1 - verblassen(dt)) / (1 - SPUR_REST); }

  // Deckkraft der Glocke über rand (0 Mitte unten, 1 Kuppelrand und Fransen). Dieselbe Formel steht im Szenen-Shader.
  function glockeDeckkraft(rand) {
    return GLOCKE_GRUND + GLOCKE_KERN * Math.pow(1 - rand, 1.5) + (1 - GLOCKE_GRUND) * Math.pow(rand, RAND_POTENZ);
  }

  // Helligkeitsfaktor einer Qualle: Knall-Blitz ×2, Lichtstoß des Pulses ×0.6 (additiv)
  function leuchtFaktor(q) { return 1 + 2 * q.blitz + 0.6 * q.stoss; }

  // Tonwert: Kurve c/(1 + c)·1.6 am hellsten Kanal, alle Kanäle gleich skaliert (Farbton und Sättigung bleiben),
  // auf 1 gekappt. Dieselbe Formel steht im Bild-Shader. Schreibt nach aus und gibt aus zurück.
  function tonwert(r, g, b, aus) {
    const m = Math.max(r, g, b);
    if (!(m > 0)) { aus[0] = 0; aus[1] = 0; aus[2] = 0; return aus; }
    const k = Math.min(1, m / (1 + m) * TONWERT_HUB) / m;
    aus[0] = r * k; aus[1] = g * k; aus[2] = b * k;
    return aus;
  }

  // ---------- Shader ----------

  const VS_SZENE = `
attribute vec3 aEcke;      // x, y, rand
attribute vec2 aZusatz;    // Ring: (-5, 0); Mundarm: (-4, Länge); Schwimmerschwanz: (-3, Länge); Schwimmerkopf: (-2, 0); Glocke: (-1, 0); Tentakel: (funkeln, Länge 0…1)
uniform float uSeiten;
varying float vRand;
varying vec2 vZusatz;
void main() {
  vRand = aEcke.z; vZusatz = aZusatz;
  gl_Position = vec4(aEcke.x / uSeiten * 2.0 - 1.0, aEcke.y * 2.0 - 1.0, 0.0, 1.0);
}`;

  // Rauschen 0…1 je Pixel und Bild (für Dithering und Kornrauschen)
  const RAUSCHEN_GLSL = `
float rauschen(vec2 p, float t) { return fract(sin(dot(p + fract(t) * 97.0, vec2(12.9898, 78.233))) * 43758.5453); }`;

  const FS_SZENE = `
precision highp float;
uniform vec3 uFarbe, uWeiss;
uniform float uZeit;
${RAUSCHEN_GLSL}
varying float vRand;
varying vec2 vZusatz;
void main() {
  float a, w = 0.0;
  if (vZusatz.x < -4.5) {
    float k = 1.0 - vRand * vRand;
    a = ${RING_HELL.toFixed(3)} * k; w = ${RING_WEISS.toFixed(3)} * k * k;
  } else if (vZusatz.x < -3.5) {
    float r = abs(vRand);
    a = ${ARM_HELL.toFixed(3)} * (0.25 + 0.75 * r * r * r) * mix(1.0, 0.3, vZusatz.y); w = 0.25 * r * r * r * r * (1.0 - vZusatz.y);
  } else if (vZusatz.x < -2.5) {
    float q = min(abs(vRand), 1.0), kern = 1.0 - q * q;
    float mitte = 1.0 - smoothstep(0.0, ${MITTELSTUECK.toFixed(3)}, vZusatz.y);
    float glimmen = smoothstep(0.8, 1.0, vZusatz.y);
    a = kern * ${SCHWANZ_HELL.toFixed(3)} * (mix(1.0, ${SCHWANZ_REST.toFixed(3)}, vZusatz.y) + 0.4 * mitte + ${SCHWANZ_GLIMMEN.toFixed(3)} * glimmen);
    w = kern * (0.12 + 0.3 * mitte);
  } else if (vZusatz.x < -1.5) {
    float r = clamp(vRand, 0.0, 1.0), hof = 1.0 - r;
    a = ${KOPF_HELL.toFixed(3)} * (1.0 - smoothstep(${(KOPF_KERN - 0.2).toFixed(3)}, ${KOPF_KERN.toFixed(3)}, r)) * (1.0 - 0.3 * r) + ${KOPF_HOF.toFixed(3)} * hof * hof;
    w = ${KOPF_WEISS.toFixed(3)} * (1.0 - smoothstep(0.0, ${KOPF_KERN.toFixed(3)}, r));
  } else if (vZusatz.x < -0.5) {
    float r = clamp(vRand, 0.0, 1.0);
    a = ${GLOCKE_GRUND.toFixed(3)} + ${GLOCKE_KERN.toFixed(3)} * pow(1.0 - r, 1.5) + ${(1 - GLOCKE_GRUND).toFixed(3)} * pow(r, ${RAND_POTENZ.toFixed(3)});
    w = ${RAND_WEISS.toFixed(3)} * pow(r, 8.0);
  } else {
    a = (1.0 - min(abs(vRand), 1.0)) * ${TENTAKEL_HELL.toFixed(3)} * mix(1.0, 0.0, vZusatz.y)
      + vZusatz.x * ${FUNKEL_HELL.toFixed(3)} * (1.0 - 0.5 * abs(vRand));
  }
  gl_FragColor = vec4(uFarbe * a + uWeiss * w + (rauschen(gl_FragCoord.xy, uZeit + 0.37) - 0.5) * ${DITHER.toFixed(6)}, 1.0);
}`;

  const VS_VOLL = `
attribute vec2 aPos;
varying vec2 vUv;
void main() { vUv = aPos * 0.5 + 0.5; gl_Position = vec4(aPos, 0.0, 1.0); }`;

  // Alte Spur abklingen lassen, mit Dithering vor dem Quantisieren: Ohne es hielte RGBA8 kleine Reste
  // (bei 0.95: ≤ 10/255) für immer und zeigte Stufenringe. Mit ihm sinkt jeder Rest im Mittel wie verblassen().
  const FS_SPUR = `
precision highp float;
uniform sampler2D uAlt;
uniform float uFaktor, uZeit;
${RAUSCHEN_GLSL}
varying vec2 vUv;
void main() {
  float d = (rauschen(gl_FragCoord.xy, uZeit) - 0.5) * ${DITHER.toFixed(6)};
  gl_FragColor = vec4(max(texture2D(uAlt, vUv).rgb * uFaktor + d, 0.0), 1.0);
}`;

  // Auf 1/4 verkleinern: 4 lineare Abgriffe mitteln 4×4 Texel der Spur.
  const FS_VERKLEINERN = `
precision highp float;
uniform sampler2D uQuelle;
uniform vec2 uTexel;
varying vec2 vUv;
void main() {
  vec3 s = texture2D(uQuelle, vUv + uTexel * vec2(-1.0, -1.0)).rgb + texture2D(uQuelle, vUv + uTexel * vec2(1.0, -1.0)).rgb
         + texture2D(uQuelle, vUv + uTexel * vec2(-1.0, 1.0)).rgb + texture2D(uQuelle, vUv + uTexel * vec2(1.0, 1.0)).rgb;
  gl_FragColor = vec4(s * 0.25, 1.0);
}`;

  // Weichzeichnen mit 9 Abgriffen (Gauß) entlang uRichtung.
  const FS_WEICH = `
precision highp float;
uniform sampler2D uQuelle;
uniform vec2 uRichtung;
varying vec2 vUv;
void main() {
  vec3 s = texture2D(uQuelle, vUv).rgb * 0.2270270;
  s += (texture2D(uQuelle, vUv + uRichtung).rgb + texture2D(uQuelle, vUv - uRichtung).rgb) * 0.1945946;
  s += (texture2D(uQuelle, vUv + 2.0 * uRichtung).rgb + texture2D(uQuelle, vUv - 2.0 * uRichtung).rgb) * 0.1216216;
  s += (texture2D(uQuelle, vUv + 3.0 * uRichtung).rgb + texture2D(uQuelle, vUv - 3.0 * uRichtung).rgb) * 0.0540541;
  s += (texture2D(uQuelle, vUv + 4.0 * uRichtung).rgb + texture2D(uQuelle, vUv - 4.0 * uRichtung).rgb) * 0.0162162;
  gl_FragColor = vec4(s, 1.0);
}`;

  // Tonwert wie tonwert() oben, als GLSL; der Test rechnet diese Zeile nach.
  const TONWERT_GLSL = `
vec3 tonwert(vec3 c) {
  float m = max(max(c.r, c.g), c.b);
  if (m <= 0.0) return vec3(0.0);
  return c * (min(1.0, m / (1.0 + m) * ${TONWERT_HUB.toFixed(3)}) / m);
}`;

  // Bildschirm = Hintergrund + tonwert((Spur + Bloom · 0.6 · glanz) · BELICHTUNG) + Rauschen ±1/255.
  const FS_BILD = `
precision highp float;
uniform sampler2D uSpur, uBloom;
uniform float uBloomStaerke, uZeit;
uniform vec3 uHintergrund;
varying vec2 vUv;
${RAUSCHEN_GLSL}
${TONWERT_GLSL}
void main() {
  vec3 c = (texture2D(uSpur, vUv).rgb + texture2D(uBloom, vUv).rgb * uBloomStaerke) * ${BELICHTUNG.toFixed(3)};
  float n = rauschen(gl_FragCoord.xy, uZeit + 0.71);
  gl_FragColor = vec4(uHintergrund + tonwert(c) + (n * 2.0 - 1.0) / 255.0, 1.0);
}`;

  class Leuchtbild {
    constructor(canvas) {
      this.canvas = canvas;
      this.verloren = false;
      this.breite = canvas.width || 1; this.hoehe = canvas.height || 1;
      this.dpr = 1; this.skala = 1;
      this.zeit = 0;
      this.neu = 0;                       // Index des Spurpuffers, in den dieses Bild schreibt
      this.anzahl = 0; this.ecken = null; this.zusatz = null;
      this.farbe = new Float32Array(3);
      canvas.addEventListener("webglcontextlost", (e) => { e.preventDefault(); this.verloren = true; });
      canvas.addEventListener("webglcontextrestored", () => { this.anlegen(); this.verloren = false; });
      this.gl = canvas.getContext("webgl", { alpha: false, antialias: false, premultipliedAlpha: false, preserveDrawingBuffer: false });
      if (!this.gl) throw new Error("WebGL nicht verfügbar");
      this.anlegen();
    }

    // Alles, was am Kontext hängt: Programme, Buffer, Puffer. Auch nach webglcontextrestored.
    anlegen() {
      const gl = this.gl;
      this.pSzene = this.programm(VS_SZENE, FS_SZENE, ["uSeiten", "uFarbe", "uWeiss", "uZeit"]);
      this.pSpur = this.programm(VS_VOLL, FS_SPUR, ["uAlt", "uFaktor", "uZeit"]);
      this.pVerkleinern = this.programm(VS_VOLL, FS_VERKLEINERN, ["uQuelle", "uTexel"]);
      this.pWeich = this.programm(VS_VOLL, FS_WEICH, ["uQuelle", "uRichtung"]);
      this.pBild = this.programm(VS_VOLL, FS_BILD, ["uSpur", "uBloom", "uBloomStaerke", "uZeit", "uHintergrund"]);
      this.vollBuffer = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, this.vollBuffer);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      this.eckenBuffer = gl.createBuffer();
      this.zusatzBuffer = gl.createBuffer();
      this.bufferAnzahl = 0;              // Quallen, für die die GPU-Buffer gerade Platz haben
      gl.disable(gl.DEPTH_TEST);
      gl.blendFunc(gl.ONE, gl.ONE);
      this.spur = null; this.bloom = null;
      this.puffer();
    }

    programm(vsText, fsText, uniforms) {
      const gl = this.gl;
      const shader = (art, text) => {
        const s = gl.createShader(art);
        gl.shaderSource(s, text); gl.compileShader(s);
        if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(s));
        return s;
      };
      const p = gl.createProgram();
      gl.attachShader(p, shader(gl.VERTEX_SHADER, vsText));
      gl.attachShader(p, shader(gl.FRAGMENT_SHADER, fsText));
      gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(gl.getProgramInfoLog(p));
      const u = { programm: p };
      for (const n of uniforms) u[n] = gl.getUniformLocation(p, n);
      u.aPos = gl.getAttribLocation(p, "aPos");
      u.aEcke = gl.getAttribLocation(p, "aEcke");
      u.aZusatz = gl.getAttribLocation(p, "aZusatz");
      return u;
    }

    ziel(breite, hoehe) {
      const gl = this.gl;
      const textur = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, textur);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, breite, hoehe, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      const fb = gl.createFramebuffer();
      gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, textur, 0);
      gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      return { textur, fb, breite, hoehe };
    }

    loeschen(z) { if (z) { this.gl.deleteTexture(z.textur); this.gl.deleteFramebuffer(z.fb); } }

    // Spurpuffer in voller, Bloom-Puffer in 1/4-Auflösung (neu anlegen bei Größenwechsel)
    puffer() {
      if (this.spur) { this.loeschen(this.spur[0]); this.loeschen(this.spur[1]); this.loeschen(this.bloom[0]); this.loeschen(this.bloom[1]); }
      const b = this.breite, h = this.hoehe, bv = Math.max(1, Math.floor(b / 4)), hv = Math.max(1, Math.floor(h / 4));
      this.spur = [this.ziel(b, h), this.ziel(b, h)];
      this.bloom = [this.ziel(bv, hv), this.ziel(bv, hv)];
    }

    // Pufferauflösung = CSS-Größe · dpr · skala
    groesse(cssBreite, cssHoehe, dpr, skala) {
      this.dpr = dpr; this.skala = skala;
      const b = Math.max(1, Math.round(cssBreite * dpr * skala)), h = Math.max(1, Math.round(cssHoehe * dpr * skala));
      if (b === this.breite && h === this.hoehe && this.canvas.width === b && this.canvas.height === h) return;
      this.canvas.width = b; this.canvas.height = h;
      this.breite = b; this.hoehe = h;
      if (!this.verloren && !this.gl.isContextLost()) this.puffer();
    }

    // Vertex-Speicher für anzahl Quallen: einmal für die Höchstzahl des Schwarms (Teilungen brauchen keinen neuen)
    // Die Schwimmer stehen vorn im Puffer (feste Plätze, je SCHWIMMER_ECKEN), danach die Quallen.
    speicher(anzahl) {
      if (anzahl === this.anzahl && this.ecken) return;
      this.anzahl = anzahl;
      this.ecken = new Float32Array(netzGroesse(anzahl, SCHWIMMER));
      this.zusatz = new Float32Array((SCHWIMMER * SCHWIMMER_ECKEN + anzahl * ECKEN_JE_QUALLE) * 2);
      // Zusatz der Schwimmer ändert sich nie: Kopf (-2, 0), Schwanz (-3, Länge je Glied)
      const z = this.zusatz, kopf = 36;
      // Zusatz der Ringe ändert sich auch nie: (-5, 0)
      for (let i = 0; i < anzahl; i++) {
        const b = SCHWIMMER * SCHWIMMER_ECKEN + i * ECKEN_JE_QUALLE + GLOCKE_ECKEN;
        for (let k = 0; k < RINGE_ECKEN; k++) { z[2 * (b + k)] = -5; z[2 * (b + k) + 1] = 0; }
      }
      for (let i = 0; i < SCHWIMMER; i++) {
        const b = i * SCHWIMMER_ECKEN;
        for (let k = 0; k < kopf; k++) { z[2 * (b + k)] = -2; z[2 * (b + k) + 1] = 0; }
        for (let s = 0; s < SCHWANZ_PUNKTE - 1; s++) {
          const l0 = s / (SCHWANZ_PUNKTE - 1), l1 = (s + 1) / (SCHWANZ_PUNKTE - 1);
          const o = 2 * (b + kopf + 6 * s);
          z[o] = -3; z[o + 1] = l0; z[o + 2] = -3; z[o + 3] = l0; z[o + 4] = -3; z[o + 5] = l1;
          z[o + 6] = -3; z[o + 7] = l0; z[o + 8] = -3; z[o + 9] = l1; z[o + 10] = -3; z[o + 11] = l1;
        }
      }
    }

    // Glocken und Tentakelbänder aller Quallen in ecken (x, y, rand) und zusatz (funkeln/Marke, Länge) schreiben
    netzeFuellen(schwarm) {
      const ecken = this.ecken, zusatz = this.zusatz;
      for (let i = 0; i < SCHWIMMER; i++) {                // Schwimmer: Kopf und Schwanzband (nur die aktiven)
        const w = schwarm.schwimmer[i];
        if (!w.aktiv) continue;
        const b = i * SCHWIMMER_ECKEN;
        // Kopf sitzt vor dem Schwanzansatz
        // Fächer 1/KOPF_KERN so groß wie das Oval: der äußere Teil ist der weiche Hof
        kopfNetz(w.x + Math.cos(w.kopfWinkel) * KOPF_LAENGE * 0.4, w.y + Math.sin(w.kopfWinkel) * KOPF_LAENGE * 0.4,
          w.kopfWinkel, KOPF_LAENGE / 2 / KOPF_KERN, KOPF_BREITE / 2 / KOPF_KERN, ecken, b * 3);
        bandNetz(w.schwanz, 0, SCHWANZ_PUNKTE, SCHWANZ_BREITE_ANFANG, SCHWANZ_BREITE_ENDE, ecken, (b + 36) * 3);
      }
      let e = SCHWIMMER * SCHWIMMER_ECKEN;                 // laufende Ecke: Quallen hinter den Schwimmern
      for (let i = 0; i < schwarm.quallen.length; i++) {
        const q = schwarm.quallen[i];
        const n = glockenNetz(q, ecken, e * 3);
        for (let k = 0; k < n; k++) { zusatz[2 * (e + k)] = -1; zusatz[2 * (e + k) + 1] = 0; }
        e += n;
        e += ringeNetz(q, ecken, e * 3);
        const punkte = schwarm.tentakel(i), funkeln = schwarm.funkeln(i);
        const b0 = BAND_ANFANG * q.groesse, b1 = BAND_ENDE * q.groesse;
        for (let j = 0; j < TENTAKEL; j++) {
          const von = j * (GLIEDER + 1);
          if (istArm(j)) {                                 // Mundarm: breit, gekräuselt
            const m = armNetz(punkte, von, GLIEDER + 1, ARM_ANFANG * q.groesse, ARM_ENDE * q.groesse, this.zeit + 1.3 * j + q.nr, ecken, e * 3);
            // Je Stück 6 Ecken: 0, 1, 3 am Unterpunkt u − 1, 2, 4, 5 am Unterpunkt u
            const stuecke = m / 6;
            for (let u = 0; u < stuecke; u++) {
              const l0 = u / stuecke, l1 = (u + 1) / stuecke, o = 2 * (e + 6 * u);
              zusatz[o] = -4; zusatz[o + 1] = l0; zusatz[o + 2] = -4; zusatz[o + 3] = l0; zusatz[o + 4] = -4; zusatz[o + 5] = l1;
              zusatz[o + 6] = -4; zusatz[o + 7] = l0; zusatz[o + 8] = -4; zusatz[o + 9] = l1; zusatz[o + 10] = -4; zusatz[o + 11] = l1;
            }
            e += m;
            continue;
          }
          const m = bandNetz(punkte, von, GLIEDER + 1, b0, b1, ecken, e * 3);
          // Je Glied 6 Ecken: 0, 1, 3 liegen am Punkt s, 2, 4, 5 am Punkt s + 1 (Reihenfolge aus bandNetz)
          for (let s = 0; s < GLIEDER; s++) {
            const f0 = funkeln[von + s], f1 = funkeln[von + s + 1], l0 = s / GLIEDER, l1 = (s + 1) / GLIEDER;
            const o = 2 * (e + 6 * s);
            zusatz[o] = f0; zusatz[o + 1] = l0; zusatz[o + 2] = f0; zusatz[o + 3] = l0;
            zusatz[o + 4] = f1; zusatz[o + 5] = l1; zusatz[o + 6] = f0; zusatz[o + 7] = l0;
            zusatz[o + 8] = f1; zusatz[o + 9] = l1; zusatz[o + 10] = f1; zusatz[o + 11] = l1;
          }
          e += m;
        }
      }
    }

    voll(p) {
      const gl = this.gl;
      gl.bindBuffer(gl.ARRAY_BUFFER, this.vollBuffer);
      gl.enableVertexAttribArray(p.aPos);
      gl.vertexAttribPointer(p.aPos, 2, gl.FLOAT, false, 0, 0);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }

    textur(einheit, z, ort) {
      const gl = this.gl;
      gl.activeTexture(gl.TEXTURE0 + einheit);
      gl.bindTexture(gl.TEXTURE_2D, z.textur);
      gl.uniform1i(ort, einheit);
    }

    male(schwarm, dt, glanz) {
      if (this.verloren || this.gl.isContextLost()) return;
      const gl = this.gl;
      if (!(dt > 0)) dt = 1 / 60;
      if (dt > DT_MAX) dt = DT_MAX;
      this.zeit += dt;
      this.glanz = glanz;
      const alt = this.spur[1 - this.neu], neu = this.spur[this.neu];
      const faktor = verblassen(dt);

      // Durchgang 1+2: Spur = alteSpur · verblassen(dt) + Szene. Die Szene wird direkt additiv in den
      // neuen Spurpuffer gezeichnet (gleiches Ergebnis wie ein eigener Szenenpuffer, ein Vollbild-Durchgang weniger).
      gl.bindFramebuffer(gl.FRAMEBUFFER, neu.fb);
      gl.viewport(0, 0, neu.breite, neu.hoehe);
      gl.disable(gl.BLEND);
      const ps = this.pSpur;
      gl.useProgram(ps.programm);
      this.textur(0, alt, ps.uAlt);
      gl.uniform1f(ps.uFaktor, faktor);
      gl.uniform1f(ps.uZeit, this.zeit);
      this.voll(ps);

      this.speicher(schwarm.maxQuallen || schwarm.quallen.length);
      this.netzeFuellen(schwarm);
      const pz = this.pSzene;
      gl.useProgram(pz.programm);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.eckenBuffer);
      if (this.bufferAnzahl !== this.anzahl) gl.bufferData(gl.ARRAY_BUFFER, this.ecken.byteLength, gl.DYNAMIC_DRAW);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.ecken);
      gl.enableVertexAttribArray(pz.aEcke);
      gl.vertexAttribPointer(pz.aEcke, 3, gl.FLOAT, false, 0, 0);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.zusatzBuffer);
      if (this.bufferAnzahl !== this.anzahl) gl.bufferData(gl.ARRAY_BUFFER, this.zusatz.byteLength, gl.DYNAMIC_DRAW);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.zusatz);
      gl.enableVertexAttribArray(pz.aZusatz);
      gl.vertexAttribPointer(pz.aZusatz, 2, gl.FLOAT, false, 0, 0);
      this.bufferAnzahl = this.anzahl;
      gl.uniform1f(pz.uSeiten, schwarm.seitenverhaeltnis);
      gl.uniform1f(pz.uZeit, this.zeit);
      gl.enable(gl.BLEND);
      // Zufuhr so, dass eine ruhende Qualle bei 60 und 120 Bildern/s gleich hell wird
      const zu = zufuhr(dt);
      // Schwimmer zuerst (darunter): ein Draw je aktivem Schwimmer, höchstens 20
      for (let i = 0; i < SCHWIMMER; i++) {
        const w = schwarm.schwimmer[i];
        if (!w.aktiv) continue;
        const f = neonFarbe(w.hue, SCHWIMMER_HELL, this.farbe, SCHWIMMER_SAETTIGUNG), k = SCHWIMMER_LEUCHT * zu * w.hell;
        if (!(k > 0)) continue;
        gl.uniform3f(pz.uFarbe, f[0] * k, f[1] * k, f[2] * k);
        gl.uniform3f(pz.uWeiss, k, 0.96 * k, 0.86 * k);   // warmes Weiß
        gl.drawArrays(gl.TRIANGLES, i * SCHWIMMER_ECKEN, SCHWIMMER_ECKEN);
      }
      const quallenAb = SCHWIMMER * SCHWIMMER_ECKEN;
      for (let i = 0; i < schwarm.quallen.length; i++) {
        const q = schwarm.quallen[i];
        const f = neonFarbe(q.hue % 360, q.hell, this.farbe), k = leuchtFaktor(q) * zu * q.deckkraft, kw = q.hell * k;
        gl.uniform3f(pz.uFarbe, f[0] * k, f[1] * k, f[2] * k);
        gl.uniform3f(pz.uWeiss, kw, kw, kw);
        gl.drawArrays(gl.TRIANGLES, quallenAb + i * ECKEN_JE_QUALLE, ECKEN_JE_QUALLE);
      }
      gl.disable(gl.BLEND);
      gl.disableVertexAttribArray(pz.aZusatz);

      // Durchgang 3: Bloom auf 1/4, waagerecht und senkrecht weichzeichnen
      const ba = this.bloom[0], bb = this.bloom[1];
      gl.bindFramebuffer(gl.FRAMEBUFFER, ba.fb);
      gl.viewport(0, 0, ba.breite, ba.hoehe);
      const pv = this.pVerkleinern;
      gl.useProgram(pv.programm);
      this.textur(0, neu, pv.uQuelle);
      gl.uniform2f(pv.uTexel, 1 / neu.breite, 1 / neu.hoehe);
      this.voll(pv);
      const pw = this.pWeich;
      gl.useProgram(pw.programm);
      gl.bindFramebuffer(gl.FRAMEBUFFER, bb.fb);
      this.textur(0, ba, pw.uQuelle);
      gl.uniform2f(pw.uRichtung, bloomSchritt(this.dpr, this.skala) / ba.breite, 0);
      this.voll(pw);
      gl.bindFramebuffer(gl.FRAMEBUFFER, ba.fb);
      this.textur(0, bb, pw.uQuelle);
      gl.uniform2f(pw.uRichtung, 0, bloomSchritt(this.dpr, this.skala) / ba.hoehe);
      this.voll(pw);

      // Durchgang 4: Bildschirm
      this.bild();
      this.neu = 1 - this.neu;
    }

    // Durchgang 4 aus der zuletzt geschriebenen Spur (male hat neu noch nicht gewechselt) auf den Bildschirm
    bild(spurIndex = this.neu) {
      const gl = this.gl, pb = this.pBild;
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, this.breite, this.hoehe);
      gl.useProgram(pb.programm);
      this.textur(0, this.spur[spurIndex], pb.uSpur);
      this.textur(1, this.bloom[0], pb.uBloom);
      gl.uniform1f(pb.uBloomStaerke, 0.6 * (this.glanz === undefined ? 1 : this.glanz));
      gl.uniform1f(pb.uZeit, this.zeit);
      gl.uniform3f(pb.uHintergrund, HINTERGRUND[0], HINTERGRUND[1], HINTERGRUND[2]);
      this.voll(pb);
    }

    // Nur für Tests: zeichnet das letzte Bild erneut und liest die Pixel (legt Speicher an).
    probe() {
      if (this.verloren || this.gl.isContextLost()) return { anteilWeiss: 0, mittel: [0, 0, 0], anteilLeuchtend: 0, verloren: true };
      const gl = this.gl, b = this.breite, h = this.hoehe;
      this.bild(1 - this.neu);
      const px = new Uint8Array(b * h * 4);
      gl.readPixels(0, 0, b, h, gl.RGBA, gl.UNSIGNED_BYTE, px);
      let weiss = 0, leuchtend = 0, r = 0, g = 0, bl = 0;
      const n = b * h;
      for (let i = 0; i < px.length; i += 4) {
        const pr = px[i], pg = px[i + 1], pb = px[i + 2];
        r += pr; g += pg; bl += pb;
        if (pr >= 230 && pg >= 230 && pb >= 230) weiss++;
        if (Math.max(pr, pg, pb) >= 60) leuchtend++;
      }
      const rund = (v) => Math.round(v * 1000) / 1000;
      return { anteilWeiss: rund(weiss / n), mittel: [rund(r / n), rund(g / n), rund(bl / n)], anteilLeuchtend: rund(leuchtend / n) };
    }
  }

  const SHADER = { szene: FS_SZENE, spur: FS_SPUR, verkleinern: FS_VERKLEINERN, weich: FS_WEICH, bild: FS_BILD };
  const API = { leuchtFaktor, verblassen, bloomSchritt, zufuhr, tonwert, glockeDeckkraft, GEWINN, DITHER, TONWERT_HUB, TONWERT_GLSL, SHADER, Leuchtbild };
  if (imKnoten) module.exports = API;
  else wurzel.Riff3D = Object.assign(wurzel.Riff3D || {}, API);
})(typeof window !== "undefined" ? window : this);
