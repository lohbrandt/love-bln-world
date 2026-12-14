#!/usr/bin/env python3
"""Aufkleber-Generator für Love BLN World.

Baut einen druckfertigen Aufkleber als SVG mit getrennten Ebenen (Inkscape-Ebenen):

    1 hintergrund    Wasser, reicht 2 mm über die Schneidekontur hinaus (Beschnitt)
    2 riff           Anemone aus der Riff-App
    3 nebenfische    kleine Clownfische, die zum Hauptfisch schauen
    4 hauptfisch     der Clownfisch im Mittelpunkt
    5 text           Schriftzug oben und Regel unten, in sechs Sprachen
    6 qr             optional: eine fertige QR-SVG (siehe Vorlage "qr_svg")
    7 schneidekontur Linie, an der die Druckerei schneidet (Sonderfarbe, Name aus der Vorlage)

Die Fische kommen aus src/web (fischbild.js, braucht Node). Nur Python-Standardbibliothek.

Aufruf:
    python3 src/aufkleber/aufkleber.py --vorlage src/aufkleber/vorlagen/standard.json --sprache de -o aufkleber.svg
PDF für die Druckerei (Inkscape, frei):
    inkscape aufkleber.svg --export-type=pdf --export-filename=aufkleber.pdf
"""
import argparse
import json
import math
import subprocess
import sys
from pathlib import Path
from xml.sax.saxutils import escape

HIER = Path(__file__).resolve().parent
EBENEN = ["hintergrund", "riff", "nebenfische", "hauptfisch", "text", "qr", "schneidekontur"]
SPRACHEN = ["de", "en", "fr", "es", "zh", "ru"]
ZEICHEN_BREITE = 0.6  # Breite eines Monospace-Zeichens im Verhältnis zur Schriftgröße
LESERICHTUNGEN = ["ltr", "rtl"]
MONO = "DejaVu Sans Mono, Menlo, Consolas, monospace"


def _rgb(farbe):
    return [int(farbe[i:i + 2], 16) for i in (1, 3, 5)]


def _hex(rgb):
    return "#" + "".join(f"{max(0, min(255, round(k))):02x}" for k in rgb)


def leuchtdichte(farbe):
    """Relative Leuchtdichte nach WCAG 2.2."""
    def kanal(k):
        k /= 255
        return k / 12.92 if k <= 0.04045 else ((k + 0.055) / 1.055) ** 2.4
    r, g, b = (kanal(k) for k in _rgb(farbe))
    return 0.2126 * r + 0.7152 * g + 0.0722 * b


def kontrast(a, b):
    """Kontrastverhältnis nach WCAG 2.2, 1.0 bis 21.0."""
    la, lb = sorted((leuchtdichte(a), leuchtdichte(b)), reverse=True)
    return round((la + 0.05) / (lb + 0.05), 4)


def anheben(farbe, grund, mindestens):
    """Mischt farbe so wenig wie nötig mit Weiß, bis sie auf grund den Mindestkontrast erreicht. Der Farbton bleibt."""
    if kontrast(farbe, grund) >= mindestens:
        return farbe
    rgb, unten, oben = _rgb(farbe), 0.0, 1.0
    for _ in range(20):
        t = (unten + oben) / 2
        if kontrast(_hex([k + (255 - k) * t for k in rgb]), grund) >= mindestens:
            oben = t
        else:
            unten = t
    return _hex([k + (255 - k) * oben for k in rgb])


def lade_vorlage(pfad):
    with open(pfad, encoding="utf-8") as f:
        v = json.load(f)
    if v.get("form") not in ("rund", "rechteck"):
        raise ValueError("form muss 'rund' oder 'rechteck' sein")
    if not (20 <= float(v.get("breite_mm", 0)) <= 300):
        raise ValueError("breite_mm muss zwischen 20 und 300 liegen")
    return v


def fischbild(vorlage, node="node"):
    """Rendert die Fische mit dem App-Code. Gibt {spalten, zeilen, ebenen} zurück."""
    eingabe = json.dumps({"fischbild": vorlage.get("fischbild", {})})
    erg = subprocess.run([node, "-e",
                          "const {erzeuge}=require(process.argv[1]);"
                          "const v=JSON.parse(require('fs').readFileSync(0,'utf8')).fischbild;"
                          "process.stdout.write(JSON.stringify(erzeuge(v)))",
                          str(HIER / "fischbild.js")],
                         input=eingabe, capture_output=True, text=True, check=True)
    return json.loads(erg.stdout)


def zeichenlauf(zellen):
    """Fasst Zellen gleicher Zeile und Farbe zu Läufen zusammen: [(zeile, farbe, [(spalte, zeichen)])]."""
    nach = {}
    for x, y, c, farbe in zellen:
        nach.setdefault((y, farbe), []).append((x, c))
    return [(y, farbe, sorted(z)) for (y, farbe), z in sorted(nach.items())]


