# Adriel's website

Live at https://samcladson.github.io/adriel-app/. Everything in `web/` is published by GitHub Pages whenever it changes on `master`.

**The idea:** scrolling the page is one day with God. It opens before sunrise on a seed in the ground. As you scroll, the sun crosses one living landscape and the seed grows into a tree, until night falls and the next morning comes.

- The landscape is real 3D (`src/land`, using three.js), drawn live behind the words. Growth follows the app's own days: blossom from 34, the nine named fruit from 46, a seedling at 120.
- `web/assets/site.js` holds the day itself: for each section, the hour, how far the tree has grown, and where you stand. It also finds the words on screen, so the land can dim behind them and they stay easy to read.
- Slower devices get a slightly softer picture, never a slower page. Without 3D there are still pictures, with less motion the views stand still, and without scripts every word is on the page.

| To change | Do this |
| --- | --- |
| Words | Edit `web/index.html` |
| The look | Edit `web/assets/site.css` |
| The hours, views and movement | Edit `DAY` in `web/assets/site.js` |
| The landscape | Edit `src/land`, then `node tools/build-land.mjs` |
| The six screens in the phone, after the app changes | In the app: `npx expo start --web --port 8090`. Then here: `node tools/build-screens.mjs`. The words in them are made up (`tools/sample.mjs`) |
| The ten windows, after the app's landscape changes | `node tools/build-places.mjs` (needs the app beside this folder) |
| The app's marks and the sunrise times | `node tools/build-app.mjs` (needs the app beside this folder) |
| The loading picture, stills and sharing card | Serve `web/`, then `node tools/build-stills.mjs <address>` |
| The legal pages | `node tools/build-legal.mjs`. It won't write them while anything is still blank |

The tools look for `esbuild`, `three`, `sharp` and `puppeteer-core` in the folder named by `TOOLS`, or in this one.

Add `?look` to the address to let a test jump to any part of the day, or `?flat` to see the page without 3D.

The fonts are Playfair Display and Lato, under the SIL Open Font License. three.js is under the MIT License.
