// Pictures of every part, and the page that shows them: node tools/gallery.mjs
import { mkdirSync, writeFileSync } from "node:fs";
import { browser, serve } from "./serve.mjs";
const PARTS = [["hero", ".hero", "The opening"], ["intro", ".me-row", "Who this is"], ["start", ".gap", "The slow bitcoin"], ["payment", ".payrun-view", "One payment, two ways"], ["dollars", ".dollars", "Dollars went first"], ["lessons", ".polygon", "What Polygon taught"], ["polygon", ".polygon-toy", "The Polygon track"], ["polaris", ".polaris", "What to look for"], ["missing", ".gaps", "What is still missing"], ["talks", ".asked", "In conversation"], ["contact", ".contact", "Say hello"]];
const VIEWS = [["day", 1440, 900, "light"], ["night", 1440, 900, "dark"], ["phone", 390, 844, "light"], ["phone-night", 390, 844, "dark"]];
mkdirSync("docs/screens", { recursive: true }); const s = await serve(), b = await browser();
await Promise.all(VIEWS.map(async ([v, width, height, theme]) => {
  const p = await b.newPage({ viewport: { width, height } }); await p.addInitScript((t) => localStorage.setItem("theme", t), theme); await p.goto(s.url); await p.waitForTimeout(1500);
  for (const [n, q] of PARTS) {
    await p.evaluate((q) => { const r = document.querySelector(q).getBoundingClientRect(); scrollTo({ top: q === ".hero" ? 0 : scrollY + r.top + (r.height < innerHeight ? (r.height - innerHeight) / 2 : -24), behavior: "instant" }); }, q);
    await p.waitForTimeout(n === "missing" ? 3600 : 1700); await p.screenshot({ path: `docs/screens/${n}-${v}.jpg`, type: "jpeg", quality: 84 });
  }
  await p.close();
})); await b.close(); s.close();
writeFileSync("docs/gallery.md", `# The gallery\n\nEvery part of the page, by day, by night and on a phone. Made by \`node tools/gallery.mjs\`, so it can be retaken after any change.\n\n` + PARTS.map(([n, , t]) => `## ${t}\n\n| Day | Night |\n|---|---|\n| ![${t}, by day](screens/${n}-day.jpg) | ![${t}, by night](screens/${n}-night.jpg) |\n\n<img src="screens/${n}-phone.jpg" width="32%" alt="${t}, on a phone by day"> <img src="screens/${n}-phone-night.jpg" width="32%" alt="${t}, on a phone by night">\n`).join("\n"));
