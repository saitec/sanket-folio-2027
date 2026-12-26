// Writes the words into index.html, so the page can be read before (or without) its scripts
import { readFileSync, rmSync, writeFileSync } from "node:fs";
import { build } from "vite";
await build({ logLevel: "error", build: { ssr: "src/entry-server.tsx", outDir: ".ssr", emptyOutDir: true, copyPublicDir: false } });
const { html } = await import("../.ssr/entry-server.js");
const f = "dist/index.html"; writeFileSync(f, readFileSync(f, "utf8").replace("<!--app-->", html())); rmSync(".ssr", { recursive: true });
