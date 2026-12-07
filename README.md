# Skills

[![skills.sh](https://skills.sh/b/vaunblu/skills)](https://skills.sh/vaunblu/skills)

Skills for design engineers who share their work on X. The first: code-image, which turns code into images people save.

## Install

```bash
npx skills add vaunblu/skills
```

Or, in Claude Code, as a plugin:

```
/plugin marketplace add vaunblu/skills
/plugin install vaun@vaunblu
```

Works with Claude Code, Codex, Cursor, OpenCode and any agent that reads skills.

## code-image

![The same code pasted into a post, and as a code-image card with two lines marked](assets/code-image/before-after.png)

X can't format code. Pasted code loses its indentation and monospace, and editor screenshots come out dark and tiny on a phone. This skill turns any snippet into a clean image sized for the timeline, with alt text written for you.

```bash
npx skills add vaunblu/skills --skill code-image
```

Ask your agent:

> Make a code image of the press fix in screen.tsx for my reply

It reads the real source and picks the lines that teach one idea, keeping the real values. It breaks long lines so the text stays big on a phone, and it swaps keys and internal URLs for placeholders. Then it renders the PNG, writes the alt text and tells you what it changed.

**Show a bug and its fix as a diff**

![A diff card: transformOrigin "top center" removed, the toggle's position added](assets/code-image/diff.png)

**Mark the lines that matter**

![A card with four blur steps marked, and a gradient broken across lines to fit](assets/code-image/backdrop.png)

Nothing to install beyond Node 18. The renderer is one bundled file with its fonts. It needs no browser, no npm packages and no network, so it works in sandboxed agents. [Read the skill](skills/code-image/SKILL.md).

## Contributing

`skills/code-image/scripts/render.mjs` is built. Edit `renderer/src`, then run `npm install && npm run build` in `renderer/`.

## License

MIT. JetBrains Mono is bundled under the SIL Open Font License.
