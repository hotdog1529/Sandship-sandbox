# Underwell Pit — Sandbox

This is a small, fan-made sandbox inspired by *Sandship: The Last Engineer*. It is an original project that uses simple SVG shapes and programmatic rendering — no official game assets are included.

## Features
- Place and move blocks
- Drill holes, cut blocks, weld nearby blocks together
- Spawn simple "people" entities that obey a light physics simulation
- Simple toolbar and HUD
- Single-file JavaScript, small CSS, no dependencies

## How to publish on GitHub Pages (quick)
1. Create a new GitHub repository (e.g. `underwell-sandbox`).
2. Add the files from this repo (`index.html`, `style.css`, `app.js`, `README.md`, `LICENSE`) to the repository root, commit and push.
3. In the repository settings → Pages:
   - Choose branch: `main` (or `master`) and folder: `root` (or `docs/` if you prefer)
   - Save — GitHub will publish the site at `https://<your-username>.github.io/<repo-name>/` within a minute or two.
4. Visit the published URL.

If you prefer to keep pages in `/docs`, move the files into a `docs/` folder and select that folder in Pages settings.

## License & Attribution
This project is MIT licensed. The UI includes the line:

> Inspired by the game *Sandship: The Last Engineer*

This project is fan-made and not affiliated with the game's creators.

## Customizing
- Edit `app.js` to change tool behaviors.
- Replace SVG icons in `index.html` with your own if you add original artwork (do not use official game images unless you have rights).
