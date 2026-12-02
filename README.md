# Shirushi

Shirushi makes a seal (印章) from the characters you type and gives you the file. The page shows your characters carved in two dozen styles at once, as a seal shop's style chart does, and redraws them as you type. Tap one to see it large on paper, change it, and download it. The address holds the characters, the style and every change to it, so a link opens the same seal. Every character is drawn in the browser by Byeonhwa, either squared into seal script from its stroke medians or in a typeface's own style, so a seal cut in Katagami Serif has Katagami Serif's stems, serifs and terminals. Nothing is uploaded.

印, shirushi, is the Japanese word for a sign or mark, the proof that a thing is someone's, written with the seal character Chinese, Japanese and Korean share. The site was named Yinni (印泥, the cinnabar paste a seal is pressed into) until 1 December 2026, and yinni.kevinliu.studio still leads here.

The site is at [shirushi.kevinliu.studio](https://shirushi.kevinliu.studio).

## What a seal follows

- **Seal script.** 篆 squares each character from Byeonhwa's medians, as carvers square characters for a seal (繆篆): every stroke runs level or plumb and turns at a right angle, the strokes spread evenly across the cell, and the outermost reach its edges. A sparse character leaves wide fields of red and a dense one packs tight, at one stroke width across the seal. Each character is squared only as hard as it can be and still be read: where full squaring turns 變 into a maze, its strokes keep more of their median's shape, with curves, diagonals and round ends, as 玉箸篆 draws them.
- **Typefaces.** Katagami Sans, Serif, Round, Text and Mono, drawn by Byeonhwa, or any Latin font you drop on the page.
- **Carving.** 白文 cuts the characters out of a red field. 朱文 leaves them standing in red inside a red rule. 朱白相間 alternates the two, cell by cell.
- **Shapes.** Square, tall, round, oval, cut-corner, diamond and a natural-edge stone (閑章).
- **Borders.** Single, double, thick, worn (the rule broken in several places) and none.
- **Dividers.** A cross (田字格), as Qin seals rule their cells, or column rules.
- **Reading order.** Columns read top to bottom and right to left. A shorter column comes first, so a three-character name puts the surname alone down the right.
- **Endings.** 之印 completes a name of one or two characters, 印 a name of three, and 인 a Hangul name, so a name seal holds four.
- **Stone.** Every seal is one red shape with a cut stone's edge. Its outline wanders, its border chips and breaks once, and its red has pits. Pressing the seal cuts a new impression.
- **Paste.** 印泥 lays the red on as seal paste does: the edge frays into a speckle, and in broad thin patches the paper's fibre shows through. Each press takes a different amount of paste, from heavy to light, and a fine pinhole grain runs through all of it. It is an SVG filter, so the page, the SVG file and the PNG carry the same paste. Turn it off for a clean vector.
- **Scripts.** Hanzi, kana and Hangul. A seal with kana in it takes Noto's Japanese forms.
- **Latin names.** Seal script carves a Latin name read into characters: Kevin Liu as 劉凱文, Wang Xiaoming as 王小明, coffee as 科菲. A common English given or family name takes the form Chinese writes it in, a romanised Chinese, Korean, Vietnamese or Japanese surname is written as its own character and comes first, a pinyin given name is read as pinyin, and any other word is read sound by sound (`src/transliterate.ts`, which loads only for a Latin name).
- **Latin letters.** The Katagami faces and a font you drop carve a Latin name in that face's own capitals, cut at 900 in a carved seal and 800 in a red-line one, in one of two ways. Initials take the first letters of the first and last words, as KL for Kevin Liu, every letter at one size and widened or narrowed a little to fill its cell. The whole name sets a word a row, a word longer than six letters split over two, each row fitted to the stone, as a name stamp is cut: KEVIN over LIU. Each Katagami style has one by default, and the open seal switches between them.
- **Seal-script capitals.** Six more styles carve a Latin name in seal script's own capitals, as its initials or the whole name. Each capital is drawn on a five by five grid with its strokes level or plumb, as Han seals square their characters, keeps a diagonal only where the letter is made of one (K, M, N, V, W, X, Y, Z), and is squared like a character so it fills its cell (`src/seal/latinSeal.ts`). The squared styles cut them with square ends and the rounded styles turn and end them round. These styles show only for a Latin name.
- **Hieroglyphs and cuneiform.** Six more styles spell a Latin name sign by sign. In hieroglyphs each sound takes its single-consonant sign, the reed for e and i, the quail chick for u and w, the lasso for o, and the signs are packed into quadrats as scribes fill a square, two flat signs stacked and narrow ones side by side, down a cartouche or in columns from the left. In cuneiform the name is spelled in Old Babylonian syllables as a scribe spells a foreign name, ke-wi-in li-u for Kevin Liu, rolled out along a cylinder seal or set on a tablet a word a line. Each sign comes from Noto Sans Egyptian Hieroglyphs or Noto Sans Cuneiform, and the hieroglyphs are thickened to carve. Hovering a seal copies the signs as Unicode text. These styles show only for a Latin name.
- **Weight.** In a typeface, each character is cut lighter as its strokes get longer in all, so 樂 and 一 carry about the same red.

The files are SVG and a 2400 px PNG, red on a transparent background.

## How it works

1. **Medians.** `tools/medians.py` runs Byeonhwa's tracer over Noto Sans CJK and writes each character's stroke medians to `public/m/`, sixteen code points a file. The set is every character of the CJK Unified Ideographs block that Noto draws, each traced from the Noto font of the region that uses it (SC for GB 2312, TC for Big5 and KS X 1001, JP for the kanji only JIS X 0208 has, and SC for the rest), with the 2,350 Hangul syllables of KS X 1001 and the kana: 27,066 glyphs in 8.4 MB in all. A seal fetches only the files its characters fall in.
2. **Faces.** `tools/styles.py` measures each Katagami member at wght 300 to 900 into `public/faces.json`, as Byeonhwa's `style_from` reads a Latin font. A font you drop on the page is measured the same way in the browser. `tools/latin.py` writes each member's capitals at wght 600 and 700 to `public/latin.json`, which a seal fetches only for a Latin name, and a dropped font's capitals come from the font itself.
3. **Drawing.** A worker loads CanvasKit and draws each character with Byeonhwa's `drawGlyph` (`src/byeonhwa/`, copied from Byeonhwa's `site/lib/utsushi` at a41166a, the scripts-legible branch with its legibility rules for dense glyphs, dots and acute corners).
4. **Seal script.** `src/seal/squared.ts` snaps each median to level and plumb segments, merges lines that fall close together, spreads them toward even spacing and strokes them at one width. It knows nothing of the page, so Byeonhwa can take it.
5. **Seal.** `src/seal/compose.ts` lays the characters out, fits each to its cell, cuts the border, the dividers and the stone's wear, and returns one even-odd path. `src/seal/stone.ts` holds the stone: the edge noise, the chips, the break and the pits. It ports the helpers of Byeonhwa's seal studies. `src/paste.ts` is the paste filter.
6. **Styles.** `src/styles.ts` lists the gallery's 24 styles. A pool of up to four workers draws them, the open seal first.
7. **First paint.** `tools/still.ts` draws the opening gallery, the carving marks and the favicon with the same code and writes them into `index.html`, so the page is whole before any script runs.
8. **Link previews.** When a link expander such as Slack's asks for a shared address, `vercel.json` sends it to `api/page.ts`, whose tags give the seal's characters and style and point at `api/card.ts`. That function draws the seal with the same code on a 1200 by 630 card, or three styles of the name for a gallery link. People get the page itself.
9. **How a name is read.** `/about` shows a Latin name read into characters: each word, how it was read, the letters each syllable takes, and each character with its pinyin, beside the table of sounds a reading by sound draws on, its cells lit as they are used. `tools/pinyin.ts` writes the pinyin of every character a reading can write to `public/pinyin.json`, from the Han to Latin transform macOS ships (`tools/pinyin.swift`), with the readings names take for 塞, 繆, 什, 柏, 曾, 區, 朴 and 長.

