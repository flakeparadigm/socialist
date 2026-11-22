import { spawnSync } from "node:child_process";
import {
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  realpathSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";

import { afterAll, beforeAll, describe, expect, test } from "vitest";

import { SERVER_MODULES } from "./oxlint-plugin-socialist/index.ts";

const REPO = path.resolve(import.meta.dirname, "..");
const FIXTURES = path.join(REPO, "tooling", "lint-fixtures");
const BOUNDARIES = "socialist(boundaries)";
const NO_DANGER = "react(no-danger)";
const CODES = [BOUNDARIES, NO_DANGER] as const;

// A literal copy of the AD-1 server import table (ARCHITECTURE-SPINE.md › AD-1), in row order.
// `auth.api.*` is read as `auth/index.ts`, the module entry exporting the Better-Auth instance.
const AD_1 = {
  http: ["graphql", "auth", "services", "data/system"],
  graphql: ["services", "data"],
  services: [
    { module: "auth", files: ["index.ts", "verifyPassword.ts"] },
    "data",
    "data/system",
    "policy",
    "previews",
    "media",
  ],
  auth: ["data/system"],
  previews: ["fetch", "media", "data", "data/system"],
  data: ["policy"],
  "data/system": ["policy"],
  policy: [],
  fetch: [],
  media: [],
  core: [],
  cli: ["auth", "data/system"],
};
type Allowance = string | { module: string; files: string[] };
const TABLE: Record<string, Allowance[]> = AD_1;
const MODULES = Object.keys(TABLE);

function ad1Allows(from: string, to: string, file: string): boolean {
  if (from === to || to === "core") return true;
  return (TABLE[from] ?? []).some((a) =>
    typeof a === "string" ? a === to : a.module === to && a.files.includes(file),
  );
}

type Diagnostic = { code: string; severity: string; message: string; filename: string };

function norm(file: string): string {
  return realpathSync(path.resolve(REPO, file));
}

function listFiles(dir: string): string[] {
  return readdirSync(dir, { recursive: true, withFileTypes: true })
    .filter((e) => e.isFile() && /\.tsx?$/.test(e.name))
    .map((e) => path.join(e.parentPath, e.name));
}

// The full matrix: for every ordered module pair, one file in the source module importing the
// target module's index. Planned at collection time so `test.each` sees every pair. The tree sits
// under a path holding `apps/server/src` twice, so the last occurrence must win.
const tmp = realpathSync(mkdtempSync(path.join(tmpdir(), "socialist-boundaries-")));
const SRC = path.join(tmp, "apps", "server", "src", "nested", "apps", "server", "src");
const matrix = new Map<string, { from: string; to: string; spec: string; expected: number }>();
for (const from of MODULES) {
  const dir = path.join(SRC, from);
  for (const to of MODULES) {
    const rel = path.relative(dir, path.join(SRC, to)).replaceAll("\\", "/");
    const spec = `${rel.startsWith(".") ? rel : `./${rel}`}/index.ts`;
    const file = path.join(dir, `to-${to.replace("/", "-")}.ts`);
    matrix.set(file, { from, to, spec, expected: ad1Allows(from, to, "index.ts") ? 0 : 1 });
  }
}

// Absolute and `file:` specifiers need this checkout's real path, so they live in the temp tree.
const absolute = path.join(SRC, "data", "x.ts").replaceAll("\\", "/");
const generated = new Map<string, { name: string; spec: string; expected: number }>([
  [path.join(SRC, "policy", "absolute.ts"), { name: "absolute path", spec: absolute, expected: 1 }],
  [
    path.join(SRC, "policy", "fileUrl.ts"),
    { name: "file: URL", spec: pathToFileURL(absolute).href, expected: 1 },
  ],
  [
    path.join(SRC, "data", "absoluteInModule.ts"),
    { name: "absolute path in-module", spec: absolute, expected: 0 },
  ],
]);

const byFile = new Map<string, Diagnostic[]>();
let diagnostics: Diagnostic[] = [];

function runOxlint(config: string, targets: string[]): Diagnostic[] {
  const run = spawnSync(
    path.join(REPO, "node_modules", ".bin", "oxlint"),
    ["-c", config, "--format", "json", ...targets],
    { cwd: REPO, encoding: "utf8", maxBuffer: 64 * 1024 * 1024, timeout: 45_000 },
  );
  if (run.error) throw new Error(`oxlint failed to run: ${run.error.message}`);
  if (run.signal) throw new Error(`oxlint was killed by ${run.signal}:\n${run.stderr}`);
  if (run.status !== 0 && run.status !== 1) {
    throw new Error(`oxlint exited ${run.status}:\n${run.stderr}`);
  }
  try {
    return (JSON.parse(run.stdout) as { diagnostics: Diagnostic[] }).diagnostics;
  } catch {
    throw new Error(`oxlint printed unparseable JSON:\n${run.stdout}\n${run.stderr}`);
  }
}

beforeAll(() => {
  for (const [file, { spec }] of [...matrix, ...generated]) {
    mkdirSync(path.dirname(file), { recursive: true });
    writeFileSync(file, `import "${spec}";\n`);
  }
  const all = runOxlint(path.join(REPO, ".oxlintrc.json"), [tmp, FIXTURES, "apps/server"]);
  diagnostics = all.filter((d) => (CODES as readonly string[]).includes(d.code));
  for (const d of diagnostics) {
    const key = norm(d.filename);
    byFile.set(key, [...(byFile.get(key) ?? []), d]);
  }
}, 60_000);

afterAll(() => {
  rmSync(tmp, { recursive: true, force: true });
});

function count(file: string, code: string): number {
  return (byFile.get(file) ?? []).filter((d) => d.code === code && d.severity === "error").length;
}

test(".oxlintrc.json carries the AD-1 table verbatim, at error severity, in AD-1 row order", () => {
  const config = JSON.parse(readFileSync(path.join(REPO, ".oxlintrc.json"), "utf8")) as {
    jsPlugins?: string[];
    rules: Record<string, unknown>;
  };
  expect(config.jsPlugins).toContain("./tooling/oxlint-plugin-socialist/index.ts");
  expect(config.rules["react/no-danger"]).toBe("error");
  const rule = config.rules["socialist/boundaries"] as [string, { server: object }];
  expect(rule).toEqual(["error", { server: AD_1 }]);
  expect(Object.keys(rule[1].server)).toEqual(MODULES);
});

test("every diagnostic of these codes is an error on a known file", () => {
  const known = new Set([...matrix.keys(), ...generated.keys(), ...listFiles(FIXTURES).map(norm)]);
  for (const d of diagnostics) {
    expect(d.severity, d.message).toBe("error");
    expect(known.has(norm(d.filename)), `${d.filename}: ${d.message}`).toBe(true);
    if (d.code === BOUNDARIES) expect(d.message).toMatch(/^AD-1: /);
  }
});

test("the real apps/server tree has no boundary diagnostics", () => {
  const real = path.join(realpathSync(REPO), "apps") + path.sep;
  expect(diagnostics.filter((d) => norm(d.filename).startsWith(real))).toEqual([]);
});

describe("full module matrix", () => {
  test("covers every ordered pair of the 12 AD-1 modules", () => {
    expect(matrix.size).toBe(MODULES.length ** 2);
    expect(MODULES).toHaveLength(12);
    expect([...SERVER_MODULES]).toEqual(MODULES);
  });
  test.each([...matrix.entries()].map(([file, m]) => ({ file, ...m })))(
    "$from -> $to: $expected error(s)",
    ({ file, expected }) => {
      expect(count(file, BOUNDARIES)).toBe(expected);
      expect(count(file, NO_DANGER)).toBe(0);
    },
  );
});

describe("hand-written fixtures", () => {
  const fixtures = listFiles(FIXTURES).map((file) => {
    const header = readFileSync(file, "utf8").split(/\r?\n/, 1)[0] ?? "";
    const m = /^\/\/ expect: (?:clean|(\S+) x(\d+))$/.exec(header);
    if (!m)
      throw new Error(`${file} must start with "// expect: clean" or "// expect: <code> x<n>"`);
    return {
      name: path.relative(FIXTURES, file),
      file,
      code: m[1],
      expected: m[2] === undefined ? 0 : Number(m[2]),
    };
  });

  test("include the raw-HTML case", () => {
    expect(fixtures.map((f) => f.name)).toContain(
      path.join("apps", "web", "src", "ui", "Danger.tsx"),
    );
  });

  test.each(fixtures)("$name", ({ file, code, expected }) => {
    if (code !== undefined) expect(CODES).toContain(code);
    for (const c of CODES) expect(count(norm(file), c), c).toBe(c === code ? expected : 0);
  });

  test.each([
    ["apps/server/src/jobs/unmapped.ts", "module jobs"],
    ["apps/server/src/rootFile.ts", "rootFile.ts sits directly in apps/server/src"],
    ["apps/server/src/services/unmappedTarget.ts", "module jobs is not in the AD-1 table"],
  ])("%s names the module", (rel, text) => {
    const [d] = byFile.get(norm(path.join(FIXTURES, rel))) ?? [];
    expect(d?.message).toContain(text);
  });
});

test.each([...generated.entries()].map(([file, g]) => ({ file, ...g })))(
  "$name specifier: $expected error(s)",
  ({ file, expected }) => {
    expect(count(file, BOUNDARIES)).toBe(expected);
  },
);

describe("messages name the source, the target and the rule", () => {
  const fixture = (rel: string) => norm(path.join(FIXTURES, "apps/server/src", rel));
  test.each([
    [
      () => path.join(SRC, "policy", "to-data.ts"),
      'AD-1: policy/to-data.ts (module policy) imports data/index.ts ("../data/index.ts"); policy imports no other module except core.',
    ],
    [
      () => path.join(SRC, "graphql", "to-http.ts"),
      'AD-1: graphql/to-http.ts (module graphql) imports http/index.ts ("../http/index.ts"); graphql may import only services, data, core.',
    ],
    [
      () => fixture("services/authConfig.ts"),
      'AD-1: services/authConfig.ts (module services) imports auth/config.ts ("../auth/config.ts"); services may import only auth/index.ts, auth/verifyPassword.ts, data, data/system, policy, previews, media, core.',
    ],
    [
      () => fixture("policy/formNonLiteralImport.ts"),
      "AD-1: policy/formNonLiteralImport.ts (module policy) calls import() with a non-literal argument, which cannot be checked; use a string literal.",
    ],
  ])("%#", (file, message) => {
    expect((byFile.get(file()) ?? []).map((d) => d.message)).toEqual([message]);
  });
});

test("the rule enabled without options reports a config error once per governed file", () => {
  const config = path.join(tmp, "no-options.oxlintrc.json");
  writeFileSync(
    config,
    JSON.stringify({
      jsPlugins: [path.join(REPO, "tooling", "oxlint-plugin-socialist", "index.ts")],
      rules: { "socialist/boundaries": "error" },
    }),
  );
  const file = path.join(FIXTURES, "apps/server/src/services/authDir.ts");
  const found = runOxlint(config, [file]).filter((d) => d.code === BOUNDARIES);
  expect(found).toHaveLength(1);
  expect(found[0]?.severity).toBe("error");
  expect(found[0]?.message).toMatch(/^AD-1: socialist\/boundaries is enabled without options/);
}, 60_000);
