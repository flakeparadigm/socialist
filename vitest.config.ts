import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    projects: [
      { test: { name: "shared", include: ["packages/shared/**/*.test.ts"] } },
      { test: { name: "tooling", include: ["tooling/**/*.test.ts"] } },
      { test: { name: "server", include: ["apps/server/**/*.test.ts"] } },
      { test: { name: "web", include: ["apps/web/**/*.test.ts"] } },
    ],
    coverage: {
      provider: "v8",
      include: ["apps/server/src/{policy,data,services}/**"],
      // The Prisma client is generated (`prisma generate`), not ours to cover.
      exclude: ["apps/server/src/data/generated/**"],
      // Show every gated file, even while the modules are still empty.
      reporter: [["text", { skipEmpty: false, skipFull: false }], "json-summary"],
      thresholds: { lines: 80 },
    },
  },
});
