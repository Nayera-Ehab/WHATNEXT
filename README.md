# WHATNEXT — HTML Foundation

This package contains the HTML-only foundation for the WHATNEXT multi-page application (MPA).

## Run locally

1. Extract `WHATNEXT-HTML.zip`.
2. Open the folder in Visual Studio Code.
3. Start a local server (for example, VS Code Live Server).
4. Open `index.html`.

The HTML references the planned shared stylesheets at `assets/css/main.css`, `assets/css/components.css`, and `assets/css/responsive.css`. Those CSS files are intentionally not part of this HTML-only delivery. The related source image assets are included under `assets/images/source/` so that image references resolve.

## Architecture

- `pages/public/`: public marketing pages.
- `pages/auth/`: account access and recovery pages.
- `pages/onboarding/`: profile setup.
- `pages/app/`: authenticated workspace pages.
- `assets/images/source/`: original visual assets carried forward from the WHATNEXT-PRO reference archive.
- `docs/`: page inventory, navigation map and quality report.

## Scripts and data
`assets/js/app.js` (ES module) handles the menu, demo forms, saved items and opportunity details using `data/opportunities.json`. See `docs/` for QA, changes and limitations.
