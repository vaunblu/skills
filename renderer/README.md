# code-image renderer

Source for `skills/code-image/scripts/render.mjs`: Shiki (JavaScript regex engine, bundled grammars in `src/langs.mjs`), Satori for layout and resvg (WASM) for the PNG.

```bash
npm install
npm run build
```

`fonts/` holds JetBrains Mono with its GSUB table removed, so code ligatures (`=>` as an arrow) can't appear. To refresh them, download the TTFs from github.com/JetBrains/JetBrainsMono and delete `GSUB` with fontTools.
