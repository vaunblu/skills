// Source of skills/code-image/scripts/render.mjs. Build with `npm run build` in renderer/.
// Renders code to PNG with Shiki (JS regex engine), Satori and resvg (WASM): no browser, no install.
import { readFileSync, writeFileSync, mkdirSync, existsSync, statSync } from "node:fs"
import { dirname, join, basename, extname, resolve } from "node:path"
import { fileURLToPath } from "node:url"
import { createHighlighterCore } from "shiki/core"
import { createJavaScriptRegexEngine } from "shiki/engine/javascript"
import satori from "satori"
import { initWasm, Resvg } from "@resvg/resvg-wasm"
import { LANGS, ALIASES } from "./langs.mjs"

const HELP = `Usage: node render.mjs <file...|-> [options]

  -o, --out <path>     PNG path for one input, or a folder for several
  --title <text>       Header left (default: the file name)
  --link <text>        Header right, e.g. a URL or handle
  --lang <id>          Language when the extension doesn't say it
  --highlight <lines>  Lines to mark, e.g. 3 or 2,5-7
  --diff               Lines starting with "+" or "-" show as added or removed

Prints the path of each PNG written.`

// ---- Look (fixed) -----------------------------------------------------------
const C = {
  page: "#f1f1ee", card: "#fafaf9", border: "#e4e4df", muted: "#8b8b86", text: "#1f1f1e",
  teal: "#3f6f7a", purple: "#7a4f9a", rust: "#a5582c", green: "#2f7a52",
  mark: "rgba(63,111,122,0.09)", markEdge: "#3f6f7a",
  add: "rgba(47,122,82,0.10)", addEdge: "#2f7a52", del: "rgba(176,64,48,0.09)", delEdge: "#b04030",
}
const SIZE = 22, LINE = Math.round(SIZE * 1.6), CHAR = SIZE * 0.6 // JetBrains Mono advance is 600/1000 em
const HEAD = 17, HEAD_GAP = 24
const PAD_X = 48, PAD_Y = 40, OUTER = 40, BAR = 4
const MIN_COLS = 44, WARN_COLS = 64, MAX_RATIO = 2 // wider than 2:1 gets letterboxed small on phones
const SCALE = 2

const theme = {
  name: "code-image", type: "light",
  colors: { "editor.background": C.card, "editor.foreground": C.text },
  tokenColors: [
    { scope: ["comment", "punctuation.definition.comment"], settings: { foreground: C.muted } },
    { scope: ["entity.name.tag", "entity.other.attribute-name.class", "entity.other.attribute-name.pseudo-class", "entity.name.function", "support.function", "entity.name.type", "support.class", "support.type.primitive", "support.type.builtin"], settings: { foreground: C.teal } },
    { scope: ["support.type.property-name", "meta.property-name", "keyword", "storage", "entity.other.attribute-name"], settings: { foreground: C.purple } },
    { scope: ["constant.numeric", "keyword.other.unit", "constant.language", "string", "constant.other.color"], settings: { foreground: C.rust } },
    { scope: ["variable", "variable.parameter", "support.type.custom-property", "variable.other.property"], settings: { foreground: C.green } },
  ],
}

// ---- Args -------------------------------------------------------------------
const argv = process.argv.slice(2)
const valued = new Set(["-o", "--out", "--title", "--link", "--lang", "--highlight"])
const opts = {}, inputs = []
for (let i = 0; i < argv.length; i++) {
  const a = argv[i]
  if (a === "-h" || a === "--help") { console.log(HELP); process.exit(0) }
  if (a === "--diff") opts.diff = true
  else if (valued.has(a)) opts[a.replace(/^-+/, "") === "o" ? "out" : a.replace(/^-+/, "")] = argv[++i]
  else if (a.startsWith("--")) fail(`unknown option ${a}`)
  else inputs.push(a)
}
if (!inputs.length) { console.log(HELP); process.exit(1) }

function fail(msg) { console.error("code-image: " + msg); process.exit(1) }
const warn = (msg) => console.error("code-image: " + msg)

function parseLines(spec = "") {
  const set = new Set()
  for (const part of spec.split(",").filter(Boolean)) {
    const [a, b = a] = part.split("-").map(Number)
    if (!a || !b) fail(`bad --highlight "${spec}"`)
    for (let n = a; n <= b; n++) set.add(n)
  }
  return set
}

// ---- Setup ------------------------------------------------------------------
const here = dirname(fileURLToPath(import.meta.url))
await initWasm(readFileSync(join(here, "resvg.wasm")))
const fonts = [
  { name: "JBM", data: readFileSync(join(here, "fonts", "JetBrainsMono-Regular.ttf")), weight: 400, style: "normal" },
  { name: "JBM", data: readFileSync(join(here, "fonts", "JetBrainsMono-Medium.ttf")), weight: 500, style: "normal" },
]
const highlighter = await createHighlighterCore({ themes: [theme], langs: [], engine: createJavaScriptRegexEngine({ forgiving: true }) })

