// What the page takes from the app: sunrise and sunset worked out as the app does (web/assets/sun.js), and its marks (icons.svg).
//   node tools/build-app.mjs [path to the app]
import path from "node:path";
import fs from "node:fs";
import { bundle, appPath } from "./app.mjs";

const root = path.resolve(import.meta.dirname, "..");
const app = appPath(process.argv[2]);

fs.writeFileSync(path.join(root, "web/assets/sun.js"), await bundle(app, `export { todaysLight, whereFromZone } from "./world/sun";`, { minify: true }));

const { MARKS, TONES } = await import("data:text/javascript;base64," + Buffer.from(await bundle(app, `export { MARKS, TONES } from "./design/marks";`)).toString("base64"));
const mix = ([a, b]) => "#" + [1, 3, 5].map((i) => Math.round((parseInt(a.slice(i, i + 2), 16) + parseInt(b.slice(i, i + 2), 16)) / 2).toString(16).padStart(2, "0")).join("");
// One flat colour to a side: not every browser finds a gradient in another file.
const part = (p) => (p.w ? `<path d="${p.d}" fill="none" stroke="${mix(TONES.deep[p.t])}" stroke-width="${p.w}" stroke-linecap="round" stroke-linejoin="round"/>` : `<path d="${p.d}" fill="${mix(TONES.deep[p.t])}"/>`);
const used = [...new Set([...fs.readFileSync(path.join(root, "web/index.html"), "utf8").matchAll(/icons\.svg#(\w+)/g)].map((m) => m[1]))];
for (const n of used) if (!MARKS[n]) throw new Error(`The app has no mark called "${n}"`);
fs.writeFileSync(path.join(root, "web/assets/icons.svg"), `<svg xmlns="http://www.w3.org/2000/svg">${used.map((n) => `<symbol id="${n}" viewBox="0 0 24 24">${MARKS[n].map(part).join("")}</symbol>`).join("")}</svg>`);
console.log("sun.js, and", used.length, "marks:", used.join(", "));
