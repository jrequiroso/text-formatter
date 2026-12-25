# Unicode Text Formatter + Editor

A small Vue 3 web app for converting plain text into styled Unicode variants
(bold, italic, script, double-struck, monospace, bubble, and more). It also
includes an editor mode that applies styles to highlighted selections.

Live demo: https://jrequiroso.github.io/text-formatter/

## Features

- Unicode formatter with multiple style variants
- Text editor mode with selection-based formatting
- Case presets for common naming and sentence styles
- Undo/redo support for editor changes, one step per typed word
- Keyboard shortcuts for bold/italic typing mode in the editor
- Straight-quotes action for replacing curly single and double quotes
- Convert-Markdown action for converting Markdown emphasis into Unicode styles
- Remove-format action for selected text or full text reset
- Light and dark theme toggle that follows the system theme until you change it
- Text, theme, and open tab saved in the browser (local storage)
- Layouts for desktop, tablet, and phone
- One-click copy for each formatted output and editor content

## Usage

Use the **Quick styles** tab to see your text in every style. Type or paste text
once, then choose **Copy** on the style you need, or **Edit this** to continue in
the editor.

Use the **Editor** tab for longer text. The toolbar and the word count stay in
view while the text scrolls.

- Select text, then choose a style to apply it to the selection. Choose the same
  style again to remove it.
- With no text selected, choose a style to type in it. Choose it again, or press
  Escape, to stop.
- Press Ctrl+B, Ctrl+I, or Ctrl+U (Command on a Mac) for bold, italic, or underline.
- Combine **Strikethrough** and **Underline** with each other and with any letter style.
- **Case** and **Clean up** change the selected text, or all text when nothing is
  selected. Presets that join words, such as `snake_case`, convert each line
  separately.
- **Remove Format** turns styled text back into plain text.
- **Straight Quotes** replaces curly single and double quotes with straight quotes.
- **Convert Markdown** turns pasted Markdown into readable text. It converts bold,
  italic, and strikethrough to Unicode styles, and keeps line breaks, code, and
  URLs exact.
- **Undo** reverses any change, including **Clear**.

## Project Structure

- `index.html`: app shell and Vue templates
- `formatter-core.js`: shared Unicode transform and case-preset logic
- `formatter-storage.js`: saved text, theme, and tab, with a fallback when storage is blocked
- `formatter-history.js`: editor undo/redo history
- `main.js`: Vue app state and editor interactions
- `package.json`: test script configuration
- `style.css`: theme and layout styles
- `test/`: unit tests for happy and unhappy paths

## Run Locally

Because this is a static site, you can run it with any local HTTP server.

Option 1 (Python):

```bash
python -m http.server 8080
```

Then open `http://localhost:8080`.

Option 2 (VS Code Live Server):

- Open the project folder
- Start Live Server from `index.html`

## Build

No build step is required in the current setup.

## Testing

Run the unit tests with:

```bash
npm test
```

Use a modern Node.js version that supports the built-in test runner. Node 20+
is recommended.

## Deploy

This project can be deployed to any static host:

- GitHub Pages
- Netlify
- Vercel static deployment

For GitHub Pages, publish the repository root (or a dedicated branch/folder)
as a static site.

## Notes

- Unicode styling is character-map based and may render differently by platform
  or font.
- Some styles have no digits. Dark Bubble and Squared have capital letters only.
- Accented letters are styled as a base letter plus its accent.
- Screen readers may skip styled letters or read them one by one, and searching for
  the normal word may not find them. Use styles on short parts of a text.

### Add a style

1. In `formatter-core.js`, add a character map to `variants`, or a combining mark to
   `lineStyles`.
2. Add its name to a group in `styleGroups`. The menu and Quick styles read from there.
3. Run `npm test`. It checks that every character exists and converts back to plain text.

## License

MIT
