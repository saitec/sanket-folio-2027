// A tiny server for dist/, for the tools
import { createRequire } from "node:module";
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize } from "node:path";
const TYPE = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".webp": "image/webp", ".png": "image/png", ".woff2": "font/woff2", ".json": "application/json" };
export const serve = (dir = "dist") => new Promise((ok) => { const s = createServer(async (q, r) => { const p = normalize(decodeURIComponent(q.url.split("?")[0])); try { const b = await readFile(join(dir, p.endsWith("/") ? p + "index.html" : p)); r.writeHead(200, { "content-type": TYPE[extname(p) || ".html"] ?? "application/octet-stream" }); r.end(b); } catch { r.writeHead(404); r.end(); } }).listen(0, () => ok({ url: `http://localhost:${s.address().port}/`, close: () => s.close() })); });

/** Playwright, from this project or from the machine */
export const browser = () => {
  let pw; for (const at of [import.meta.url, "/opt/node22/lib/node_modules/"]) try { pw ??= createRequire(at)("playwright"); } catch {}
  if (!pw) throw Error("These tools need Playwright: npm i -D playwright && npx playwright install chromium");
  return pw.chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
};
