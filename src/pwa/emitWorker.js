import { build } from "esbuild";
import { join } from "node:path";
import { precacheUrls } from "./precacheList.js";

export function offlineWorker(swEntry) {
  let outDir = "";
  let root = "";

  return {
    name: "offline-worker",
    apply: "build",
    configResolved(config) {
      outDir = config.build.outDir;
      root = config.root;
    },
    async closeBundle() {
      if (this.environment && this.environment.name !== "client") return;

      const urls = precacheUrls(outDir);
      if (!urls.includes("/index.html")) {
        throw new Error("offline worker: dist is missing index.html");
      }

      await build({
        absWorkingDir: root,
        entryPoints: [swEntry],
        outfile: join(outDir, "sw.js"),
        bundle: true,
        format: "iife",
        platform: "browser",
        target: ["es2020"],
        minify: true,
        legalComments: "none",
        define: {
          __EIRE_PRECACHE__: JSON.stringify(urls),
        },
      });
    },
  };
}
