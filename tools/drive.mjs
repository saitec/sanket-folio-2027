// The flat pictures of the whole drive, taken from the live one: npm run build && node tools/drive.mjs && npm run build
import { writeFileSync } from "node:fs";
import { browser, serve } from "./serve.mjs";
const s = await serve(), b = await browser();
await Promise.all([["wide", { width: 1440, height: 900 }], ["tall", { width: 390, height: 844 }]].map(async ([name, viewport]) => {
  const p = await b.newPage({ viewport, deviceScaleFactor: name === "wide" ? 1.5 : 2, reducedMotion: "reduce" });
  await p.goto(s.url); await p.waitForSelector(".drive canvas[data-live]", { state: "attached", timeout: 30000 }); await p.waitForTimeout(1500);
  const u = await p.locator(".drive canvas").evaluate((c) => c.toDataURL("image/webp", 0.86));
  writeFileSync(`public/stills/drive-${name}.webp`, Buffer.from(u.split(",")[1], "base64")); console.log(name, Math.round(u.length * 0.75 / 1024), "kB");
}));
await b.close(); s.close();
