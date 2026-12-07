// Bundles src/render.mjs into the skill's scripts folder with its WASM and fonts, so installs need nothing else.
import { build } from "esbuild"
import { copyFileSync, mkdirSync, statSync } from "node:fs"
const out = "../skills/code-image/scripts"
mkdirSync(`${out}/fonts`, { recursive: true })
await build({
  entryPoints: ["src/render.mjs"], outfile: `${out}/render.mjs`, bundle: true, platform: "node", format: "esm",
  target: "node18", minify: true, legalComments: "none", splitting: false,
  banner: { js: "#!/usr/bin/env node\n// Built from renderer/src in github.com/vaunblu/skills. Do not edit by hand.\nimport{createRequire as __cr}from'module';const require=__cr(import.meta.url);" },
})
copyFileSync("node_modules/@resvg/resvg-wasm/index_bg.wasm", `${out}/resvg.wasm`)
for (const f of ["JetBrainsMono-Regular.ttf", "JetBrainsMono-Medium.ttf", "OFL.txt"]) copyFileSync(`fonts/${f}`, `${out}/fonts/${f}`)
console.log("render.mjs", (statSync(`${out}/render.mjs`).size / 1e6).toFixed(2), "MB")
