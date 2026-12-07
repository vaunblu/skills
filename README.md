# Skills

[![skills.sh](https://skills.sh/b/vaunblu/skills)](https://skills.sh/vaunblu/skills)

Skills for design engineers who share their work. Made with what I learned posting 100 hours of motion and UI work on X.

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

![A code snippet pasted into a post next to the same snippet as a code-image card](assets/code-image/before-after.png)

X can't format code. This skill turns any snippet into a clean image sized for the timeline, with alt text written for you.

```bash
npx skills add vaunblu/skills --skill code-image
```

Ask your agent:

> Make a code image of the spring in src/disc.ts for my reply

It reads the real source, trims to the lines that teach the idea, keeps the numbers, removes secrets, renders the PNG and writes the alt text. It also tells you where the image goes in the thread.

**Mark the line that matters,** or **show a bug and its fix as a diff:**

![A diff card: the page scaled from its top center, removed, and from the toggle, added](assets/code-image/example-diff.png)

Nothing to install beyond Node 18. The renderer is one bundled file with its fonts. It needs no browser, no npm packages and no network, so it works in sandboxed agents. [Read the skill](skills/code-image/SKILL.md).

## Contributing

`skills/code-image/scripts/render.mjs` is built. Edit `renderer/src`, then run `npm install && npm run build` in `renderer/`.

## License

MIT. JetBrains Mono is bundled under the SIL Open Font License.
