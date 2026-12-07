---
name: code-image
description: Render a code snippet as a clean, readable PNG for X (Twitter) posts and replies, plus alt text people can copy. Use when the user wants to share code on X or another platform that can't format code, asks for a "code image", "code screenshot" or "code card", or wants a snippet turned into an image for a post.
---

# Code image

X can't format code: no code blocks, no monospace, and screenshots from an editor come out dark, cramped or cropped. This skill turns a snippet into one consistent image sized for the timeline, and writes the alt text.

## 1. Write the snippet

1. Take the code from the real source file, never from memory. Keep the real numbers and names. They're what people save.
2. Trim to the part that teaches the idea, ideally 6 to 25 lines. Cut imports, types and boilerplate that don't matter to the point.
3. Start with a one-line comment that states the idea in plain words, e.g. `// Blur scales with distance: 1px per 40px traveled`.
4. Keep lines under about 90 characters, or the image gets wide and the text shrinks on the timeline.
5. Save it to a temp file with the filename the code would really live in (`sheet.tsx`, `backdrop.css`). The name shows in the card header and picks the syntax highlighting.

## 2. Render

```bash
node <this skill's directory>/scripts/render.mjs /tmp/sheet.tsx /tmp/sheet-code.png --link example.com/sheet
```

- `--title` overrides the header filename. `--link` puts a URL or handle on the right of the header. Leave it off if there's nothing to link.
- `--lang` overrides the language when the extension doesn't say it (any Shiki language id).
- Pass `-` instead of a file to read the code from stdin.

The first run installs two npm packages next to the script, and downloads a headless Chromium only if no Chrome or Edge is installed. Later runs take about a second. Set `CHROME=/path/to/chrome` to use a specific browser.

## 3. Check and hand over

1. Open the PNG and look at it: nothing cut off, no ligatures (`=>` stays two characters), header readable.
2. Give the user the PNG path.
3. Give the alt text: the same code as plain text, one statement per line, so people using screen readers or wanting to copy it can. X allows 1,000 characters of alt text. If the code is longer, describe what it does in one sentence and include the key lines.
4. Suggest where it goes: in reply 1 of the thread with one sentence on the non-obvious part (the bug or gotcha). The main post keeps the video or demo.

## The look

Don't restyle per post. One look across posts is what makes them recognizable.

- Light background `#f1f1ee`, card `#fafaf9` with a 1px `#e4e4df` border, 24px radius and a soft shadow.
- JetBrains Mono (bundled, SIL Open Font License), code at 21px with 1.62 line height, ligatures off.
- Header: filename left, link right, `#8b8b86`.
- Muted syntax colors: functions and tags teal `#3f6f7a`, keywords and properties purple `#7a4f9a`, numbers and strings rust `#a5582c`, variables green `#2f7a52`, comments gray.
- Rendered at 2x, cropped to the frame.
