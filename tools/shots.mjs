// Pictures of every section: node tools/shots.mjs [laptop|tablet|phone] [light|dark] [selector ...]
import { mkdirSync } from "node:fs";
import { browser, serve } from "./serve.mjs";
const [size = "laptop", theme = "light", ...only] = process.argv.slice(2);
const view = { laptop: { width: 1440, height: 900 }, phone: { width: 390, height: 844 }, tablet: { width: 820, height: 1100 } }[size];
const s = await serve(), b = await browser(), p = await b.newPage({ viewport: view, hasTouch: size === "phone" });
p.on("pageerror", (e) => console.log("ERROR", e.message)); p.on("response", (r) => r.status() > 399 && console.log(r.status(), r.url())); p.on("console", (m) => m.type() === "error" && console.log("console", m.text().slice(0, 300)));
await p.addInitScript((t) => localStorage.setItem("theme", t), theme); await p.goto(s.url); mkdirSync("shots", { recursive: true });
for (const q of only.length ? only : [".hero", ".me-row", ".start", ".payment", ".dollars", ".polygon", ".polaris", ".gaps", ".asked", ".contact"]) {
  const box = await p.locator(q).first().evaluate((e) => ({ y: e.getBoundingClientRect().top + scrollY, h: e.offsetHeight })), n = Math.max(1, Math.ceil((box.h - view.height * 0.2) / view.height));
  for (let i = 0; i < n; i++) { await p.evaluate((y) => scrollTo({ top: y, behavior: "instant" }), q === ".hero" ? 0 : n === 1 ? box.y + (box.h - view.height) / 2 : box.y + (i * (box.h - view.height)) / (n - 1)); await p.waitForTimeout(q === ".payment" || q === ".gaps" ? 4000 : 1300); await p.screenshot({ path: `shots/${size}-${theme}-${q.slice(1)}${n > 1 ? i : ""}.jpg`, quality: 80, type: "jpeg" }); }
}
console.log("wide?", await p.evaluate(() => document.documentElement.scrollWidth - innerWidth)); await b.close(); s.close();
