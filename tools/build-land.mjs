// Bundles the living landscape (src/land, with the parts of three.js it uses) into web/assets/land.js.
//   TOOLS=<folder holding node_modules/esbuild and node_modules/three> node tools/build-land.mjs
import { createRequire } from "node:module";
import path from "node:path";
import fs from "node:fs";
import zlib from "node:zlib";
const root = path.resolve(import.meta.dirname, "..");
const need = createRequire(path.join(path.resolve(process.env.TOOLS ?? root), "x.js"));
const out = path.join(root, "web/assets/land.js");
await need("esbuild").build({
  entryPoints: [path.join(root, "src/land/index.js")], outfile: out, bundle: true, format: "esm", minify: true, target: "es2021", legalComments: "eof",
  nodePaths: [path.join(process.env.TOOLS ?? root, "node_modules")],
});
const f = fs.readFileSync(out);
console.log(`land.js ${Math.round(f.length / 1024)} KB, ${Math.round(zlib.gzipSync(f).length / 1024)} KB zipped`);
