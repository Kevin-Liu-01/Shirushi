# Shirushi

![The gallery for David Lee: 李大衛 in seal script, DL and DAVID LEE in Katagami and in seal-script capitals, a hieroglyph cartouche and a cuneiform cylinder seal](docs/gallery.webp)

Shirushi carves a name as a seal (印章). Type a name in hanzi, kana, Hangul or Latin letters and the page shows it carved in 30 styles at once, as a seal shop's style chart does, with six more for a Latin name. Tap a seal to see it large on paper, change its carving, shape, border and face, and download it as SVG or as a 2400 px PNG. A style you change stays changed in the gallery when you leave it, and on this device next time, until Reset returns it to the gallery's own. Every character is drawn in the browser and nothing is uploaded. The address holds the name and every choice, so a link opens the same seal.

The site is at [shirushi.kevinliu.studio](https://shirushi.kevinliu.studio).

印, shirushi, is the Japanese word for a sign or mark, the proof that a thing is someone's, written with the seal character Chinese, Japanese and Korean share. The site was named Yinni (印泥, the cinnabar paste a seal is pressed into) until 1 December 2026, and yinni.kevinliu.studio still leads here.

## Why it exists

A seal is a signature in East Asia. Painters stamp their work, collectors stamp what they own, and an official seal makes a document valid. A carver redraws each character to fill its share of the stone, the stone chips and wears with use, and the paste lies unevenly on the paper. Shirushi draws each of those things from real seals, which are listed with what each one taught under [References](#references).

Shirushi also gives a seal to names that are not written in characters. A Latin name is read into Chinese characters by its sound, the way Chinese writes foreign names, and it can also be spelled in Egyptian hieroglyphs or cuneiform, or carved in seal script's own capitals.

## What it makes

![Seals across scripts: 李大衛 in seal script, さくら in kana, 김민준 in Hangul, DL and DAVID LEE in Katagami, DL in seal-script capitals, a hieroglyph cartouche and a cuneiform cylinder seal](docs/scripts.webp)

- **Seal script.** 篆 squares each character from its stroke medians, as carvers square characters for a seal (繆篆): every stroke runs level or plumb and turns at a right angle, the strokes spread evenly across the cell, and the outermost reach its edges. A sparse character leaves wide fields of red and a dense one packs tight, at one stroke width across the seal. Each character is squared only as hard as it can be and still be read: where full squaring turns 變 into a maze, its strokes keep more of their median's shape, with curves, diagonals and round ends, as 玉箸篆 draws them.
- **Typefaces.** [Katagami](https://github.com/Kevin-Liu-01/Katagami) Sans, Serif, Round, Text and Mono, or any Latin font you drop on the page. Each character takes the face's own stems, serifs, terminals and curves.
- **Carving.** 白文 cuts the characters out of a red field. 朱文 leaves them standing in red inside a red rule. 朱白相間 alternates the two, cell by cell.
- **Shapes.** Square, tall, round, oval, cut-corner, diamond and a natural-edge stone (閑章).
- **Borders.** Single, double, thick, worn (the rule broken in several places) and none.
- **Dividers.** A cross (田字格), as Qin seals rule their cells, or column rules.
- **Reading order.** Columns read top to bottom and right to left. A shorter column comes first, so a three-character name puts the surname alone down the right. In a square, round, cut-corner, diamond or natural-edge seal the surname fills that column as a carver lengthens it: the strokes that run its length grow while its parts stay close, so 李 reads as one tall character and 呂 keeps the tie between its boxes. Each half of a two-character name stretches as far as the legibility gate still reads it.
- **Endings.** 之印 completes a name of one or two characters, 印 a name of three, and 인 a Hangul name, so a name seal holds four.
- **Stone.** Every seal is one red shape with a cut stone's edge. Its outline wanders, its border chips and breaks once, and its red has pits. Pressing the seal cuts a new impression.
- **Paste.** 印泥 lays the red on as seal paste does: the edge frays into a speckle, and in broad thin patches the paper's fibre shows through. Each press takes a different amount of paste, from heavy to light, and a fine pinhole grain runs through all of it. It is an SVG filter, so the page, the SVG file and the PNG carry the same paste. Turn it off for a clean vector.
- **Colour.** The paste comes in cinnabar (朱砂), vermilion (朱磦), deep red (深紅), blue (藍, which seals were pressed in during mourning) or black ink (墨), or in any colour you pick, from the dot in the header or in an open seal. The colour carries to the whole gallery, the SVG and PNG files and a shared link's card, and the address keeps it.
- **Scripts.** Hanzi, kana and Hangul. A seal with kana in it takes Noto's Japanese forms.
- **Latin names.** Seal script carves a Latin name read into characters: David Lee as 李大衛, Wang Xiaoming as 王小明, coffee as 科菲. A common English given or family name takes the form Chinese writes it in, a romanised Chinese, Korean, Vietnamese or Japanese surname is written as its own character and comes first, a pinyin given name is read as pinyin, and any other word is read sound by sound (`src/transliterate.ts`, which loads only for a Latin name).
- **Latin letters.** The Katagami faces and a font you drop carve a Latin name in that face's own capitals, cut at 900 in a carved seal and 800 in a red-line one, in one of two ways. Initials take the first letters of the first and last words, as DL for David Lee, every letter at one size and widened or narrowed a little to fill its cell. The whole name sets a word a row, each row fitted to the stone, as a name stamp is cut: DAVID over LEE. A word longer than six letters splits where it hyphenates when that fills the stone better, up to four rows, so General Translation is GENERAL over TRANS over LATION. Each Katagami style has one by default, and the open seal switches between them.
- **Seal-script capitals.** Six more styles carve a Latin name in seal script's own capitals, as its initials or the whole name. Each capital is drawn on a five by five grid with its strokes level or plumb, as Han seals square their characters, keeps a diagonal only where the letter is made of one (K, M, N, V, W, X, Y, Z), and is squared like a character so it fills its cell (`src/seal/latinSeal.ts`). The squared styles cut them with square ends and the rounded styles turn and end them round. These styles show only for a Latin name.
- **Hieroglyphs and cuneiform.** Six more styles spell a name sign by sign by its sounds: a Latin name by its spelling, hanzi by their Mandarin pinyin (長樂未央 as cháng lè wèi yāng), kana by their romaji and Hangul by its Revised Romanization. In hieroglyphs each sound takes its single-consonant sign, the reed for e and i, the quail chick for u and w, the lasso for o, and the signs are packed into quadrats as scribes fill a square, two flat signs stacked and narrow ones side by side, down a cartouche or in columns from the left. In cuneiform the name is spelled in Old Babylonian syllables as a scribe spells a foreign name, da-wi-id li for David Lee, rolled out along a cylinder seal or set on a tablet a word a line. Each sign comes from Noto Sans Egyptian Hieroglyphs or Noto Sans Cuneiform, and the hieroglyphs are thickened to carve. Hovering a seal shows its characters or signs as text, and a click copies them.
- **Reading aloud.** The open seal and the About page read a seal aloud with the browser's own voices: hanzi in Mandarin, kana in Japanese, Hangul in Korean and a Latin name in English. A hieroglyph or cuneiform spelling is read by its sounds in an Italian voice, which says Latin letters as they are written, so David Lee's cuneiform reads da-wi-id, li (`src/speak.ts`). Tapping a cell of the About page's tables reads that cell.
- **Weight.** In a typeface, each character is cut lighter as its strokes get longer in all, so 樂 and 一 carry about the same red.

The files are SVG and a 2400 px PNG, red on a transparent background.

<p><img src="docs/sheet.webp" width="72%" alt="An open seal: 李大衛 carved large, with the reading of each name and the carving, shape, border, divider, colour and face choices beside it"> <img src="docs/phone-dark.webp" width="24%" alt="The gallery for 李大衛 on a phone in dark mode"></p>

## How it works

![One character in four steps: the stroke medians for 陳, the medians squared, the squared lines stroked at one width, and the character carved and pressed as a seal](docs/stages.webp)

Every seal is drawn in four steps, shown above for 陳: its stroke medians, the medians squared, the squared lines stroked at one width, and the stone carved and pressed.

1. **Medians.** `tools/medians.py` traces Noto Sans CJK and writes each character's stroke medians to `public/m/`, sixteen code points a file. The set is every character of the CJK Unified Ideographs block that Noto draws, each traced from the Noto font of the region that uses it (SC for GB 2312, TC for Big5 and KS X 1001, JP for the kanji only JIS X 0208 has, and SC for the rest), with the 2,350 Hangul syllables of KS X 1001 and the kana: 27,066 glyphs in 8.4 MB in all. A seal fetches only the files its characters fall in.
2. **Faces.** `tools/styles.py` measures the stems, serifs, terminals and curves of each Katagami member at wght 300 to 900 into `public/faces.json`. A font you drop on the page is measured the same way in the browser. `tools/latin.py` writes each member's capitals at wght 600 and 700 to `public/latin.json`, which a seal fetches only for a Latin name, and a dropped font's capitals come from the font itself.
3. **Drawing.** A worker (`src/worker.ts`) loads CanvasKit and draws each character with the measured face's stems, serifs, terminals and curves. Its legibility rules keep dense glyphs, dots and acute corners readable.
4. **Seal script.** `src/seal/squared.ts` snaps each median to level and plumb segments, merges lines that fall close together, spreads them toward even spacing and strokes them at one width.
5. **Seal.** `src/seal/compose.ts` lays the characters out, fits each to its cell, cuts the border, the dividers and the stone's wear, and returns one even-odd path. `src/seal/stone.ts` holds the stone: the edge noise, the chips, the break and the pits. `src/paste.ts` is the paste filter.
6. **Styles.** `src/styles.ts` lists the gallery's 36 styles, 30 for any name and six more for a Latin name. A pool of up to four workers draws them, the open seal first.
7. **First paint.** `tools/still.ts` draws the opening gallery, the carving marks and the favicon with the same code and writes them into `index.html`, so the page is whole before any script runs.
8. **Link previews.** When a link expander such as Slack's asks for a shared address, `vercel.json` sends it to `api/page.ts`, whose tags give the seal's characters and style and point at `api/card.ts`. That function draws the seal with the same code on a 1200 by 630 card, or three styles of the name for a gallery link. People get the page itself.
9. **How a name is read.** `/about` shows a Latin name read into characters: each word, how it was read, the letters each syllable takes, and each character with its pinyin, beside the table of sounds a reading by sound draws on, its cells lit as they are used. It spells the name in hieroglyphs and cuneiform the same way, and its references stand in a column beside the text on a wide screen and follow it on a narrow one. `tools/pinyin.ts` writes the pinyin of every character a reading can write to `public/pinyin.json`, from the Han to Latin transform macOS ships (`tools/pinyin.swift`), with the readings names take for 塞, 繆, 什, 柏, 曾, 區, 朴 and 長. It also writes the pinyin of all 20,976 hanzi the set carves to `public/py/`, 256 code points a file, which hieroglyphs and cuneiform spell typed hanzi from.

## Reading a Latin name

![The About page for David Lee: 李大衛 read syllable by syllable, with the reference seals in a column beside the text](docs/about.webp)

[/about](https://shirushi.kevinliu.studio/about) shows how a Latin name becomes characters: each word, how it was read, the letters each syllable takes and the character that carries it. On a wide screen the real seals behind it stand in a column beside the text, fading in two at a time as you scroll.

## Legibility

Every style must read back. `tools/legible.ts` draws each style's seal of a set of test names (dense traditional forms, a simplified name, kana and Hangul), sets each seal's characters in a row exactly as the seal draws them, and reads the row with macOS Vision (`tools/ocr.swift`) at five sizes. The most common read must be the typed text.

`tools/squares.ts` decides how hard seal script may square each of the 27,066 glyphs. It draws the squared form at falling strengths, from fully squared toward the median's own shape, until Vision reads it back. Vision often sees no text in one character alone, so each test is the character three times in a row. `tools/medians.py pack` stores the strength in each glyph.

## References

Shirushi's seals are drawn from real ones. Each image below is public domain or CC0 on Wikimedia Commons, is kept in `public/refs/` at 520 px on its longer side, and appears on the About page with the same caption. The caption says what the drawing takes from it.

| | |
| --- | --- |
| <a href="https://commons.wikimedia.org/wiki/File%3A%E5%8D%B0%E7%AB%A0_%E6%96%87%E5%BD%AD%E4%B9%8B%E5%8D%B0.jpg"><img src="public/refs/wen-peng-zhiyin.webp" width="140" alt="文彭之印"></a> | **文彭之印** Wen Peng, Ming. 之印 completes a two-character name into a square of four, read from the right column. Public domain, [Wikimedia Commons](https://commons.wikimedia.org/wiki/File%3A%E5%8D%B0%E7%AB%A0_%E6%96%87%E5%BD%AD%E4%B9%8B%E5%8D%B0.jpg). |
| <a href="https://commons.wikimedia.org/wiki/File%3A%E5%8D%B0%E7%AB%A0_%E8%B6%99%E4%B9%8B%E8%AC%99%E5%8D%B0.jpg"><img src="public/refs/zhao-zhiqian-yin-baiwen.webp" width="140" alt="趙之謙印"></a> | **趙之謙印** Zhao Zhiqian, Qing. White strokes of one width inside a thin red rim, the model for Shirushi's own mark. Public domain, [Wikimedia Commons](https://commons.wikimedia.org/wiki/File%3A%E5%8D%B0%E7%AB%A0_%E8%B6%99%E4%B9%8B%E8%AC%99%E5%8D%B0.jpg). |
| <a href="https://commons.wikimedia.org/wiki/File%3A%E5%8D%B0%E7%AB%A0_%E9%84%A7%E7%9F%B3%E5%A6%82.jpg"><img src="public/refs/deng-shiru.webp" width="140" alt="鄧石如"></a> | **鄧石如** Deng Shiru, Qing. One character takes a whole column, so a three-character name puts the surname alone down the right. Public domain, [Wikimedia Commons](https://commons.wikimedia.org/wiki/File%3A%E5%8D%B0%E7%AB%A0_%E9%84%A7%E7%9F%B3%E5%A6%82.jpg). |
| <a href="https://commons.wikimedia.org/wiki/File%3AHanko-Japon.png"><img src="public/refs/hanko-katakana-round.webp" width="140" alt="フレデリック"></a> | **フレデリック** A Japanese name seal. Frederic written by its sound in katakana, a foreign name given a seal. CC0, [Wikimedia Commons](https://commons.wikimedia.org/wiki/File%3AHanko-Japon.png). |
| <a href="https://commons.wikimedia.org/wiki/File%3A%EA%B3%B5%ED%95%AD%EC%9D%98%EC%9B%90_Zhuwen_seal.jpg"><img src="public/refs/korea-clinic-zhuwen-dojang.webp" width="140" alt="도장"></a> | **도장** A Korean red-line seal. Hangul drawn in folded seal-script strokes to fill the square. Public domain, [Wikimedia Commons](https://commons.wikimedia.org/wiki/File%3A%EA%B3%B5%ED%95%AD%EC%9D%98%EC%9B%90_Zhuwen_seal.jpg). |
| <a href="https://commons.wikimedia.org/wiki/File%3AComparison_of_Chinese_characters_for_autumn.png"><img src="public/refs/comparison-autumn-scripts.webp" width="140" alt="秋"></a> | **秋** Oracle bone to regular script. Seal script is a drawing of its own, so Shirushi redraws each character. Public domain, [Wikimedia Commons](https://commons.wikimedia.org/wiki/File%3AComparison_of_Chinese_characters_for_autumn.png). |
| <a href="https://commons.wikimedia.org/wiki/File:ZJLib-626a487cd987650e7c6fe157-1_%E7%99%BE%E5%A3%BD%E5%9C%96%E5%8D%B0%E7%AB%A0%E5%B1%8F%E4%B8%8D%E5%88%86%E5%8D%B7_%E7%AC%AC1%E5%86%8A.pdf"><img src="public/refs/baishoutu-shou-variants.webp" width="140" alt="百壽圖"></a> | **百壽圖** One character, many seals. 壽 cut again and again in different scripts and frames, the idea behind the gallery. Public domain, [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:ZJLib-626a487cd987650e7c6fe157-1_%E7%99%BE%E5%A3%BD%E5%9C%96%E5%8D%B0%E7%AB%A0%E5%B1%8F%E4%B8%8D%E5%88%86%E5%8D%B7_%E7%AC%AC1%E5%86%8A.pdf). |
| <a href="https://commons.wikimedia.org/wiki/File%3AQin_Bronze_Seal%2C_221-207_BC_01.jpg"><img src="public/refs/qin-bronze-seal-jiege-face.webp" width="140" alt="秦印"></a> | **秦印** A Qin bronze seal, 221 to 207 BC. Its face is divided by rules (界格), the model for the dividers. The photo shows the face, so it reads mirrored. CC0, [Wikimedia Commons](https://commons.wikimedia.org/wiki/File%3AQin_Bronze_Seal%2C_221-207_BC_01.jpg). |
| <a href="https://commons.wikimedia.org/wiki/File:Harvard_drs_23870143_%E7%A7%A6%E6%BC%A2%E5%8D%B0%E7%AF%84_v.1.pdf"><img src="public/refs/harvard-qinhan-yinfan-spread.webp" width="140" alt="秦漢印範"></a> | **秦漢印範** A Ming album. Qin and Han official seals, the squared characters that seal script carves. Public domain, [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Harvard_drs_23870143_%E7%A7%A6%E6%BC%A2%E5%8D%B0%E7%AF%84_v.1.pdf). |
| <a href="https://commons.wikimedia.org/wiki/File%3A%E5%8D%B0%E7%AB%A0_%E5%90%B3%E4%BF%8A%E5%8D%BF%E5%8D%B0.jpg"><img src="public/refs/wu-changshuo-wujunqing-yin-baiwen.webp" width="140" alt="吳俊卿印"></a> | **吳俊卿印** Wu Changshuo, Qing. The rim is worn away on one side while the strokes stay even, wear that follows the stone. Public domain, [Wikimedia Commons](https://commons.wikimedia.org/wiki/File%3A%E5%8D%B0%E7%AB%A0_%E5%90%B3%E4%BF%8A%E5%8D%BF%E5%8D%B0.jpg). |
| <a href="https://commons.wikimedia.org/wiki/File%3A%E5%8D%B0%E7%AB%A0_%E7%BC%B6%E5%BB%AC.jpg"><img src="public/refs/wu-changshuo-foulu.webp" width="140" alt="缶廬"></a> | **缶廬** Wu Changshuo, Qing. A red-line border as heavy as the strokes, broken where they meet it, the model for the worn border. Public domain, [Wikimedia Commons](https://commons.wikimedia.org/wiki/File%3A%E5%8D%B0%E7%AB%A0_%E7%BC%B6%E5%BB%AC.jpg). |
| <a href="https://commons.wikimedia.org/wiki/File%3A%E5%8D%B0%E7%AB%A0_%E8%8B%A6%E9%90%B5.jpg"><img src="public/refs/wu-changshuo-kutie-rounded.webp" width="140" alt="苦鐵"></a> | **苦鐵** Wu Changshuo, Qing. Corners worn round and strokes that run into the edge. Public domain, [Wikimedia Commons](https://commons.wikimedia.org/wiki/File%3A%E5%8D%B0%E7%AB%A0_%E8%8B%A6%E9%90%B5.jpg). |
| <a href="https://commons.wikimedia.org/wiki/File%3A%E5%8D%B0%E7%AB%A0_%E7%BC%B6.jpg"><img src="public/refs/wu-changshuo-fou-irregular.webp" width="140" alt="缶"></a> | **缶** Wu Changshuo, Qing. A stone left in its own outline (閑章), the natural-edge shape. Public domain, [Wikimedia Commons](https://commons.wikimedia.org/wiki/File%3A%E5%8D%B0%E7%AB%A0_%E7%BC%B6.jpg). |
| <a href="https://commons.wikimedia.org/wiki/File%3A%E5%8D%B0%E7%AB%A0_%E6%98%A5%E8%80%A6%E9%BD%8B.jpg"><img src="public/refs/qianlong-chunouzhai-hires.webp" width="140" alt="春耦齋"></a> | **春耦齋** The Qianlong Emperor's studio seal, Qing. A red-line frame close to the strokes' weight, with an even margin inside it. Public domain, [Wikimedia Commons](https://commons.wikimedia.org/wiki/File%3A%E5%8D%B0%E7%AB%A0_%E6%98%A5%E8%80%A6%E9%BD%8B.jpg). |
| <a href="https://commons.wikimedia.org/wiki/File%3A%E5%8D%B0%E7%AB%A0_%E4%BA%8C%E9%87%91%E8%9D%B6%E5%A0%82.jpg"><img src="public/refs/zhao-zhiqian-erjindietang.webp" width="140" alt="二金蝶堂"></a> | **二金蝶堂** Zhao Zhiqian, Qing. Red-line and carved characters in one square (朱白相間). Public domain, [Wikimedia Commons](https://commons.wikimedia.org/wiki/File%3A%E5%8D%B0%E7%AB%A0_%E4%BA%8C%E9%87%91%E8%9D%B6%E5%A0%82.jpg). |
| <a href="https://commons.wikimedia.org/wiki/File%3A%E5%8D%B0%E7%AB%A0_%E9%84%A7%E6%B0%8F%E5%AE%8C%E7%99%BD.jpg"><img src="public/refs/deng-shiru-wanbai.webp" width="140" alt="鄧氏完白"></a> | **鄧氏完白** Deng Shiru, Qing. Curved, rounded strokes, the softer seal script a dense character keeps where full squaring would make it a maze. Public domain, [Wikimedia Commons](https://commons.wikimedia.org/wiki/File%3A%E5%8D%B0%E7%AB%A0_%E9%84%A7%E6%B0%8F%E5%AE%8C%E7%99%BD.jpg). |
| <a href="https://commons.wikimedia.org/wiki/File%3ARyukyu_Kingdom_Seal.jpg"><img src="public/refs/ryukyu-shuri-jiudiezhuan.webp" width="140" alt="首里之印"></a> | **首里之印** The royal seal of the Ryukyu Kingdom. Bold strokes with round turns inside a thick border, the model for the rounded capitals. Public domain, [Wikimedia Commons](https://commons.wikimedia.org/wiki/File%3ARyukyu_Kingdom_Seal.jpg). |
| <a href="https://commons.wikimedia.org/wiki/File%3A%E5%8D%B0%E7%AB%A0_%E7%99%BD%E7%9F%B3%E7%BF%81.jpg"><img src="public/refs/baishiweng-paste-range.webp" width="140" alt="白石翁"></a> | **白石翁** Five impressions of one Ming seal. From heavy paste to light, the range the paste filter draws. Public domain, [Wikimedia Commons](https://commons.wikimedia.org/wiki/File%3A%E5%8D%B0%E7%AB%A0_%E7%99%BD%E7%9F%B3%E7%BF%81.jpg). |

## Run it

```bash
pnpm install
pnpm dev
```

```bash
pnpm build
```

`pnpm build` writes `dist/`. `pnpm still` redraws the opening gallery in `index.html`, and `pnpm mark` redraws the mark, the favicon and the share card. AGENTS.md lists the commands that regenerate the data.

`tools/sheet.ts` draws a proof sheet of seals with the page's code, and `tools/record.mjs` records the page at phone width.

## Seal and clerical script fonts

The seal script here is squared from stroke medians, so it needs no font. A true small-seal font would add the historical forms. The best open candidate is Taiwan's 全字庫說文解字 (CNS 11643 Shuowen small seal, 6,721 glyphs), whose license page offers OFL 1.1 or the Government Open Data License, though its download page says personal and system-development use, so its terms need confirming first. LXGW Seal (OFL 1.1) is cleanly licensed but holds about 165 characters. No clerical script font found so far allows redistributing its outlines without the owner's written permission.

## The mark

印泥, the site's first name, in seal script, carved inside a thin red rim as Han seals are cut (滿白文), fully squared to fill the stone. `tools/mark.ts` draws it with the page's own code. Each character's strokes take 0.6 of its own line spacing, so a sparse 印 cuts heavy and a dense 泥 keeps red between its lines. 泥's water radical is cut as seal script cuts it, three uprights with the outer two broken in half.

## Credits

- [Katagami](https://github.com/Kevin-Liu-01/Katagami) gives the typefaces the seals are drawn in and the page's own lettering. Katagami builds on Inter, Noto, IBM Plex and Frex Sans, and its license file names them.
- [Noto Sans CJK](https://github.com/notofonts/noto-cjk) is the source of every stroke median.
- [LXGW WenKai TC](https://github.com/lxgw/LxgwWenkaiTC) (SIL Open Font License 1.1), served by Google Fonts, sets the page's own lettering, Latin and characters alike.
- [Noto Sans Egyptian Hieroglyphs](https://github.com/notofonts/egyptian-hieroglyphs) and [Noto Sans Cuneiform](https://github.com/notofonts/cuneiform) (SIL Open Font License 1.1) draw the hieroglyph and cuneiform signs in `public/ancient.json`.
- macOS Vision reads the legibility gate.
- The reference seals in `public/refs/` come from Wikimedia Commons, each credited under [References](#references) and on the About page.

## License

The code is MIT. The medians are traced from Noto Sans CJK and keep its SIL Open Font License 1.1 (`public/m/OFL.txt`). The web fonts are cut from Katagami and keep its SIL Open Font License 1.1 (`public/fonts/OFL.txt`). The reference images in `public/refs/` are public domain or CC0, as their Wikimedia Commons pages state. `LICENSE` holds the MIT text and `NOTICE` says which license covers each part.
