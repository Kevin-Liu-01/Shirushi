"""The signs a Latin name is spelled in for hieroglyph and cuneiform seals, from the Noto fonts.

    python -B tools/ancient.py      # public/ancient.json

Egyptian: each sound's single-consonant sign (the hieroglyph "alphabet"), by Gardiner number,
as Egyptologists spell a foreign name. Cuneiform: each syllable's Old Babylonian sign, by sign
name: consonant and vowel (ka), vowel alone (a), and vowel and consonant (an). Akkadian has no
o, so o is written u, and a syllable with no sign of its own takes the sign scribes used for it,
as ke is written ki. Each sign's outline is written in font units with y up.

NOTO_FONTS is a folder holding NotoSansEgyptianHieroglyphs-Regular.ttf and
NotoSansCuneiform-Regular.ttf (default: macOS's /System/Library/Fonts/Supplemental).
"""

import json
import os
import unicodedata
from pathlib import Path

from fontTools.pens.boundsPen import BoundsPen
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.ttLib import TTFont

ROOT = Path(__file__).resolve().parents[1]
FONTS = Path(os.environ.get("NOTO_FONTS", "/System/Library/Fonts/Supplemental"))

# sound -> Gardiner number and what the sign shows
EGYPTIAN = {
    "a": ("G001", "Egyptian vulture"),
    "b": ("D058", "foot"),
    "k": ("V031", "basket with handle"),
    "d": ("D046", "hand"),
    "i": ("M017", "flowering reed, for e and i"),
    "y": ("M017A", "two reeds"),
    "f": ("I009", "horned viper, for f and v"),
    "g": ("W011", "jar stand"),
    "h": ("O004", "reed shelter"),
    "j": ("I010", "cobra"),
    "l": ("E023", "recumbent lion"),
    "m": ("G017", "owl"),
    "n": ("N035", "water ripple"),
    "o": ("V004", "lasso"),
    "p": ("Q003", "stool"),
    "q": ("N029", "sandy hill slope"),
    "r": ("D021", "mouth"),
    "s": ("S029", "folded cloth"),
    "t": ("X001", "bread loaf"),
    "w": ("G043", "quail chick, for u and w"),
    "z": ("O034", "door bolt"),
    "sh": ("N037", "pool"),
    "ch": ("V013", "tethering rope"),
    "kh": ("AA001", "placenta"),
}

CONSONANTS = ["b", "d", "g", "h", "k", "l", "m", "n", "p", "q", "r", "s", "sh", "t", "z", "y", "w"]
VOWELS = ["a", "e", "i", "u"]

