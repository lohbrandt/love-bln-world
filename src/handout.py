#!/usr/bin/env python3
"""Handout-Generator: Markdown (kleine Teilmenge) -> druckbare A4-Seite als einzelne HTML-Datei.

Aufruf: python3 src/handout.py [DATEI.md ...]
Ohne Argumente: alle docs/handouts/*.md -> docs/handouts/druck/<name>.html
Nur Standardbibliothek, keine externen Ressourcen, aller Text wird escaped.
"""
import html
import os
import re
import sys

CSS = """
@page { size: A4; margin: 15mm }
* { box-sizing: border-box }
body { font-family: -apple-system, "Segoe UI", Helvetica, Arial, sans-serif; font-size: 11pt; line-height: 1.4; color: #111; max-width: 180mm; margin: 0 auto }
h1 { font-size: 20pt; margin: 0 0 6mm }
h2 { font-size: 13pt; margin: 5mm 0 2mm }
p, ul, ol, table { margin: 0 0 3mm }
table { border-collapse: collapse; width: 100% }
th, td { border: 1px solid #333; padding: 1.5mm 2mm; text-align: left; vertical-align: top }
th { background: #eee }
code { font-family: ui-monospace, Menlo, Consolas, monospace; font-size: 10pt }
a { color: inherit }
""".strip()

_LINK = re.compile(r"\[([^\]]+)\]\((https?://[^)\s]+)\)")


def _inline(text: str) -> str:
    t = html.escape(text, quote=True)
    t = re.sub(r"`([^`]+)`", r"<code>\1</code>", t)
    t = re.sub(r"\*\*(.+?)\*\*", r"<strong>\1</strong>", t)
    t = re.sub(r"(?<![\w*])\*(?!\s)([^*]+?)\*(?![\w*])", r"<em>\1</em>", t)
    t = _LINK.sub(lambda m: '<a href="%s">%s</a>' % (m.group(2), m.group(1)), t)
    return t


def _zellen(zeile: str) -> list:
    return [c.strip() for c in zeile.strip().strip("|").split("|")]


def _koerper(markdown: str) -> str:
    zeilen = markdown.splitlines()
    out, absatz, i = [], [], 0

    def absatz_ende():
        if absatz:
            out.append("<p>%s</p>" % _inline(" ".join(absatz)))
            absatz.clear()

    while i < len(zeilen):
        z = zeilen[i].rstrip()
        m = re.match(r"(#{1,3})\s+(.*)", z)
        if not z.strip():
            absatz_ende()
        elif m:
            absatz_ende()
            n = len(m.group(1))
            out.append("<h%d>%s</h%d>" % (n, _inline(m.group(2)), n))
        elif re.match(r"\s*([-*]|\d+\.)\s+", z):
            absatz_ende()
            geordnet = bool(re.match(r"\s*\d+\.", z))
            punkte = []
            while i < len(zeilen) and re.match(r"\s*([-*]|\d+\.)\s+", zeilen[i]):
                punkte.append(re.sub(r"^\s*([-*]|\d+\.)\s+", "", zeilen[i].rstrip()))
                i += 1
            tag = "ol" if geordnet else "ul"
            out.append("<%s>%s</%s>" % (tag, "".join("<li>%s</li>" % _inline(p) for p in punkte), tag))
            continue
        elif z.lstrip().startswith("|"):
            absatz_ende()
            tab = []
            while i < len(zeilen) and zeilen[i].lstrip().startswith("|"):
                tab.append(zeilen[i])
                i += 1
            kopf = _zellen(tab[0])
            rest = [t for t in tab[1:] if not re.fullmatch(r"[\s|:\-]+", t)]
            h = "<tr>%s</tr>" % "".join("<th>%s</th>" % _inline(c) for c in kopf)
            b = "".join("<tr>%s</tr>" % "".join("<td>%s</td>" % _inline(c) for c in _zellen(r)) for r in rest)
            out.append("<table><thead>%s</thead><tbody>%s</tbody></table>" % (h, b))
            continue
        else:
            absatz.append(z.strip())
        i += 1
    absatz_ende()
    return "\n".join(out)


def zu_html(markdown: str, sprache: str) -> str:
    titel = next((m.group(1).strip() for m in re.finditer(r"^#\s+(.+)$", markdown, re.M)), "")
    if not titel:
        raise ValueError("Handout ohne Titel: die Datei braucht eine erste Zeile '# Titel'.")
    return (
        '<!DOCTYPE html>\n<html lang="%s">\n<head>\n<meta charset="utf-8">\n<title>%s</title>\n'
        "<style>\n%s\n</style>\n</head>\n<body>\n%s\n</body>\n</html>\n"
        % (html.escape(sprache, quote=True), html.escape(titel), CSS, _koerper(markdown))
    )


def sprache_aus_name(pfad: str) -> str:
    teile = os.path.basename(pfad).split(".")
    return teile[-2] if len(teile) >= 3 and re.fullmatch(r"[a-z]{2,3}", teile[-2]) else "de"


def handout_dateien(ordner: str) -> list:
    """Alle Handouts (*.md außer README.md) im Ordner, sortiert."""
    if not os.path.isdir(ordner):
        return []
    return sorted(os.path.join(ordner, f) for f in os.listdir(ordner) if f.endswith(".md") and f != "README.md")


def main(argv: list) -> int:
    wurzel = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    ordner = os.path.join(wurzel, "docs", "handouts")
    dateien = argv or handout_dateien(ordner)
    if not dateien:
        print("Keine Handouts gefunden.", file=sys.stderr)
        return 1
    ziel = os.path.join(ordner, "druck")
    os.makedirs(ziel, exist_ok=True)
    for d in dateien:
        try:
            with open(d, encoding="utf-8") as f:
                seite = zu_html(f.read(), sprache_aus_name(d))
        except (ValueError, OSError) as e:
            print("%s: %s" % (d, e), file=sys.stderr)
            return 1
        name = re.sub(r"\.md$", ".html", os.path.basename(d))
        with open(os.path.join(ziel, name), "w", encoding="utf-8") as f:
            f.write(seite)
        print("geschrieben:", os.path.join(ziel, name))
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
