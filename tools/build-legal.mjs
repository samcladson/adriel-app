// Turns the app's legal drafts (adriel/docs/legal) into pages for the site.
//   node tools/build-legal.mjs            writes web/*.html, only when nothing is left to fill in
//   node tools/build-legal.mjs <folder>   writes a preview there, blanks and all
// What goes in the blanks is in tools/legal.json: { "OPERATOR": "...", "EMAIL": "...", "DATE": "...", ... }
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
const here = path.dirname(fileURLToPath(import.meta.url));
const from = path.join(here, "../../adriel/docs/legal");
const preview = process.argv[2];
const PAGES = [["privacy-policy.md", "privacy", "Privacy"], ["terms.md", "terms", "Terms"], ["safety.md", "safety", "Safety"], ["health-data-notice.md", "health-data", "Health data"], ["delete-account.md", "delete-account", "Delete account"]];
const file = path.join(here, "legal.json");
const fill = {
  ...(fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, "utf8")) : {}),
  "PRIVACY ADDRESS": "privacy.html", "SAFETY ADDRESS": "safety.html", "HEALTH NOTICE ADDRESS": "health-data.html",
};
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const line = (s) => esc(s)
  .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>").replace(/(^|[^*])\*([^*]+)\*/g, "$1<em>$2</em>")
  .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2">$1</a>')
  .replace(/(^|\s)(www\.[^\s<]+[^\s<.])/g, '$1<a href="https://$2">$2</a>')
  .replace(/([\w.+-]+@[\w-]+\.[\w.]+\w)/g, '<a href="mailto:$1">$1</a>');
function html(md) {
  const out = [];
  for (const block of md.split(/\r?\n\s*\r?\n/).map((b) => b.trim()).filter(Boolean)) {
    const rows = block.split(/\r?\n/);
    if (/^## /.test(block)) out.push(`<h2>${line(block.slice(3))}</h2>`);
    else if (/^\|/.test(block)) {
      const cells = (r) => r.replace(/^\||\|$/g, "").split("|").map((c) => line(c.trim()));
      out.push(`<table><thead><tr>${cells(rows[0]).map((c) => `<th scope="col">${c}</th>`).join("")}</tr></thead><tbody>${rows.slice(2).map((r) => `<tr>${cells(r).map((c) => `<td>${c}</td>`).join("")}</tr>`).join("")}</tbody></table>`);
    } else if (/^(-|\d+\.) /.test(block)) {
      const tag = block[0] === "-" ? "ul" : "ol";
      out.push(`<${tag}>${rows.map((r) => `<li>${line(r.replace(/^(-|\d+\.) /, ""))}</li>`).join("")}</${tag}>`);
    } else out.push(`<p>${line(rows.join(" "))}</p>`);
  }
  return out.join("\n");
}
const left = new Map();
const pages = PAGES.map(([src, slug, label]) => {
  let md = fs.readFileSync(path.join(from, src), "utf8");
  for (const k in fill) md = md.split(`[${k}]`).join(fill[k]);
  // "Draft for a lawyer's review" goes once someone has said it was reviewed.
  if (fill.REVIEWED) md = md.replace(/Draft[^.*]*\. /, "");
  const blanks = [...md.matchAll(/\[([A-Z][A-Z ,;:.'’a-z-]*)\](?!\()/g)].map((m) => m[1]).filter((b) => /^[A-Z]{3}/.test(b));
  if (/Draft/.test(md.slice(0, 260))) blanks.push("REVIEWED (still marked as a draft)");
  if (blanks.length) left.set(src, [...new Set(blanks)]);
  const title = md.match(/^# (.+)/)[1];
  const nav = PAGES.map(([, s, l]) => `<a href="${s}.html"${s === slug ? ' aria-current="page"' : ""}>${l}</a>`).join("");
  return [slug, `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>${esc(title)}</title>
<link rel="canonical" href="https://samcladson.github.io/adriel-app/${slug}.html">
<meta name="theme-color" content="#5C93AA">
<link rel="icon" href="assets/favicon.png" type="image/png">
<link rel="stylesheet" href="assets/site.css">
<link rel="stylesheet" href="assets/legal.css">
</head>
<body>
<header class="legal-top"><div class="wrap nav"><a class="brand" href="./">Adriel</a><div class="links"><a href="./">Home</a></div></div><h1 class="wrap">${esc(title)}</h1></header>
<main class="wrap doc">
${html(md.replace(/^# .+/, ""))}
</main>
<footer class="wrap legal-foot"><nav aria-label="Legal">${nav}</nav></footer>
</body>
</html>
`];
});
if (left.size && !preview) {
  console.error("Not written. Still to fill in:");
  for (const [f, b] of left) console.error(`  ${f}: ${b.join("; ")}`);
  process.exit(1);
}
const out = preview ?? path.join(here, "../web");
for (const [slug, page] of pages) fs.writeFileSync(path.join(out, `${slug}.html`), page);
console.log(`Wrote ${pages.length} pages to ${out}${left.size ? " (a preview, with blanks)" : ""}`);
