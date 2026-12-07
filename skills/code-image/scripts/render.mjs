#!/usr/bin/env node
// Render a code snippet as a clean PNG for X posts.
// Usage: node render.mjs <code-file | -> [out.png] [--title name] [--link text] [--lang ts]
import { existsSync, readFileSync } from "node:fs"
import { spawnSync } from "node:child_process"
import { dirname, join, basename, extname } from "node:path"
import { fileURLToPath } from "node:url"

const here = dirname(fileURLToPath(import.meta.url))
const args = process.argv.slice(2)
const flags = new Set(["--title", "--link", "--lang"])
const opt = (k, d) => { const i = args.indexOf(k); return i > -1 ? args[i + 1] : d }
const positional = args.filter((a, i) => !flags.has(a) && !flags.has(args[i - 1]))
const [src, outArg] = positional

if (!src || args.includes("-h") || args.includes("--help")) {
  console.log("Usage: node render.mjs <code-file | -> [out.png] [--title name] [--link text] [--lang ts]")
  process.exit(src ? 0 : 1)
}

// First run: install the two dependencies next to this script.
if (!existsSync(join(here, "node_modules", "shiki")) || !existsSync(join(here, "node_modules", "playwright-core"))) {
  console.error("code-image: installing renderer dependencies (first run only)…")
  const r = spawnSync("npm", ["install", "--no-audit", "--no-fund", "--loglevel=error"], { cwd: here, stdio: "inherit", shell: process.platform === "win32" })
  if (r.status !== 0) { console.error("code-image: npm install failed in " + here); process.exit(1) }
}

const { codeToHtml } = await import("shiki")
const { chromium } = await import("playwright-core")

const code = readFileSync(src === "-" ? 0 : src, "utf8").replace(/\s+$/, "")
const ext = src === "-" ? "" : extname(src).slice(1)
const lang = opt("--lang", ext || "text")
const title = opt("--title", src === "-" ? "" : basename(src))
const link = opt("--link", "")
const out = outArg || (src === "-" ? "code.png" : src.replace(/\.[^./]+$/, "") + "-code.png")

const long = code.split("\n").filter((l) => l.length > 90).length
if (long) console.error(`code-image: ${long} line(s) over 90 characters. The image will get wide and small on the timeline.`)

const theme = {
  name: "code-image", type: "light",
  colors: { "editor.background": "#fafaf9", "editor.foreground": "#1f1f1e" },
  tokenColors: [
    { scope: ["comment", "punctuation.definition.comment"], settings: { foreground: "#8b8b86" } },
    { scope: ["entity.name.tag", "entity.other.attribute-name.class", "entity.other.attribute-name.pseudo-class", "entity.name.function", "support.function", "entity.name.type", "support.class", "support.type.primitive", "support.type.builtin"], settings: { foreground: "#3f6f7a" } },
    { scope: ["support.type.property-name", "meta.property-name", "keyword", "storage", "entity.other.attribute-name"], settings: { foreground: "#7a4f9a" } },
    { scope: ["constant.numeric", "keyword.other.unit", "constant.language", "string", "constant.other.color"], settings: { foreground: "#a5582c" } },
    { scope: ["variable", "variable.parameter", "support.type.custom-property", "variable.other.property"], settings: { foreground: "#2f7a52" } },
  ],
}

let pre
try { pre = await codeToHtml(code, { lang, theme }) }
catch { console.error(`code-image: no grammar for "${lang}", rendering as plain text.`); pre = await codeToHtml(code, { lang: "text", theme }) }

const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c])
const font = (w) => `url(data:font/woff2;base64,${readFileSync(join(here, "fonts", `jetbrains-mono-latin-${w}-normal.woff2`)).toString("base64")})`
const html = `<!doctype html><meta charset=utf-8><style>
@font-face{font-family:JBM;src:${font(400)}}@font-face{font-family:JBM;font-weight:500;src:${font(500)}}
body{margin:0;background:#f1f1ee}.frame{display:inline-flex;padding:72px;background:#f1f1ee}
.card{background:#fafaf9;border:1px solid #e4e4df;border-radius:24px;padding:48px 56px;box-shadow:0 1px 2px rgb(0 0 0/.04),0 12px 32px rgb(0 0 0/.05);min-width:880px}
.bar{display:flex;justify-content:space-between;gap:48px;font:500 17px JBM,ui-monospace,monospace;color:#8b8b86;margin-bottom:28px}
pre{margin:0;background:none!important;font:400 21px/1.62 JBM,ui-monospace,monospace;font-variant-ligatures:none;font-feature-settings:"calt" 0,"liga" 0}code{font:inherit}</style>
<div class=frame><div class=card>${title || link ? `<div class=bar><span>${esc(title)}</span><span>${esc(link)}</span></div>` : ""}${pre}</div></div>`

// Use an installed Chrome or Edge if there is one, else Playwright's own Chromium (downloaded once).
async function launch() {
  if (process.env.CHROME) return chromium.launch({ executablePath: process.env.CHROME })
  for (const channel of ["chrome", "msedge", undefined]) {
    try { return await chromium.launch(channel ? { channel } : {}) } catch {}
  }
  console.error("code-image: no Chrome found, downloading a headless Chromium (first run only)…")
  const cli = join(here, "node_modules", "playwright-core", "cli.js")
  const r = spawnSync(process.execPath, [cli, "install", "chromium-headless-shell"], { stdio: "inherit" })
  if (r.status !== 0) { console.error("code-image: browser download failed. Install Chrome, or set CHROME=/path/to/chrome."); process.exit(1) }
  return chromium.launch()
}

const browser = await launch()
try {
  const page = await browser.newPage({ deviceScaleFactor: 2 })
  await page.setContent(html)
  await page.evaluate(() => document.fonts.ready)
  await page.locator(".frame").screenshot({ path: out })
} finally { await browser.close() }
console.log(out)
