"""Trace the stroke medians every seal character is drawn from, with Byeonhwa's tracer.

    BYEONHWA_SRC=~/Library/Logs/yinni/byeonhwa-a41166a python -B tools/medians.py trace   # resumable
    BYEONHWA_SRC=~/Library/Logs/yinni/byeonhwa-a41166a python -B tools/medians.py pack    # public/m/*.bin

BYEONHWA_SRC is a Byeonhwa checkout, or an archive of one, with its port/ code, the Noto Sans
CJK SC, TC and JP fonts in vendor/ and its median cache in build/medians-full.pkl. The cache
already holds the kana, the 2,350 Hangul syllables of KS X 1001 and Byeonhwa's 1,000 most
frequent hanzi. This adds every hanzi of GB 2312, Big5 level 1, JIS X 0208 and KS X 1001:
names, places and the classical words seals carry.

Each character is traced from the Noto font that draws it in its own region:
  SC for GB 2312, TC for the traditional forms Big5 and KS X 1001 add, and JP for the kanji
  only JIS has. A JIS kanji that Noto draws differently in Japanese also gets a "ja:" form,
  which a seal with kana in it uses.

Tracing takes about half a second a character. Chunks go to YINNI_WORK (default
~/Library/Logs/yinni/medians) as they finish, so a stopped run picks up where it was.

pack writes public/m/<cp >> 4 in hex>.bin, sixteen code points a file, little-endian:
  u16 glyphs, then per glyph
    u32 code point, with bit 31 set for a "ja:" form
    f32 advance
    u8  strokes
    u8  how hard seal script may square it, in hundredths (tools/squares.ts), then per stroke
      u8  flags: bit 0 closed, bits 1 to 2 the first end, bits 3 to 4 the last end
          (0 free, 1 joined, 2 junction, 3 closed)
      f32 heavy width, in heavy stems
      u16 points, then the points as i16 pairs in sixteenths of a unit
"""

from __future__ import annotations

import os
import pickle
import struct
import sys
import time
from multiprocessing import Pool
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SRC = Path(os.environ.get("BYEONHWA_SRC", Path.home() / "Library/Logs/yinni/byeonhwa-a41166a")).expanduser()
WORK = Path(os.environ.get("YINNI_WORK", Path.home() / "Library/Logs/yinni/medians")).expanduser()
OUT = ROOT / "public/m"
JOBS = int(os.environ.get("YINNI_JOBS", "6"))
CHUNK = 120
Q = 16
ENDS = {"free": 0, "joined": 1, "junction": 2, "closed": 3}

sys.path.insert(0, str(SRC / "port"))


def han(ch: str) -> bool:
    return 0x4E00 <= ord(ch) <= 0x9FFF


def codepage(codec: str, rows, cols) -> list[str]:
    out = []
    for a in rows:
        for b in cols:
            try:
                ch = bytes([a, b]).decode(codec)
            except UnicodeDecodeError:
                continue
            if len(ch) == 1 and han(ch):
                out.append(ch)
    return out


def sets() -> dict[str, list[str]]:
    hi = range(0xA1, 0xFF)
    return {
        "gb": codepage("gb2312", range(0xB0, 0xF8), hi),  # levels 1 and 2, 6,763
        "big5": codepage("big5", range(0xA4, 0xC7), [*range(0x40, 0x7F), *hi]),  # level 1, 5,401
        "jis": codepage("euc_jp", range(0xB0, 0xF5), hi),  # levels 1 and 2, 6,355
        "ks": codepage("euc_kr", range(0xCA, 0xFE), hi),  # hanja, 4,888 codes
    }


def jobs() -> list[tuple[str, str]]:
    """(key, source) for every character the cache lacks, then the new Japanese forms."""
    from glyphs import Font
    from story import FONTS

    cache = pickle.loads((SRC / "build/medians-full.pkl").read_bytes())
    s = sets()
    gb = set(s["gb"])
    src: dict[str, str] = {}
    for ch in s["gb"]:
        src.setdefault(ch, "sc")
    for ch in s["big5"] + s["ks"]:
        src.setdefault(ch, "tc")
    for ch in s["jis"]:
        src.setdefault(ch, "jp")
    out = [(ch, f) for ch, f in src.items() if not cache.get(ch)]
    sc, tc, jp = Font(FONTS["sc"], 400), Font(FONTS["tc"], 400), Font(FONTS["jp"], 400)

    def shape(f, ch):
        return sorted((len(q), round(float(q[:, 0].sum())), round(float(q[:, 1].sum()))) for q in f.polys(ch, 8))

    for ch in s["jis"]:
        if src[ch] == "jp" or ("ja:" + ch) in cache:
            continue
        base = sc if ch in gb else tc
        if base.glyph(ch) and jp.glyph(ch) and shape(base, ch) != shape(jp, ch):
            out.append(("ja:" + ch, "jp"))
    return out