## Legibility

Every style must read back. `tools/legible.ts` draws each style's seal of a set of test names (dense traditional forms, a simplified name, kana and Hangul), sets each seal's characters in a row exactly as the seal draws them, and reads the row with macOS Vision (`tools/ocr.swift`, from Byeonhwa) at five sizes, as Byeonhwa's `port/legible.py` reads a word. The most common read must be the typed text.

`tools/squares.ts` decides how hard seal script may square each of the 27,066 glyphs. It draws the squared form at falling strengths, from fully squared toward the median's own shape, until Vision reads it back. Vision often sees no text in one character alone, so each test is the character three times in a row. `tools/medians.py pack` stores the strength in each glyph.

## Run it

```bash
pnpm install
pnpm dev
```

```bash
pnpm build
```

`pnpm build` writes `dist/`. `pnpm still` redraws the opening gallery in `index.html`, and `pnpm mark` redraws the mark, the favicon and the share card. Regenerating the data needs a Byeonhwa checkout and Katagami's fonts:

```bash
BYEONHWA_SRC=/path/to/byeonhwa python -B tools/medians.py trace
```

```bash
BYEONHWA_SRC=/path/to/byeonhwa python -B tools/medians.py pack
```

```bash
BYEONHWA_SRC=/path/to/byeonhwa python -B tools/styles.py
```

