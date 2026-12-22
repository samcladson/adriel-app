// Photographs the page itself: the picture shown while the landscape loads, the ones used where there is no 3D, and the sharing card.
//   TOOLS=<folder holding node_modules/puppeteer-core and node_modules/sharp> node tools/build-stills.mjs http://127.0.0.1:8123/
import { createRequire } from "node:module";
import path from "node:path";
import fs from "node:fs";

const root = path.resolve(import.meta.dirname, ".."), assets = path.join(root, "web/assets");
const need = createRequire(path.join(path.resolve(process.env.TOOLS ?? root), "x.js"));
const sharp = need("sharp"), puppeteer = need("puppeteer-core");
const site = process.argv[2] ?? "http://127.0.0.1:8123/";
const browser = await puppeteer.launch({
  executablePath: process.env.CHROME ?? "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true,
  args: ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist", "--hide-scrollbars"],
});

async function open(width, height, css) {
  const page = await browser.newPage();
  await page.setViewport({ width, height, deviceScaleFactor: 1 });
  await page.goto(`${site}?look`, { waitUntil: "load" });
  await page.waitForFunction("document.documentElement.classList.contains('live')", { timeout: 20000 });
  await page.addStyleTag({ content: `*{transition:none!important;animation:none!important}${css}` });
  return page;
}
async function at(page, chapter, through) {
  await page.evaluate((id, u) => {
    const c = adriel.chapters().find((x) => x.id === id);
    scrollTo({ top: c.top + u * c.run, behavior: "instant" });
    adriel.snap();
  }, chapter, through);
  await new Promise((r) => setTimeout(r, 900));
  return Buffer.from(await page.screenshot({ type: "png" }));
}

const bare = await open(1600, 900, "main,.bar,.dial{visibility:hidden!important}");
for (const [name, chapter, through] of [["dawn", "hero", 0], ["day", "growing", 0.3], ["gold", "pray", 0.5], ["night", "letter", 0.6]]) {
  const file = path.join(assets, `${name}.webp`);
  await sharp(await at(bare, chapter, through)).webp({ quality: 68, effort: 6 }).toFile(file);
  console.log(`${name}.webp`, Math.round(fs.statSync(file).size / 1024), "KB");
}
const card = await open(1200, 630, ".bar nav,.dial,.hero-foot{display:none!important}.hero h1{font-size:112px!important}");
await sharp(await at(card, "hero", 0)).jpeg({ quality: 86 }).toFile(path.join(assets, "og.jpg"));
console.log("og.jpg", Math.round(fs.statSync(path.join(assets, "og.jpg")).size / 1024), "KB");
await browser.close();