_FONTS = None


def trace(chunk: list[tuple[str, str]]) -> dict:
    global _FONTS
    from glyphs import Font
    from measure import cjk_widths
    from skeleton import HEAVY_WGHT, heavy_widths, strokes
    from story import FONTS
    from testset import SOURCE, SOURCE_WGHT

    if _FONTS is None:
        _FONTS = {f: (Font(FONTS[f], SOURCE_WGHT), Font(FONTS[f], HEAVY_WGHT)) for f in ("sc", "tc", "jp")}
        _FONTS["stem"] = cjk_widths(Font(SOURCE, HEAVY_WGHT))["v"]
    out = {}
    for key, f in chunk:
        ch = key[3:] if key.startswith("ja:") else key
        light, heavy = _FONTS[f]
        try:
            out[key] = (f, heavy_widths(heavy, ch, strokes(light, ch, 60), _FONTS["stem"])) if light.glyph(ch) else None
        except Exception as e:  # noqa: BLE001 - one bad glyph must not stop the set
            out[key] = None
            print("failed", key, repr(e), flush=True)
    return out


def run_trace():
    WORK.mkdir(parents=True, exist_ok=True)
    todo = jobs()
    chunks = [todo[i:i + CHUNK] for i in range(0, len(todo), CHUNK)]
    left = [(i, c) for i, c in enumerate(chunks) if not (WORK / f"{i:04d}.pkl").exists()]
    print(f"{len(todo)} characters in {len(chunks)} chunks, {len(left)} left", flush=True)
    t = time.time()
    with Pool(JOBS) as pool:
        for n, (i, part) in enumerate(pool.imap_unordered(lambda_trace, left), 1):
            (WORK / f"{i:04d}.pkl").write_bytes(pickle.dumps(part))
            print(f"chunk {i} done, {n}/{len(left)} in {time.time() - t:.0f}s", flush=True)


def lambda_trace(job):
    i, chunk = job
    return i, trace(chunk)


def run_pack():
    import json

    from glyphs import Font
    from story import FONTS

    squares_file = Path(os.environ.get("YINNI_SQUARES", Path.home() / "Library/Logs/yinni/squares.json")).expanduser()
    squares = json.loads(squares_file.read_text()) if squares_file.exists() else {}

    med = {k: ("sc" if not k.startswith("ja:") else "jp", v) for k, v in pickle.loads((SRC / "build/medians-full.pkl").read_bytes()).items() if v}
    for p in sorted(WORK.glob("*.pkl")):
        med.update({k: v for k, v in pickle.loads(p.read_bytes()).items() if v})
    fonts = {f: Font(FONTS[f], 400) for f in ("sc", "tc", "jp")}
    shards: dict[int, list[bytes]] = {}
    keep = 0
    for key, (f, strokes) in sorted(med.items(), key=lambda kv: (ord(kv[0][-1]), kv[0])):
        ja = key.startswith("ja:")
        ch = key[3:] if ja else key
        if len(ch) != 1:
            continue
        cp = ord(ch)
        font = fonts[f]
        adv = font.advance(font.glyph(ch))
        b = [struct.pack("<IfBB", cp | (0x80000000 if ja else 0), adv, len(strokes), round(100 * squares.get(key, 1.0)))]
        for st in strokes:
            ends = [ENDS[e] for e in st.ends]
            pts = [(round(x * Q), round(y * Q)) for x, y in st.pts]
            b.append(struct.pack("<BfH", int(st.closed) | ends[0] << 1 | ends[-1] << 3, float(st.heavy), len(pts)))
            b.append(struct.pack(f"<{2 * len(pts)}h", *[v for p in pts for v in p]))
        shards.setdefault(cp >> 4, []).append(b"".join(b))
        keep += 1
    OUT.mkdir(parents=True, exist_ok=True)
    for old in OUT.glob("*.bin"):
        old.unlink()
    size = 0
    for s, glyphs in shards.items():
        data = struct.pack("<H", len(glyphs)) + b"".join(glyphs)
        (OUT / f"{s:x}.bin").write_bytes(data)
        size += len(data)
    print(f"{keep} glyphs in {len(shards)} files, {size / 1e6:.1f} MB")


if __name__ == "__main__":
    {"trace": run_trace, "pack": run_pack}[sys.argv[1]]()
