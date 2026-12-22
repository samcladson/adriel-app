# Adriel's website

Live at https://samcladson.github.io/adriel-app/. Everything in `web/` is published by GitHub Pages whenever it changes on `master`.

The sky, the moods, the sunrise times and the plant are drawn by the app's own code, so the site always matches the app.

| To change | Do this |
| --- | --- |
| Words | Edit `web/index.html` |
| The look | Edit `web/assets/site.css` and `site.js` |
| The landscapes, after the app's change | `node tools/build-world.mjs` (needs the app beside this folder, and `esbuild`) |
| The legal pages | `node tools/build-legal.mjs`. It won't write them while anything is still blank |

The fonts are Playfair Display and Lato, under the SIL Open Font License.
