# Yinni for agents

README.md says what Yinni is and how it works. This file holds the rules it does not state.

- `src/byeonhwa/` is a copy of Byeonhwa's `site/lib/utsushi/` at a41166a (scripts-legible). Change it only to take a newer Byeonhwa, and say which commit in the commit message.
- `public/m/`, `public/faces.json`, `public/fonts/` and the still inside `index.html` are generated. Regenerate them with the tools in README.md and never edit them by hand.
- `index.html` holds the still between the `<!-- filters -->`, `<!-- gallery -->`, `<!-- bai -->`, `<!-- zhu -->` and `<!-- mix -->` markers. `pnpm still` rewrites them, and any change to the drawing code changes them, so run it before committing such a change.
- `tools/sheet.ts` is the fast loop for the look of a seal: a few seconds for a sheet. Look at a sheet before and after any change to `src/seal/`.
- The reference images in ~/Library/Logs/seal-references/ stay local. Never commit or publish them.
- After a change to `src/seal/squared.ts` or `src/byeonhwa/`, run `tools/squares.ts`, repack, and run `tools/legible.ts`: every style must read back every test name. Compile `tools/ocr.swift` to `~/Library/Logs/yinni/bin/ocr` first.
- A wear cut that fails is skipped (`wear()` in `src/seal/stone.ts`), and a seal must never fail to draw. Run a sheet across the four shapes, both carvings and all three borders after a change to the stone.
- Run servers through `job run` and stop them when the check is done.
- Commit messages start with `Code:`, `Data:` or `Docs:` and then say what is now true. Generated data goes in its own `Data:` commit.
- No GitHub repository, push or deploy without Kevin's word. A kevinliu.studio subdomain also waits for his word.