def ascii_ebene(zellen, bild, kasten, grund=None, mindestens=1.0):
    """SVG-Textelemente für eine ASCII-Ebene, eingepasst in kasten = (x, y, breite, hoehe) in mm."""
    kx, ky, kb, kh = kasten
    zelle_b = kb / bild["spalten"]
    # Zeichen sind etwa doppelt so hoch wie breit; die Zeilenhöhe folgt der Zellbreite.
    zelle_h = min(kh / bild["zeilen"], zelle_b * 1.75)
    oben = ky + (kh - zelle_h * bild["zeilen"]) / 2
    groesse = zelle_b / ZEICHEN_BREITE
    teile = []
    if grund:
        zellen = [[x, y, c, anheben(f, grund, mindestens)] for x, y, c, f in zellen]
    for y, farbe, lauf in zeichenlauf(zellen):
        xs = " ".join(f"{kx + s * zelle_b:.3f}" for s, _ in lauf)
        text = escape("".join(c for _, c in lauf))
        teile.append(f'<text x="{xs}" y="{oben + (y + 0.8) * zelle_h:.3f}" fill="{farbe}">{text}</text>')
    stil = (f'font-family="{MONO}" font-size="{groesse:.3f}" '
            f'font-weight="bold" xml:space="preserve"')
    return f'<g {stil}>' + "".join(teile) + "</g>"


def kontur(v, zugabe=0.0):
    """Pfad der Aufkleberform in mm, um zugabe nach außen erweitert."""
    b, h = float(v["breite_mm"]), float(v.get("hoehe_mm", v["breite_mm"]))
    if v["form"] == "rund":
        r = b / 2 + zugabe
        return f'<circle cx="{b / 2:.3f}" cy="{h / 2:.3f}" r="{r:.3f}"'
    ecke = float(v.get("ecke_mm", 4)) + zugabe
    return (f'<rect x="{-zugabe:.3f}" y="{-zugabe:.3f}" width="{b + 2 * zugabe:.3f}" '
            f'height="{h + 2 * zugabe:.3f}" rx="{ecke:.3f}"')


def ebene(name, inhalt, sichtbar=True):
    zustand = "" if sichtbar else ' style="display:none"'
    return (f'<g id="ebene-{name}" inkscape:groupmode="layer" inkscape:label="{name}"{zustand}>'
            f"{inhalt}</g>")


def text_ebene(v, sprache, b, h):
    texte = v.get("texte", {})
    sch = {"familie": "Jost", "ersatz": "Futura, Century Gothic, Avenir Next, PingFang SC, Noto Sans CJK SC, sans-serif",
           "gewicht": 500, "versalien": True, "sperrung": 0.25, **v.get("schrift", {})}
    oben = texte.get("oben", "LOVE BLN WORLD")
    unten = texte.get("unten", {}).get(sprache) or texte.get("unten", {}).get("de", "")
    if sch["versalien"]:
        oben, unten = oben.upper(), unten.upper()
    farbe = v.get("textfarbe", "#ffffff")
    rand = float(v.get("textrand_mm", 4.2))
    gr = float(v.get("schriftgroesse_mm", 4.2))
    richtung = v.get("leserichtung", "ltr")
    schrift = (f'font-family="{escape(sch["familie"])}, {escape(sch["ersatz"])}" font-weight="{int(sch["gewicht"])}" '
               f'direction="{richtung}" fill="{farbe}"')
    sperr_o, sperr_u = gr * float(sch["sperrung"]), gr * 0.72 * float(sch["sperrung"]) * 0.6
    if v["form"] == "rund":
        r_o, r_u = b / 2 - rand - gr * 0.7, b / 2 - rand
        cx, cy = b / 2, h / 2
        bogen_o = f"M {cx - r_o:.3f} {cy:.3f} A {r_o:.3f} {r_o:.3f} 0 0 1 {cx + r_o:.3f} {cy:.3f}"
        bogen_u = f"M {cx - r_u:.3f} {cy:.3f} A {r_u:.3f} {r_u:.3f} 0 0 0 {cx + r_u:.3f} {cy:.3f}"
        return (f'<defs><path id="bogen-oben" d="{bogen_o}"/><path id="bogen-unten" d="{bogen_u}"/></defs>'
                f'<text {schrift} font-size="{gr:.3f}" letter-spacing="{sperr_o:.3f}">'
                f'<textPath xlink:href="#bogen-oben" startOffset="50%" text-anchor="middle">{escape(oben)}</textPath></text>'
                f'<text {schrift} font-size="{gr * 0.72:.3f}" letter-spacing="{sperr_u:.3f}">'
                f'<textPath xlink:href="#bogen-unten" startOffset="50%" text-anchor="middle">{escape(unten)}</textPath></text>')
    return (f'<text {schrift} x="{b / 2:.3f}" y="{rand + gr:.3f}" font-size="{gr:.3f}" letter-spacing="{sperr_o:.3f}" '
            f'text-anchor="middle">{escape(oben)}</text>'
            f'<text {schrift} x="{b / 2:.3f}" y="{h - rand:.3f}" font-size="{gr * 0.72:.3f}" '
            f'letter-spacing="{sperr_u:.3f}" text-anchor="middle">{escape(unten)}</text>')


