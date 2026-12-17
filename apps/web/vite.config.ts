import { readFileSync } from "node:fs";
import { join } from "node:path";

import browserslistToEsbuild from "browserslist-to-esbuild";
import { defineConfig } from "vite";

// The root package.json `browserslist` is the only browser definition. It is read explicitly so no
// other config file or the BROWSERSLIST env var can take its place.
const rootPackage = JSON.parse(
  readFileSync(join(import.meta.dirname, "../../package.json"), "utf8"),
) as { browserslist: string[] };

export default defineConfig({
  build: {
    target: browserslistToEsbuild(rootPackage.browserslist),
  },
});
