import { defineConfig } from "vite";
import { resolve } from "node:path";

export default defineConfig({
  plugins: [
    {
      name: "host-browser-engine-adapters",
      enforce: "pre",
      resolveId(source, importer) {
        if (!importer?.endsWith("/server/engine.js")) return;
        if (source === "node:crypto") return resolve("src/host/crypto.js");
        if (source === "node:sqlite") return resolve("src/host/storage.js");
      },
    },
  ],
});
