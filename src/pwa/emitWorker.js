import { build } from "esbuild";
import { join } from "node:path";
import { precacheUrls } from "./precacheList.js";

export function offlineWorker(swEntry) {
  let outDir = "";
  let root = "";
  // rollup still calls closeBundle when the build aborts, so a failed build would
  // otherwise hit the "missing index.html" guard and hide the real error behind it
  let buildFailed = false;

  return {
    name: "offline-worker",
    apply: "build",
    configResolved(config) {
      outDir = config.build.outDir;
      root = config.root;
    },
    buildEnd(error) {
      if (error) buildFailed = true;
    },
    async closeBundle() {
      if (this.environment && this.environment.name !== "client") return;
      // the build already threw; let that error through untouched
      if (buildFailed) return;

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