```bash
python -B tools/fonts.py
```

```bash
python -B tools/latin.py
```

```bash
pnpm tsx tools/pinyin.ts
```

```bash
python -B tools/ancient.py
```

`tools/sheet.ts` draws a proof sheet of seals with the page's code, and `tools/record.mjs` records the page at phone width.

## Seal and clerical script fonts

The seal script here is squared from Byeonhwa's medians, so it needs no font. A true small-seal font would add the historical forms. The best open candidate is Taiwan's 全字庫說文解字 (CNS 11643 Shuowen small seal, 6,721 glyphs), whose license page offers OFL 1.1 or the Government Open Data License, though its download page says personal and system-development use, so its terms need confirming first. LXGW Seal (OFL 1.1) is cleanly licensed but holds about 165 characters. No clerical script font found so far allows redistributing its outlines without the owner's written permission.

## The mark

印泥, the site's first name, in seal script, carved inside a thin red rim as Han seals are cut (滿白文), fully squared to fill the stone. `tools/mark.ts` draws it with the page's own code. Each character's strokes take 0.6 of its own line spacing, so a sparse 印 cuts heavy and a dense 泥 keeps red between its lines. 泥's water radical is cut as seal script cuts it, three uprights with the outer two broken in half.

## Credits

- [Byeonhwa](https://github.com/Kevin-Liu-01/Byeonhwa) draws every character: its tracer made the stroke medians, and its TypeScript porter is copied into `src/byeonhwa/`.
- [Katagami](https://github.com/Kevin-Liu-01/Katagami) gives the typefaces the seals are drawn in and the page's own lettering. Katagami builds on Inter, Noto, IBM Plex and Frex Sans, and its license file names them.
- [Noto Sans CJK](https://github.com/notofonts/noto-cjk) is the source of every stroke median.
- [LXGW WenKai TC](https://github.com/lxgw/LxgwWenkaiTC) (SIL Open Font License 1.1), served by Google Fonts, sets the page's own lettering, Latin and characters alike.
- [Noto Sans Egyptian Hieroglyphs](https://github.com/notofonts/egyptian-hieroglyphs) and [Noto Sans Cuneiform](https://github.com/notofonts/cuneiform) (SIL Open Font License 1.1) draw the hieroglyph and cuneiform signs in `public/ancient.json`.
- macOS Vision reads the legibility gate.

## License

The code is MIT. The medians are traced from Noto Sans CJK and keep its SIL Open Font License 1.1 (`public/m/OFL.txt`). The web fonts are cut from Katagami and keep its SIL Open Font License 1.1 (`public/fonts/OFL.txt`). `LICENSE` holds the MIT text and `NOTICE` says which license covers each part.
