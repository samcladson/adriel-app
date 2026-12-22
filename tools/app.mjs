// Reads parts of the app's own code, so the site says and shows what the app does.
import { createRequire } from "node:module";
import path from "node:path";
import fs from "node:fs";

const root = path.resolve(import.meta.dirname, "..");
/** Finds a tool (esbuild, sharp, puppeteer-core) in the folder named by TOOLS, or in this one. */
export const need = createRequire(path.join(path.resolve(process.env.TOOLS ?? root), "x.js"));
export const chrome = process.env.CHROME ?? "C:/Program Files/Google/Chrome/Application/chrome.exe";

export function appPath(given) {
  const app = path.resolve(given ?? path.join(root, "../adriel"), "src");
  if (!fs.existsSync(app)) throw new Error(`The app isn't at ${app}`);
  return app;
}

/** Bundles a line or two of code written as if it stood in the app's src folder. */
export async function bundle(app, contents, { minify = false } = {}) {
  const r = await need("esbuild").build({ stdin: { contents, resolveDir: app, loader: "ts" }, bundle: true, write: false, format: "esm", minify, treeShaking: true, target: "es2020", define: { __DEV__: "false" }, legalComments: "none" });
  return r.outputFiles[0].text;
}
