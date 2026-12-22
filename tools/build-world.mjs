// Makes tools/out/world.js (the app's landscapes, for build-places.mjs) and, for the page, web/assets/sun.js and icons.svg.
//   node tools/build-world.mjs [path to the app]
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";
import fs from "node:fs";
const here = path.dirname(fileURLToPath(import.meta.url));
const app = path.resolve(process.argv[2] ?? path.join(here, "../../adriel"), "src");
const from = process.env.TOOLS ? path.join(process.env.TOOLS, "package.json") : import.meta.url;
const esbuild = createRequire(from)("esbuild");
const stub = path.join(here, "stubs/native.js");
const out = path.join(here, "out/world.js");
fs.mkdirSync(path.dirname(out), { recursive: true });
await esbuild.build({
  entryPoints: [path.join(here, "world-entry.js")],
  bundle: true, format: "esm", minify: true, target: "es2019", outfile: out, treeShaking: true, legalComments: "none",
  define: { __DEV__: "false" },
  plugins: [{
    name: "app",
    setup(b) {
      b.onResolve({ filter: /^@app\// }, (a) => {
        const base = path.join(app, a.path.slice(5));
        return { path: [".ts", ".tsx"].map((x) => base + x).find((f) => fs.existsSync(f)), sideEffects: false };
      });
      b.onResolve({ filter: /^[^./]/ }, (a) => (a.kind === "entry-point" || path.isAbsolute(a.path) ? undefined : { path: stub, sideEffects: false }));
      b.onLoad({ filter: /src[\\/].*\.tsx?$/ }, (a) => {
        let contents = fs.readFileSync(a.path, "utf8");
        // The site lays the meadow out for wide screens, so it needs two of the painter's own tools.
        if (/Sky\.tsx$/.test(a.path)) contents += "\nexport { svgDoc as __svgDoc, segBody as __segBody };";
        return { contents, loader: a.path.endsWith("x") ? "tsx" : "ts" };
      });
    },
  }],
  logLevel: "warning",
});
console.log("world.js", Math.round(fs.statSync(out).size / 1024), "KB");

// Sunrise and sunset where the visitor is, worked out as the app does it.
await esbuild.build({
  stdin: { contents: `export { sunTimes, whereFromZone } from "./world/sun";`, resolveDir: app, loader: "ts" },
  bundle: true, format: "esm", minify: true, treeShaking: true, target: "es2019", outfile: path.join(here, "../web/assets/sun.js"), define: { __DEV__: "false" },
  plugins: [{ name: "stub", setup(b) { b.onResolve({ filter: /^(react|react-native|react-native-svg|expo.*)$/ }, () => ({ path: stub, sideEffects: false })); } }],
});

// The app's icons, as one sheet of symbols.
const icons = ["book", "quote", "leaf", "hands", "heart", "flame", "seed", "steps", "adriel", "mail", "check", "sprout", "sunrise", "lock", "sun", "moonStar", "userX", "arrow", "bookmark", "eyeOff"];
const r = await esbuild.build({
  stdin: { contents: `export { iconSvg } from "./design/Icon";`, resolveDir: app, loader: "ts" }, bundle: true, format: "esm", write: false, define: { __DEV__: "false" },
  plugins: [{ name: "stub", setup(b) { b.onResolve({ filter: /^(react|react-native|react-native-svg|expo.*)$/ }, () => ({ path: stub })); } }],
});
const { iconSvg } = await import("data:text/javascript;base64," + Buffer.from(r.outputFiles[0].text).toString("base64"));
const symbols = icons.map((n) => `<symbol id="${n}" viewBox="0 0 24 24">${iconSvg(n, "currentColor", 24).replace(/^<svg[^>]*>/, "").replace(/<\/svg>$/, "")}</symbol>`).join("");
fs.writeFileSync(path.join(here, "../web/assets/icons.svg"), `<svg xmlns="http://www.w3.org/2000/svg">${symbols}</svg>`);
console.log("icons.svg", icons.length, "icons");
