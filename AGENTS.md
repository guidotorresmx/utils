# AGENTS.md — `guidotorresmx/utils`

This repository hosts standalone, iframe-ready developer utilities published via GitHub Pages at `https://www.guidotorres.mx/utils/` and embedded on the main site at `https://www.guidotorres.mx/tools/`.

## Repository Structure

- `css/utils.css` — Imports the canonical design system (`https://www.guidotorres.mx/css/tokens.css` and `ui.css`) and adds utility-specific classes (`.nm-*`, `.bc-*`).
- Shared iframe bridge is available at `https://www.guidotorres.mx/js/embed-bridge.js` (`window.UtilEmbed`).
- `_template/` — Starter template (`index.html`, `util.js`) for creating new utilities.
- `<util-id>/` — Each utility lives in its own folder (e.g., `netmask/`) with `index.html` and its JS file(s).
- `index.html` — Standalone directory listing all utilities in this repository.

## Adding a New Utility

1. **Copy the template:**
   ```bash
   cp -r _template <util-id>
   ```
2. **Update `<util-id>/index.html` and `<util-id>/util.js`:**
   - Set `UTIL_ID = "<util-id>"` in `util.js`.
   - Keep `<link rel="stylesheet" href="../css/utils.css" />` so the utility automatically inherits the `guidotorres.mx` palette and responsive layout.
   - Keep the `?embed=1` check (`document.body.classList.add("is-embed")`) so the iframe background stays transparent inside `/tools/`.
   - Call `notifyParentHeight()` after every dynamic DOM height change so the parent `<iframe>` resizes without double scrollbars:
     ```js
     window.parent.postMessage(
       { type: "util-resize", id: UTIL_ID, height: document.documentElement.scrollHeight },
       "*"
     );
     ```
3. **Add the utility to `index.html`** in this repo so standalone visitors at `/utils/` can open it directly.
4. **Register the utility in the main site repo (`guidotorresmx/guidotorresmx.github.io`):**
   - Add an entry to the `UTILS` array in `js/tools.js`:
     ```js
     {
       id: "<util-id>",
       title: "Display Name",
       tag: "Category",
       description: "Short description.",
       src: "https://www.guidotorres.mx/utils/<util-id>/?embed=1",
       standalone: "https://www.guidotorres.mx/utils/<util-id>/",
     }
     ```

## Design & Coding Rules

- **No build step required:** Keep utilities pure static HTML/CSS/vanilla JS so GitHub Pages serves them directly from `main`.
- **Match the main site palette:** Use the CSS variables in `css/utils.css` (`--bg-card`, `--accent-coral`, `--accent-violet`, `--text-primary`, `--text-secondary`) rather than hardcoding off-brand colors.
- **No external secrets or network calls** unless explicitly required by the utility; prefer client-side computation.
- **Verify JS syntax** before committing:
  ```bash
  node --check <util-id>/util.js
  ```
