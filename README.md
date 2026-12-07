# Skills

Agent skills for design engineering. Work with Claude Code, Codex, Cursor and any agent that reads skills.

```bash
npx skills add vaunblu/skills
```

## code-image

![A code snippet pasted into a post next to the same snippet as a clean code card](assets/code-image/before-after.png)

Turns any code snippet into a clean image sized for the X timeline, with alt text written for you.

```bash
npx skills add vaunblu/skills --skill code-image
```

### Use it

Ask your agent:

> Make a code image of the spring function in src/disc.ts for my post

It trims the snippet to the part that matters, renders the PNG and gives you alt text to paste into X's image description.

### What you get

- One fixed light style: JetBrains Mono, ligatures off, muted syntax colors, filename and an optional link in the header.
- 2x resolution, cropped to the card.
- Any language Shiki supports.
- A warning when lines run past 90 characters, so text stays big on the timeline.

![Example code card](assets/code-image/example.png)

### Run it yourself

```bash
node .claude/skills/code-image/scripts/render.mjs sheet.tsx sheet.png --link example.com/sheet
```

| Flag | |
|---|---|
| `--title` | Header filename (defaults to the file's name) |
| `--link` | Text on the right of the header |
| `--lang` | Language when the extension doesn't say it |

Pass `-` to read from stdin.

Needs Node 18+. The first run installs two packages (Shiki, Playwright Core) next to the script and uses your Chrome or Edge. With neither installed, it downloads a headless Chromium once. Set `CHROME=/path/to/chrome` to pick a browser.

JetBrains Mono is bundled under the SIL Open Font License.

## License

MIT
