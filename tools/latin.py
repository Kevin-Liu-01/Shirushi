"""The capitals a Latin name's initials are carved in, from a Katagami checkout.

    python -B tools/latin.py      # public/latin.json

Each member's A to Z at wght 800 and 900, as SVG path data in font units with y up, the way
the seal composes. A carved seal cuts its letters at 900 and a red-line seal at 800.
KATAGAMI_FONTS is the fonts folder of a Katagami checkout (default ~/repos/Katagami/fonts).
"""

import json
import os
from pathlib import Path

from fontTools import subset
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer

ROOT = Path(__file__).resolve().parents[1]
FONTS = Path(os.environ.get("KATAGAMI_FONTS", Path.home() / "repos/Katagami/fonts")).expanduser()
MEMBERS = {"sans": "Sans", "serif": "Serif", "round": "Round", "text": "Text", "mono": "Mono"}
WEIGHTS = (800, 900)
LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ"


def capitals(font: TTFont) -> dict:
    glyphs = font.getGlyphSet()
    cmap = font.getBestCmap()
    out = {}
    for ch in LETTERS:
        pen = SVGPathPen(glyphs, lambda v: str(round(v)))
        glyphs[cmap[ord(ch)]].draw(pen)
        out[ch] = pen.getCommands()
    return out


def letters_only(path: Path) -> TTFont:
    """The member cut to A to Z first, so each instance is quick to make."""
    font = TTFont(path)
    opts = subset.Options()
    opts.layout_features = []
    opts.drop_tables += ["meta"]
    opts.notdef_outline = True
    s = subset.Subsetter(opts)
    s.populate(text=LETTERS)
    s.subset(font)
    return font


def main():
    faces = {}
    for key, name in MEMBERS.items():
        path = FONTS / key / f"Katagami{name}[wght].ttf"
        weights = {str(w): capitals(instancer.instantiateVariableFont(letters_only(path), {"wght": w})) for w in WEIGHTS}
        faces[key] = {"cap": TTFont(path)["OS/2"].sCapHeight, "weights": weights}
    out = ROOT / "public/latin.json"
    out.write_text(json.dumps(faces, separators=(",", ":")) + "\n")
    print(out.name, out.stat().st_size, "bytes")


if __name__ == "__main__":
    main()