async function tokens(code, lang) {
  const id = ALIASES[lang] || lang
  if (!LANGS[id]) { if (lang !== "text") warn(`no grammar for "${lang}", rendering as plain text`); return code.split("\n").map((l) => [{ content: l, color: C.text }]) }
  if (!highlighter.getLoadedLanguages().includes(id)) await highlighter.loadLanguage(await LANGS[id]())
  return highlighter.codeToTokensBase(code, { lang: id, theme: "code-image" })
}

// ---- Render -----------------------------------------------------------------
const h = (type, style, children) => ({ type, props: { style, children } })

async function render(src, out) {
  const raw = readFileSync(src === "-" ? 0 : src, "utf8").replace(/\t/g, "  ").replace(/\s+$/, "")
  if (!raw) fail(`${src} is empty`)
  let lines = raw.split("\n")
  const ext = src === "-" ? "" : extname(src).slice(1).toLowerCase()
  const lang = opts.lang || ext || "text"
  const title = opts.title ?? (src === "-" ? "" : basename(src))
  const link = opts.link || ""
  const marked = parseLines(opts.highlight)

  // Diff mode: the first column is the marker, the rest is code.
  const kinds = lines.map((l) => (opts.diff && /^[+-]/.test(l) ? (l[0] === "+" ? "add" : "del") : null))
  if (opts.diff) lines = lines.map((l) => (/^[+ -]/.test(l) ? l.slice(1) : l))
  const toks = await tokens(lines.join("\n"), lang)

  const cols = Math.max(...lines.map((l) => [...l].length))
  if (cols > WARN_COLS) warn(`${basename(src)}: longest line is ${cols} characters. Past ${WARN_COLS} the text gets hard to read on a phone.`)
  if (lines.length > 30) warn(`${basename(src)}: ${lines.length} lines. Past about 25 the image gets tall and small in the timeline.`)

  const gutter = opts.diff ? 2 * CHAR : 0
  const codeW = Math.ceil(Math.max(cols, MIN_COLS) * CHAR + gutter) // whole pixels: resvg ignores fitTo for a fractional width
  const headW = Math.ceil(([...title].length + [...link].length) * HEAD * 0.6 + 48)
  const cardW = Math.max(codeW, headW) + PAD_X * 2 + 2
  const header = title || link
  const cardH = lines.length * LINE + (header ? HEAD + 8 + HEAD_GAP : 0) + PAD_Y * 2 + 2
  const width = cardW + OUTER * 2
  const height = Math.max(cardH + OUTER * 2, Math.ceil(width / MAX_RATIO))

  const row = (line, i) => {
    const kind = kinds[i] || (marked.has(i + 1) ? "mark" : null)
    const bg = kind ? C[kind] : "transparent"
    const edge = kind ? C[kind + "Edge"] : "transparent"
    const spans = line.map((t) => h("span", { color: t.color || C.text, whiteSpace: "pre" }, t.content))
    const marker = opts.diff ? [h("span", { width: gutter, color: edge, whiteSpace: "pre" }, kind === "add" ? "+" : kind === "del" ? "−" : " ")] : []
    return h("div", {
      display: "flex", height: LINE, alignItems: "center", backgroundColor: bg,
      marginLeft: -PAD_X, marginRight: -PAD_X, paddingLeft: PAD_X - BAR, paddingRight: PAD_X,
      borderLeft: `${BAR}px solid ${edge}`,
    }, [...marker, ...(spans.length ? spans : [h("span", {}, " ")])])
  }

  const tree = h("div", { display: "flex", width, height, alignItems: "center", justifyContent: "center", backgroundColor: C.page, fontFamily: "JBM" }, [
    h("div", {
      display: "flex", flexDirection: "column", boxSizing: "border-box", width: cardW, padding: `${PAD_Y}px ${PAD_X}px`, backgroundColor: C.card,
      border: `1px solid ${C.border}`, borderRadius: 24, boxShadow: "0 1px 2px rgba(0,0,0,0.04), 0 12px 32px rgba(0,0,0,0.05)",
    }, [
      ...(header ? [h("div", { display: "flex", justifyContent: "space-between", fontSize: HEAD, fontWeight: 500, color: C.muted, marginBottom: HEAD_GAP, height: HEAD + 8, alignItems: "center" }, [h("span", {}, title), h("span", {}, link)])] : []),
      h("div", { display: "flex", flexDirection: "column", fontSize: SIZE, fontWeight: 400 }, toks.map(row)),
    ]),
  ])

  const svg = await satori(tree, { width, height, fonts })
  const png = new Resvg(svg, { fitTo: { mode: "width", value: width * SCALE }, font: { loadSystemFonts: false } }).render().asPng()
  mkdirSync(dirname(resolve(out)), { recursive: true })
  writeFileSync(out, png)
  console.log(out)
}

const isDir = (p) => p && ((existsSync(p) && statSync(p).isDirectory()) || p.endsWith("/"))
if (inputs.length > 1 && opts.out && !isDir(opts.out)) fail("with several inputs, --out must be a folder")
for (const src of inputs) {
  const name = (src === "-" ? "code" : basename(src).replace(/\.[^.]+$/, "")) + ".png"
  const out = !opts.out ? (src === "-" ? name : join(dirname(src), name)) : isDir(opts.out) ? join(opts.out, name) : opts.out
  await render(src, out)
}
