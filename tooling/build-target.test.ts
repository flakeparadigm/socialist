import { existsSync, globSync, readFileSync } from "node:fs";
import { join } from "node:path";

import browserslist from "browserslist";
import browserslistToEsbuild from "browserslist-to-esbuild";
import { expect, test } from "vitest";

import viteConfig from "../apps/web/vite.config.ts";

const root = join(import.meta.dirname, "..");
const readJson = (path: string): Record<string, unknown> =>
  JSON.parse(readFileSync(join(root, path), "utf8")) as Record<string, unknown>;

const rootBrowsers = readJson("package.json").browserslist as string[];

// Package dirs from the `packages:` globs in pnpm-workspace.yaml.
const workspaceDirs = (): string[] => {
  const lines = readFileSync(join(root, "pnpm-workspace.yaml"), "utf8").split("\n");
  const start = lines.indexOf("packages:");
  const globs: string[] = [];
  for (const line of lines.slice(start + 1)) {
    const match = /^\s+-\s+["']?([^"'\s]+)["']?\s*$/.exec(line);
    if (!match?.[1]) break;
    globs.push(match[1]);
  }
  return globs
    .flatMap((pattern) => globSync(pattern, { cwd: root }))
    .filter((dir) => existsSync(join(root, dir, "package.json")));
};

test("vite build.target equals the list derived from the root browserslist", () => {
  expect(Array.isArray(rootBrowsers)).toBe(true);
  const target = viteConfig.build?.target;
  expect(Array.isArray(target)).toBe(true);
  expect(target).not.toHaveLength(0);
  expect(target).toEqual(browserslistToEsbuild(rootBrowsers));
});

test("every workspace package resolves to the root browserslist and defines none of its own", () => {
  const dirs = workspaceDirs();
  expect(dirs).toEqual(expect.arrayContaining(["apps/server", "apps/web", "packages/shared"]));
  for (const dir of dirs) {
    expect(browserslist.loadConfig({ path: join(root, dir) }), dir).toEqual(rootBrowsers);
    expect(readJson(join(dir, "package.json")), dir).not.toHaveProperty("browserslist");
  }
});
