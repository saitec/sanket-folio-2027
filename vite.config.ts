import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { tonette } from "tonette/vite";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";

export default defineConfig({
  base: "./", // works from any folder
  plugins: [react(), tailwindcss(), tonette()],
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
  build: { assetsInlineLimit: 0, chunkSizeWarningLimit: 900 },
});