def qr_ebene(v, b, h):
    pfad = v.get("qr_svg")
    if not pfad:
        return ""
    inhalt = Path(pfad).read_text(encoding="utf-8")
    groesse = float(v.get("qr_mm", 12))
    x, y = v.get("qr_lage_mm", [b - groesse - 6, h / 2 - groesse / 2])
    # Eingebettet als eigenes <svg>, damit die QR-Datei unverändert bleibt.
    start = inhalt.find("<svg")
    return (f'<svg x="{x:.3f}" y="{y:.3f}" width="{groesse:.3f}" height="{groesse:.3f}"'
            + inhalt[start + 4:])


def baue_svg(v, bild, sprache="de"):
    if sprache not in SPRACHEN:
        raise ValueError(f"sprache muss eine von {SPRACHEN} sein")
    if v.get("leserichtung", "ltr") not in LESERICHTUNGEN:
        raise ValueError(f"leserichtung muss eine von {LESERICHTUNGEN} sein")
    b, h = float(v["breite_mm"]), float(v.get("hoehe_mm", v["breite_mm"]))
    beschnitt = float(v.get("beschnitt_mm", 2))
    wasser = v.get("wasser", ["#2a5a7a", "#05121e"])
    sichtbar = {name: name in v.get("ebenen", EBENEN) for name in EBENEN}
    mindest = {"zeichen": 4.5, "text": 4.5, **v.get("kontrast", {})}
    if kontrast(v.get("textfarbe", "#ffffff"), wasser[0]) < float(mindest["text"]):
        raise ValueError("textfarbe erreicht auf dem Wasser nicht den Mindestkontrast (WCAG AA)")
    rand = float(v.get("bildrand_mm", 7))
    kasten = (rand, rand, b - 2 * rand, h - 2 * rand)

    hintergrund = (f'<defs><radialGradient id="wasser" cx="50%" cy="35%" r="70%">'
                   f'<stop offset="0" stop-color="{wasser[0]}"/><stop offset="1" stop-color="{wasser[1]}"/>'
                   f'</radialGradient><clipPath id="form">{kontur(v)}/></clipPath></defs>'
                   f'{kontur(v, beschnitt)} fill="url(#wasser)"/>')
    teile = [ebene("hintergrund", hintergrund, sichtbar["hintergrund"])]
    for name in ("riff", "nebenfische", "hauptfisch"):
        # Geprüft wird gegen die hellste Stelle des Wassers: dort ist der Kontrast am kleinsten.
        zellen = bild["ebenen"].get(name, [])
        inhalt = (f'<g clip-path="url(#form)">'
                  f'{ascii_ebene(zellen, bild, kasten, wasser[0], float(mindest["zeichen"]))}</g>')
        teile.append(ebene(name, inhalt, sichtbar[name]))
    teile.append(ebene("text", text_ebene(v, sprache, b, h), sichtbar["text"]))
    teile.append(ebene("qr", qr_ebene(v, b, h), sichtbar["qr"]))
    schnitt = v.get("schneidekontur", {})
    teile.append(ebene("schneidekontur",
                       f'{kontur(v)} id="{escape(schnitt.get("name", "CutContour"))}" fill="none" '
                       f'stroke="{schnitt.get("farbe", "#ff00ff")}" stroke-width="0.25"/>',
                       sichtbar["schneidekontur"]))
    return ('<?xml version="1.0" encoding="UTF-8"?>\n'
            f'<svg xmlns="http://www.w3.org/2000/svg" '
            f'xmlns:inkscape="http://www.inkscape.org/namespaces/inkscape" xmlns:xlink="http://www.w3.org/1999/xlink" '
            f'width="{b + 2 * beschnitt}mm" height="{h + 2 * beschnitt}mm" '
            f'viewBox="{-beschnitt} {-beschnitt} {b + 2 * beschnitt} {h + 2 * beschnitt}">'
            + "".join(teile) + "</svg>\n")


def main(argv=None):
    p = argparse.ArgumentParser(description="Aufkleber für Love BLN World als SVG mit Ebenen")
    p.add_argument("--vorlage", default=str(HIER / "vorlagen" / "standard.json"))
    p.add_argument("--sprache", default="de", choices=SPRACHEN)
    p.add_argument("--fischbild", help="fertiges fischbild.json statt Node aufzurufen")
    p.add_argument("--schrift", help="Schriftfamilie für den Text, zum Beispiel Jost")
    p.add_argument("--leserichtung", choices=LESERICHTUNGEN, help="ltr (links nach rechts) oder rtl")
    p.add_argument("-o", "--ausgabe", default="aufkleber.svg")
    a = p.parse_args(argv)
    v = lade_vorlage(a.vorlage)
    if a.schrift:
        v["schrift"] = {**v.get("schrift", {}), "familie": a.schrift}
    if a.leserichtung:
        v["leserichtung"] = a.leserichtung
    if a.fischbild:
        bild = json.loads(Path(a.fischbild).read_text(encoding="utf-8"))
    else:
        bild = fischbild(v)
    Path(a.ausgabe).write_text(baue_svg(v, bild, a.sprache), encoding="utf-8")
    print(a.ausgabe)


if __name__ == "__main__":
    sys.exit(main())
