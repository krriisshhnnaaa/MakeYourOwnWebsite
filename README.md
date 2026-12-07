# Portfolio Press

A zero-build, client-side portfolio website generator built with **Vanilla JavaScript (ES Modules)** and **Tailwind CSS**. Enter your details and upload a portrait to preview and export a self-contained three-file portfolio (`index.html`, `styles.css`, and `scripts.js`) featuring a two-page **click-to-shatter** reveal transition.
Link : https://myowdeploy-foxzqf7cn-krishnnn.vercel.app/
---

## Features

- **No-build client-side generator** — Runs directly in the browser using native ES modules and Tailwind CSS CDN.
- **Live two-page specimen preview** — Updates in real time as you enter your name, bio, and portrait photo, showing the light editorial cover (`Page 1`) layered over the dark `PORTFOLIO` cover (`Page 2`).
- **Normalized JSON payload** — Collects user inputs into a structured JSON object (`User_Title`, `User_Name`, `User_info`, `Linkedin_link`, `User_photo`), embeds uploaded images as Base64 Data URLs, escapes HTML special characters, and validates `http(s)://` LinkedIn URLs.
- **Template compilation** — Fetches and parses `templates/template.html`, `templates/template.css`, and `templates/template.js` into ready-to-host `index.html`, `styles.css`, and `scripts.js` files while displaying `"Preparing your website..."` status feedback.
- **Gated press-and-hold export with destination folder control** — Keeps the export section hidden until all three files finish generating, then lets you name the destination folder (packaging `<folder>/index.html`, `styles.css`, and `scripts.js` into `<folder>.zip` in Downloads) or optionally pick a parent directory on disk via the File System Access API (`showDirectoryPicker`, Chromium on `localhost`/`https://`) before holding for 1 second to export.
- **Interactive shatter portfolio output** — Clicking anywhere on Page 1 of the generated site breaks the viewport into a jittered 3D triangular mesh (`Element.prototype.animate`) to reveal Page 2 underneath, while links marked with `data-no-shatter` (such as LinkedIn) open normally.

---

## Quick Start

> **Important:** Serve the project over HTTP rather than opening `index.html` via `file://`. Browsers block `fetch()` requests to `templates/*` and ES module imports on `file://` URLs.

Start a local static server from the repository root:

```bash
python3 -m http.server 8080
```

Or using Node:

```bash
npx serve .
```

Then open `http://localhost:8080/` in your browser.

---

## Usage Workflow

1. **Enter your details** in the form:
   - **Full name** *(required)*
   - **Page title** *(optional — defaults to `<Full name> | Portfolio`)*
   - **Basic info** *(required — short bio or introduction)*
   - **LinkedIn link** *(optional — automatically prepends `https://` if omitted; defaults to `#` if empty)*
   - **Portrait photo** *(optional — PNG with transparent background recommended, JPG/WebP/SVG/GIF supported via click or drag-and-drop)*
2. **Inspect the Live specimen** card on the right as you type and upload your portrait.
3. **Click `Generate website`**:
   - Displays `"Preparing your website..."` while encoding the portrait, building the JSON config, and parsing the files in `templates/`.
   - Reveals the **JSON payload** preview, the **Prepared files** list, and the hold-to-download button.
4. **Choose destination & export**:
   - Edit **Destination folder name** (auto-suggested from your name, e.g. `ada-lovelace-portfolio`).
   - *(Optional, Chrome/Edge on `localhost` or `https://`)* Click **Choose folder** to select a parent directory on disk and write `<folder-name>/index.html`, `styles.css`, and `scripts.js` directly into it.
   - Otherwise (or in Firefox/Safari), export automatically bundles those three files inside `<folder-name>/` inside a single `<folder-name>.zip` download.
   - **Press and hold** the export button for **1 second** to complete the save or download.
5. **Open the exported `index.html`** in a browser (from the extracted `.zip` folder or chosen directory) and click anywhere on Page 1 to trigger the shatter reveal.

---

## Project Structure

```text
.
├── index.html                  # Main Portfolio Press builder UI & live specimen preview
├── styles/
│   └── main.css                # Hold-button progress fill, dropzone drag state, reduced-motion rules
├── WorkingPart/
│   ├── app.js                  # Form lifecycle, specimen preview sync, destination & status handling
│   ├── state.js                # Data URL photo encoding, LinkedIn normalization, JSON builder
│   ├── templateParser.js       # Fetches /templates, escapes HTML, swaps placeholders & asset paths
│   ├── downloader.js           # Folder picker, directory writer, .zip trigger & 1s hold controller
│   └── zipBuilder.js           # Zero-dependency Vanilla JS PKZIP archive builder
└── templates/
    ├── template.html           # Two-page shatter portfolio HTML template
    ├── template.css            # Page 1, Page 2, and .shatter-layer / .shatter-shard styles
    └── template.js             # Triangular mesh shatter animation & click handler
```

---

## Template Placeholders & Output Mapping

During generation, `WorkingPart/templateParser.js` reads the files inside `templates/` and applies the following transformations:

| Template Token / Reference | Output Value / Target |
| --- | --- |
| `{{User_Title}}` | Escaped `User_Title` (or `<User_Name> \| Portfolio`) |
| `{{User_Name}}` | Escaped `User_Name` |
| `{{User_info}}` | Escaped `User_info` |
| `{{Linkedin_link}}` | Validated `http://` or `https://` URL (or `#`) |
| `{{User_photo}}` | Uploaded image Base64 Data URL (or `photo.png` fallback) |
| `href="template.css"` | Rewritten to `href="styles.css"` |
| `src="template.js"` | Rewritten to `src="scripts.js"` |

Exported files:
- `templates/template.html` → `index.html`
- `templates/template.css` → `styles.css`
- `templates/template.js` → `scripts.js`

---

## Browser & Accessibility Notes

- **Reduced motion:** Both the builder UI (`styles/main.css`) and the generated portfolio (`templates/template.css` / `templates/template.js`) honor `prefers-reduced-motion: reduce`, replacing the 3D shard animation with a clean opacity fade.
- **Keyboard support:** The hold-to-download button supports holding `Space` or `Enter` in addition to mouse/touch pointer hold, and exposes live progress via `aria-valuenow` on its inner `[role="progressbar"]`.
- **Self-contained exports:** Because uploaded portraits are embedded as Base64 Data URLs inside the generated `index.html`, only the three exported files (`index.html`, `styles.css`, `scripts.js`) are needed to host or share your portfolio.

---

## Credits

- **Builder UI design system:** Guided by [`unslop`](https://heydamir.design/unslop) by Damir Sokolovsky ([@heydamir](https://x.com/heydamir)), licensed under CC BY 4.0.
- **Typography:** Google Fonts (`Instrument Sans`, `Newsreader`, and `JetBrains Mono` in the builder; `Comfortaa`, `Nunito`, and `Playfair Display` in the generated portfolio).
