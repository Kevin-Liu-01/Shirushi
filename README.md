# Tenkoku

Tenkoku makes a seal (印章) from the characters you type and gives you the file. Every character is drawn in the browser by Byeonhwa from a typeface's own measurements, so a seal cut in Katagami Serif has Katagami Serif's stems, serifs and terminals. Nothing is uploaded.

篆刻, read tenkoku in Japanese and zhuànkè in Chinese, is the art of carving seals.

## What a seal follows

- **Carving.** 白文 cuts the characters out of a red field. 朱文 leaves them standing in red inside a red rule.
- **Shapes.** Square, tall, round and oval.
- **Reading order.** Columns read top to bottom and right to left. A shorter column comes first, so a three-character name puts the surname alone down the right.
- **Endings.** 之印 completes a name of one or two characters, 印 a name of three, and 인 a Hangul name, so a name seal holds four.
- **Borders.** Single, double, and worn, where the rule has broken in several places.
- **Stone.** Every seal is one red shape with a cut stone's edge. Its outline wanders, its border chips and breaks once, and its red has pits. Pressing the seal on the page cuts a new impression.
- **Scripts.** Hanzi, kana and Hangul. A seal with kana in it takes Noto's Japanese forms.
- **Weight.** Each character is cut lighter as its strokes get longer in all, so 樂 and 一 carry about the same red.

The files are SVG and a 2400 px PNG, red on a transparent background.

## How it works

1. **Medians.** `tools/medians.py` runs Byeonhwa's tracer over Noto Sans CJK and writes each character's stroke medians to `public/m/`, sixteen code points a file. The set is every hanzi of GB 2312, Big5 level 1, JIS X 0208 and KS X 1001, the 2,350 Hangul syllables of KS X 1001, and the kana, 16,653 glyphs in 4.9 MB in all. A seal fetches only the files its characters fall in.
2. **Faces.** `tools/styles.py` measures each Katagami member at wght 300 to 900 into `public/faces.json`, as Byeonhwa's `style_from` reads a Latin font. A font you drop on the page is measured the same way in the browser.
3. **Drawing.** A worker loads CanvasKit and draws each character with Byeonhwa's `drawGlyph` (`src/byeonhwa/`, copied from Byeonhwa's `site/lib/utsushi` at 3deccb5).
4. **Seal.** `src/seal/compose.ts` lays the characters out, fits each to its cell, cuts the border and the stone's wear, and returns one even-odd path. `src/seal/stone.ts` holds the stone: the edge noise, the chips, the break and the pits. It ports the helpers of Byeonhwa's seal studies.
5. **First paint.** `tools/still.ts` draws the opening seal, the two carving marks and the favicon with the same code and writes them into `index.html`, so the page is whole before any script runs.

## Run it

```bash
pnpm install
pnpm dev
```

```bash
pnpm build
```

`pnpm build` redraws the still and writes `dist/`. Regenerating the data needs a Byeonhwa checkout and Katagami's fonts:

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

`tools/sheet.ts` draws a proof sheet of seals with the page's code, and `tools/record.mjs` records the page at phone width.

## License

The code is MIT. The medians are traced from Noto Sans CJK and keep its SIL Open Font License 1.1. The web fonts are cut from Katagami, also OFL.
