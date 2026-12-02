# Shirushi for agents

README.md says what Shirushi is and how it works. This file holds the rules it does not state.

- README.md, NOTICE, the pages and `public/llms.txt` name Katagami and never Byeonhwa, and the README and the About page use David Lee as their example name. Byeonhwa's name stays in code, comments and this file.
- `src/byeonhwa/` is a copy of Byeonhwa's `site/lib/utsushi/` at a41166a (scripts-legible). Change it only to take a newer Byeonhwa, and say which commit in the commit message.
- `public/m/`, `public/faces.json`, `public/fonts/` and the still inside `index.html` are generated. Regenerate them with the data commands below and never edit them by hand.
- `index.html` holds the still between the `<!-- filters -->`, `<!-- gallery -->`, `<!-- bai -->`, `<!-- zhu -->` and `<!-- mix -->` markers. `pnpm still` rewrites them, and any change to the drawing code changes them, so run it before committing such a change.
- `tools/sheet.ts` is the fast loop for the look of a seal: a few seconds for a sheet. Look at a sheet before and after any change to `src/seal/`.
- The reference library in ~/Library/Logs/seal-references/ stays local. Only images marked public domain or CC0 on their source page may be copied into `public/refs/`, each credited in README.md and in the About page's references list with its source link. Kevin's own photos, the commercial sheets, the CC BY-SA images and the web captures never leave the Mac.
- After a change to `src/seal/squared.ts` or `src/byeonhwa/`, run `tools/squares.ts`, repack, and run `tools/legible.ts`: every style must read back every test name. Compile `tools/ocr.swift` to `~/Library/Logs/yinni/bin/ocr` first.
- A wear cut that fails is skipped (`wear()` in `src/seal/stone.ts`), and a seal must never fail to draw. Run a sheet across the four shapes, both carvings and all three borders after a change to the stone.
- Run servers through `job run` and stop them when the check is done.
- Commit messages start with `Code:`, `Data:` or `Docs:` and then say what is now true. Generated data goes in its own `Data:` commit.
- The repository is public at github.com/Kevin-Liu-01/Shirushi and deploys to shirushi.kevinliu.studio on Vercel (project shirushi, scope KL01's projects), which builds every push to main. yinni.kevinliu.studio redirects there by a 308 set on that domain in the Vercel project, which keeps the path and the query and runs before the middleware. Push only with Kevin's word.
- The site was named Yinni until 1 December 2026. Internal names keep the old name: the work folders under ~/Library/Logs/yinni and the YINNI_* variables.
- `pnpm build` only runs Vite: the still, the mark and the data are committed. Redraw them with `pnpm still`, `pnpm mark` and the data commands below.

## Data commands

Regenerating the data needs a Byeonhwa checkout and Katagami's fonts.

```bash
BYEONHWA_SRC=/path/to/byeonhwa python -B tools/medians.py trace
BYEONHWA_SRC=/path/to/byeonhwa python -B tools/medians.py pack
BYEONHWA_SRC=/path/to/byeonhwa python -B tools/styles.py
python -B tools/fonts.py
python -B tools/latin.py
pnpm tsx tools/pinyin.ts
python -B tools/ancient.py
```
