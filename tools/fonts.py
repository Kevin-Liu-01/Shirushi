"""The page's few web fonts, cut from a Katagami checkout.

    python -B tools/fonts.py      # public/fonts/*.woff2

ui.woff2 is Katagami Sans, variable, printable ASCII: every Latin string the page shows.
<member>.woff2 is each member at wght 500 with only the letters of its own name, so each
typeface's name on the page is set in that typeface.
"""

import os
from pathlib import Path

from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer

ROOT = Path(__file__).resolve().parents[1]
FONTS = Path(os.environ.get("KATAGAMI_FONTS", Path.home() / "repos/Katagami/fonts")).expanduser()
OUT = ROOT / "public/fonts"
MEMBERS = {"sans": "Sans", "serif": "Serif", "round": "Round", "text": "Text", "mono": "Mono"}


def cut(font: TTFont, text: str, out: Path):
    opts = subset.Options()
    opts.flavor = "woff2"
    opts.layout_features = ["kern", "liga", "calt"]
    opts.name_IDs = [0, 1, 2, 3, 4, 5, 6]
    opts.notdef_outline = True
    s = subset.Subsetter(opts)
    s.populate(text=text)
    s.subset(font)
    font.flavor = "woff2"
    font.save(out)
    print(out.name, out.stat().st_size, "bytes")


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    cut(TTFont(FONTS / "sans/KatagamiSans[wght].ttf"), "".join(chr(c) for c in range(0x20, 0x7F)), OUT / "ui.woff2")
    for key, name in MEMBERS.items():
        f = TTFont(FONTS / key / f"Katagami{name}[wght].ttf")
        cut(instancer.instantiateVariableFont(f, {"wght": 500}), name, OUT / f"{key}.woff2")


if __name__ == "__main__":
    main()