# syllable -> sign names, the first that Unicode and the font both hold. Unicode names a sign
# by its Sumerian reading, so am is GUD TIMES KUR, ar is IGI RI and ug is PIRIG TIMES UD.
CUNEIFORM = {
    "a": ["A"], "e": ["E"], "i": ["I"], "u": ["U"],
    "ba": ["BA"], "be": ["BI"], "bi": ["BI"], "bu": ["BU"],
    "da": ["DA"], "de": ["DI"], "di": ["DI"], "du": ["DU"],
    "ga": ["GA"], "ge": ["GI"], "gi": ["GI"], "gu": ["GU"],
    "ha": ["HA"], "he": ["HI"], "hi": ["HI"], "hu": ["HU"],
    "ka": ["KA"], "ke": ["KI"], "ki": ["KI"], "ku": ["KU"],
    "la": ["LA"], "le": ["LI"], "li": ["LI"], "lu": ["LU"],
    "ma": ["MA"], "me": ["ME"], "mi": ["MI"], "mu": ["MU"],
    "na": ["NA"], "ne": ["NE"], "ni": ["NI"], "nu": ["NU"],
    "pa": ["PA"], "pe": ["PI"], "pi": ["PI"], "pu": ["BU"],
    "qa": ["QA", "KA"], "qe": ["KIN", "KI"], "qi": ["KIN", "KI"], "qu": ["KU"],
    "ra": ["RA"], "re": ["RI"], "ri": ["RI"], "ru": ["RU"],
    "sa": ["SA"], "se": ["SI"], "si": ["SI"], "su": ["SU"],
    "sha": ["SHA"], "she": ["SHE"], "shi": ["IGI"], "shu": ["SHU"],
    "ta": ["TA"], "te": ["TE"], "ti": ["TI"], "tu": ["TU"],
    "za": ["ZA"], "ze": ["ZI"], "zi": ["ZI"], "zu": ["ZU"],
    "ya": ["I A"], "ye": ["I A"], "yi": ["I A"], "yu": ["I A"],
    "wa": ["PI"], "we": ["PI"], "wi": ["PI"], "wu": ["PI"],
    "ab": ["AB"], "ad": ["AD", "A2"], "ag": ["AK"], "ak": ["AK"], "al": ["AL"], "am": ["GUD TIMES KUR"], "an": ["AN"], "ap": ["AB"], "aq": ["AK"], "ar": ["IGI RI"], "as": ["PIRIG TIMES ZA"], "ash": ["ASH"], "at": ["AD", "A2"], "az": ["PIRIG TIMES ZA"],
    "eb": ["IB"], "ed": ["A2"], "eg": ["IG"], "ek": ["IG"], "el": ["EL", "IL"], "em": ["IM"], "en": ["EN"], "ep": ["IB"], "eq": ["IG"], "er": ["IR"], "es": ["ESH", "ISH"], "esh": ["ESH", "ISH"], "et": ["A2"], "ez": ["IZ", "ISH"],
    "ib": ["IB"], "id": ["A2"], "ig": ["IG"], "ik": ["IG"], "il": ["IL"], "im": ["IM"], "in": ["IN"], "ip": ["IB"], "iq": ["IG"], "ir": ["IR"], "is": ["ISH"], "ish": ["ISH"], "it": ["A2"], "iz": ["ISH"],
    "ub": ["UB"], "ud": ["UD"], "ug": ["PIRIG TIMES UD"], "uk": ["PIRIG TIMES UD"], "ul": ["U GUD"], "um": ["UM"], "un": ["UN"], "up": ["UB"], "uq": ["PIRIG TIMES UD"], "ur": ["UR"], "us": ["USH"], "ush": ["USH"], "ut": ["UD"], "uz": ["UZ", "USH"],
}


def outlines(font: TTFont, cps: set) -> dict:
    glyphs, cmap = font.getGlyphSet(), font.getBestCmap()
    out = {}
    for cp in sorted(cps):
        g = glyphs[cmap[cp]]
        pen, box = SVGPathPen(glyphs, lambda v: str(round(v))), BoundsPen(glyphs)
        g.draw(pen)
        g.draw(box)
        out[f"{cp:x}"] = {"d": pen.getCommands(), "box": [round(v) for v in box.bounds]}
    return out


def main():
    egypt = TTFont(FONTS / "NotoSansEgyptianHieroglyphs-Regular.ttf")
    keys = {}
    names = {}
    for sound, (gardiner, shows) in EGYPTIAN.items():
        cp = ord(unicodedata.lookup(f"EGYPTIAN HIEROGLYPH {gardiner}"))
        assert cp in egypt.getBestCmap(), f"{gardiner} is not in the font"
        keys[sound] = f"{cp:x}"
        names[sound] = shows
    egyptian = {"upm": egypt["head"].unitsPerEm, "keys": keys, "names": names, "signs": outlines(egypt, {int(v, 16) for v in keys.values()})}

    cunei = TTFont(FONTS / "NotoSansCuneiform-Regular.ttf")
    cmap = cunei.getBestCmap()
    keys, signs_named, missing = {}, {}, []
    for syllable, names in CUNEIFORM.items():
        for name in names:
            try:
                cp = ord(unicodedata.lookup(f"CUNEIFORM SIGN {name}"))
            except KeyError:
                continue
            if cp in cmap:
                keys[syllable] = f"{cp:x}"
                signs_named[syllable] = name.replace(" TIMES ", "×").replace(" ", ".")
                break
        else:
            missing.append(syllable)
    cuneiform = {"upm": cunei["head"].unitsPerEm, "keys": keys, "names": signs_named, "signs": outlines(cunei, {int(v, 16) for v in keys.values()})}

    out = ROOT / "public/ancient.json"
    out.write_text(json.dumps({"egyptian": egyptian, "cuneiform": cuneiform}, separators=(",", ":")) + "\n")
    print(out.name, out.stat().st_size, "bytes;", len(egyptian["signs"]), "hieroglyphs,", len(cuneiform["signs"]), "cuneiform signs; no sign for", missing or "none")


if __name__ == "__main__":
    main()
