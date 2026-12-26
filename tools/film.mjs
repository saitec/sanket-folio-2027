// The moving pictures in the README: node tools/film.mjs [hero|gap|pay|polygon|missing ...]. Needs ffmpeg.
// The page's clock is stepped by hand, one frame at a time, so a slow computer still makes a smooth film.
import { execFileSync } from "node:child_process";
import { mkdirSync, rmSync } from "node:fs";
import { browser, serve } from "./serve.mjs";
const FPS = 16, WIDE = 760, press = (p, name) => p.getByRole("button", { name, exact: true }).evaluate((b) => b.click());
const FILMS = {
  hero: { on: ".hero", seconds: 6, at: { 48: (p) => p.evaluate(() => { document.documentElement.dataset.theme = "dark"; }) } },
  gap: { on: ".gap", seconds: 8, pad: 20, at: { 6: (p) => press(p, "Send it slowly"), 72: (p) => press(p, "Send it fast") } },
  pay: { on: ".payrun-view", seconds: 6, pad: 16, at: { 6: (p) => press(p, "Pay") } },
  polygon: { on: ".polygon-toy", seconds: 6, theme: "dark", pad: 10, at: Object.fromEntries([0, 1, 2].map((i) => [14 + i * 20, (p) => p.locator(".teams button").nth(i).evaluate((b) => b.click())])) },
  missing: { on: ".gaps ul", seconds: 6, pad: 10, at: Object.fromEntries([3, 4, 5].map((i) => [10 + (i - 3) * 20, (p) => p.locator(".gaps li button").nth(i).evaluate((b) => b.click())])) },
};
const s = await serve(), b = await browser(), names = process.argv.slice(2);
await Promise.all((names.length ? names : Object.keys(FILMS)).map(async (name) => {
  const f = FILMS[name], dir = `shots/film-${name}`; rmSync(dir, { recursive: true, force: true }); mkdirSync(dir, { recursive: true });
  const p = await b.newPage({ viewport: { width: 1280, height: 860 } }); await p.addInitScript((t) => localStorage.setItem("theme", t), f.theme ?? "light");
  await p.clock.install(); await p.goto(s.url); await p.clock.runFor(600);
  await p.evaluate((q) => { const r = document.querySelector(q).getBoundingClientRect(); scrollTo({ top: q === ".hero" ? 0 : scrollY + r.top - Math.max(0, (innerHeight - r.height) / 2), behavior: "instant" }); }, f.on);
  await p.waitForTimeout(2500); await p.clock.runFor(2500); await p.waitForTimeout(1500); await p.clock.runFor(300);
  const box = await p.locator(f.on).first().boundingBox(), pad = f.pad ?? 0, y = Math.max(0, box.y - pad), clip = { x: 0, y, width: 1280, height: Math.min(860 - y, box.height + pad * 2) };
  for (let i = 0; i < f.seconds * FPS; i++) { await f.at[i]?.(p); await p.clock.runFor(1000 / FPS); await p.screenshot({ path: `${dir}/${String(i).padStart(3, "0")}.png`, clip }); }
  execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-framerate", String(FPS), "-i", `${dir}/%03d.png`, "-vf", `scale=${WIDE}:-2:flags=lanczos,split[a][b];[a]palettegen=max_colors=160:stats_mode=diff[p];[b][p]paletteuse=dither=bayer:bayer_scale=4:diff_mode=rectangle`, `docs/${name}.gif`]);
  rmSync(dir, { recursive: true }); await p.close(); console.log(name);
}));
await b.close(); s.close();
