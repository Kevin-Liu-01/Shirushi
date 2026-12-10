"""Measure each Katagami member at the weights a seal uses, as Byeonhwa's style_from reads them.

    BYEONHWA_SRC=~/Library/Logs/yinni/byeonhwa-a41166a python -B tools/styles.py   # public/faces.json

KATAGAMI_FONTS is the fonts folder of a Katagami checkout (default ~/repos/Katagami/fonts).
The file maps each member to its weights and each weight to the Style drawGlyph takes, so the
page draws in a Katagami face without loading the font itself.
From Katagami 1.9 the default l of Sans, Serif, Round and Text has a tail and cv05 selects the
plain l. Byeonhwa takes the foot serif from l, so those four members are measured with cv05's l.
"""

from __future__ import annotations

import json
import os
import sys
import tempfile
from dataclasses import asdict
from pathlib import Path

from fontTools.ttLib import TTFont

ROOT = Path(__file__).resolve().parents[1]
SRC = Path(os.environ.get("BYEONHWA_SRC", Path.home() / "Library/Logs/yinni/byeonhwa-a41166a")).expanduser()
FONTS = Path(os.environ.get("KATAGAMI_FONTS", Path.home() / "repos/Katagami/fonts")).expanduser()
sys.path.insert(0, str(SRC / "port"))

from glyphs import Font  # noqa: E402
from measure import cjk_widths, measure  # noqa: E402
from render import style_from  # noqa: E402
from testset import SOURCE  # noqa: E402
from web_data import plain  # noqa: E402

MEMBERS = [("sans", "Sans", "sans/KatagamiSans[wght].ttf", 900), ("serif", "Serif", "serif/KatagamiSerif[wght].ttf", 900),
           ("round", "Round", "round/KatagamiRound[wght].ttf", 900), ("text", "Text", "text/KatagamiText[wght].ttf", 900),
           ("mono", "Mono", "mono/KatagamiMono[wght].ttf", 700)]
PLAIN_L = {"sans", "serif", "round", "text"}


def plain_l(path: Path, into: Path) -> Path:
    """A copy of the font in `into` whose cmap maps l to the glyph cv05 substitutes for it."""
    font = TTFont(path)
    gsub = font["GSUB"].table
    alt = next(sub.mapping["l"] for rec in gsub.FeatureList.FeatureRecord if rec.FeatureTag == "cv05"
               for i in rec.Feature.LookupListIndex for st in gsub.LookupList.Lookup[i].SubTable
               for sub in [getattr(st, "ExtSubTable", st)] if "l" in getattr(sub, "mapping", {}))
    for table in font["cmap"].tables:
        if ord("l") in table.cmap:
            table.cmap[ord("l")] = alt
    font.save(into / path.name)
    return into / path.name


def main():
    noto = Font(SOURCE, 400)
    src, cw = measure(noto), cjk_widths(noto)
    out = {}
    with tempfile.TemporaryDirectory() as tmp:
        for key, name, path, top in MEMBERS:
            source = plain_l(FONTS / path, Path(tmp)) if key in PLAIN_L else FONTS / path
            weights = {}
            for w in range(300, top + 1, 100):
                weights[w] = plain(asdict(style_from(measure(Font(source, w)), src, cw)))
            out[key] = {"name": name, "weights": weights}
            print(key, list(weights), flush=True)
    (ROOT / "public/faces.json").write_text(json.dumps(out, separators=(",", ":")))
    print(ROOT / "public/faces.json", (ROOT / "public/faces.json").stat().st_size // 1024, "KB")


if __name__ == "__main__":
    main()
