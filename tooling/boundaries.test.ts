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

import { matchesPackage, SERVER_MODULES, WEB_LAYERS } from "./oxlint-plugin-socialist/index.ts";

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

// A literal copy of the AD-1 web layer order (`routes → features → relay, ui, theme`), in order.
const AD_1_WEB = {
  routes: ["features", "relay", "ui", "theme"],
  features: ["relay", "ui", "theme"],
  relay: [],
  ui: ["theme"],
  theme: [],
};
const WEB_TABLE: Record<string, string[]> = AD_1_WEB;

// A literal copy of AD-1's Prisma rule: only `data` and `data/system` import the Prisma client.
const AD_1_PRISMA = {
  packages: ["@prisma/*", "prisma"],
  paths: ["apps/server/src/data/generated/**"],
  allowIn: ["data", "data/system"],
};

// A literal copy of the AD-14 ban: metascraper plugins and helpers only in the previews adapter.
const BANNED = [
  {
    packages: ["metascraper-*", "@metascraper/helpers"],
    allowIn: ["apps/server/src/previews/metascraper.ts"],
    ad: "AD-14",
  },
];
const LAYERS = Object.keys(WEB_TABLE);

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

// The web matrix: every ordered layer pair, the root to each layer, each layer to a root file, and
// each layer and the root to `@socialist/shared`. Nested under a second `apps/web/src` as well.
const WEB = path.join(tmp, "apps", "web", "src", "nested", "apps", "web", "src");
const webMatrix = new Map<string, { from: string; to: string; spec: string; expected: number }>();
for (const from of [...LAYERS, "(root)"]) {
  const dir = from === "(root)" ? WEB : path.join(WEB, from);
  const prefix = from === "(root)" ? "root-" : "";
  const up = from === "(root)" ? "./" : "../";
  for (const to of LAYERS) {
    const expected = from === "(root)" || from === to || WEB_TABLE[from]?.includes(to) ? 0 : 1;
    webMatrix.set(path.join(dir, `${prefix}to-${to}.ts`), {
      from,
      to,
      spec: `${up}${to}/index.ts`,
      expected,
    });
  }
  if (from !== "(root)") {
    webMatrix.set(path.join(dir, "to-root.ts"), {
      from,
      to: "(root)",
      spec: "../main.tsx",
      expected: 1,
    });
  }
  webMatrix.set(path.join(dir, `${prefix}to-shared.ts`), {
    from,
    to: "@socialist/shared",
    spec: "@socialist/shared",
    expected: 0,
  });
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

function spawnOxlint(config: string, targets: string[]) {
  const run = spawnSync(
    path.join(REPO, "node_modules", ".bin", "oxlint"),
    ["--threads=1", "-c", config, "--format", "json", ...targets],
    { cwd: REPO, encoding: "utf8", maxBuffer: 64 * 1024 * 1024, timeout: 45_000 },
  );
  if (run.error) throw new Error(`oxlint failed to run: ${run.error.message}`);
  if (run.signal) throw new Error(`oxlint was killed by ${run.signal}:\n${run.stderr}`);
  return run;
}

/** Runs oxlint and returns its raw exit status and stdout (for configs that fail to load). */
function runOxlintRaw(
  config: string,
  targets: string[],
): { status: number | null; stdout: string } {
  const { status, stdout } = spawnOxlint(config, targets);
  return { status, stdout };
}

function runOxlint(config: string, targets: string[]): Diagnostic[] {
  const run = spawnOxlint(config, targets);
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
  for (const [file, { spec }] of [...matrix, ...webMatrix, ...generated]) {
    mkdirSync(path.dirname(file), { recursive: true });
    writeFileSync(file, `import "${spec}";\n`);
  }
  const all = runOxlint(path.join(REPO, ".oxlintrc.json"), [
    tmp,
    FIXTURES,
    "apps/server",
    "apps/web",
    "packages/shared",
  ]);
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

test(".oxlintrc.json carries the AD-1 and AD-14 rules verbatim, at error severity, in order", () => {
  const config = JSON.parse(readFileSync(path.join(REPO, ".oxlintrc.json"), "utf8")) as {
    jsPlugins?: string[];
    rules: Record<string, unknown>;
  };
  expect(config.jsPlugins).toContain("./tooling/oxlint-plugin-socialist/index.ts");
  expect(config.rules["react/no-danger"]).toBe("error");
  const rule = config.rules["socialist/boundaries"] as [
    string,
    { server: object; web: object; prisma: object; banned: object[] },
  ];
  expect(rule).toEqual([
    "error",
    { server: AD_1, web: AD_1_WEB, prisma: AD_1_PRISMA, banned: BANNED },
  ]);
  expect(Object.keys(rule[1])).toEqual(["server", "web", "prisma", "banned"]);
  expect(Object.keys(rule[1].server)).toEqual(MODULES);
  expect(Object.keys(rule[1].web)).toEqual(LAYERS);
  expect(Object.keys(rule[1].prisma)).toEqual(Object.keys(AD_1_PRISMA));
  expect(rule[1].banned.map((b) => Object.keys(b))).toEqual(BANNED.map((b) => Object.keys(b)));
});

test("every diagnostic of these codes is an error on a known file", () => {
  const known = new Set([
    ...matrix.keys(),
    ...webMatrix.keys(),
    ...generated.keys(),
    ...listFiles(FIXTURES).map(norm),
  ]);
  for (const d of diagnostics) {
    expect(d.severity, d.message).toBe("error");
    expect(known.has(norm(d.filename)), `${d.filename}: ${d.message}`).toBe(true);
    if (d.code === BOUNDARIES) expect(d.message).toMatch(/^AD-(?:1|14): /);
  }
});

test("the real apps/server, apps/web and packages/shared trees have no boundary diagnostics", () => {
  const real = ["apps", "packages"].map((d) => path.join(realpathSync(REPO), d) + path.sep);
  expect(diagnostics.filter((d) => real.some((r) => norm(d.filename).startsWith(r)))).toEqual([]);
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

describe("full web layer matrix", () => {
  test("covers every ordered layer pair, the root, root files and shared", () => {
    expect([...WEB_LAYERS]).toEqual(LAYERS);
    expect(LAYERS).toHaveLength(5);
    expect(webMatrix.size).toBe(LAYERS.length ** 2 + LAYERS.length * 3 + 1);
  });
  test.each([...webMatrix.entries()].map(([file, m]) => ({ file, ...m })))(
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
    ["apps/web/src/hooks/unmapped.ts", "web layer hooks"],
    ["apps/web/src/ui/unmappedTarget.ts", "web layer hooks is not in the AD-1 table"],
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
  const anyFixture = (rel: string) => norm(path.join(FIXTURES, rel));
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
    [
      () => path.join(WEB, "ui", "to-features.ts"),
      'AD-1: ui/to-features.ts (web layer ui) imports features/index.ts ("../features/index.ts"); ui may import only theme.',
    ],
    [
      () => path.join(WEB, "theme", "to-ui.ts"),
      'AD-1: theme/to-ui.ts (web layer theme) imports ui/index.ts ("../ui/index.ts"); theme imports no other layer.',
    ],
    [
      () => path.join(WEB, "ui", "to-root.ts"),
      'AD-1: ui/to-root.ts (web layer ui) imports main.ts ("../main.tsx"); main.ts sits directly in apps/web/src, outside every web layer.',
    ],
    [
      () => anyFixture("packages/shared/src/crossServerPkg.ts"),
      'AD-1: src/crossServerPkg.ts (packages/shared) imports apps/server/index.ts ("@socialist/server"); packages/shared may not import apps/server.',
    ],
    [
      () => anyFixture("apps/web/src/features/crossServerRel.ts"),
      'AD-1: features/crossServerRel.ts (apps/web) imports apps/server/src/core/index.ts ("../../../server/src/core/index.ts"); apps/web may not import apps/server.',
    ],
    [
      () => anyFixture("apps/web/src/features/rootFileExtensionless.ts"),
      'AD-1: features/rootFileExtensionless.ts (web layer features) imports main.ts ("../main"); main.ts sits directly in apps/web/src, outside every web layer.',
    ],
    [
      () => anyFixture("apps/web/src/ui/formNonLiteralImport.ts"),
      "AD-1: ui/formNonLiteralImport.ts (web layer ui) calls import() with a non-literal argument, which cannot be checked; use a string literal.",
    ],
    [
      () => anyFixture("packages/shared/src/formNonLiteralRequire.ts"),
      "AD-1: src/formNonLiteralRequire.ts (packages/shared) calls require() with a non-literal argument, which cannot be checked; use a string literal.",
    ],
    [
      () => fixture("services/prismaClient.ts"),
      'AD-1: services/prismaClient.ts (module services) imports "@prisma/client"; only data, data/system may import the Prisma client.',
    ],
    [
      () => fixture("policy/prismaGeneratedRel.ts"),
      'AD-1: policy/prismaGeneratedRel.ts (module policy) imports "../data/generated/x"; only data, data/system may import the Prisma client.',
    ],
    [
      () => anyFixture("apps/web/src/features/prismaGeneratedPkg.ts"),
      'AD-1: features/prismaGeneratedPkg.ts (web layer features) imports "@socialist/server/src/data/generated/x"; only data, data/system may import the Prisma client.',
    ],
    [
      () => fixture("previews/other.ts"),
      'AD-14: previews/other.ts (module previews) imports "metascraper-title"; metascraper-*, @metascraper/helpers may be imported only in apps/server/src/previews/metascraper.ts.',
    ],
    [
      () => anyFixture("apps/web/src/hooks/unmapped.ts"),
      "AD-1: hooks/unmapped.ts is in web layer hooks, which is not in the AD-1 table; add it to the table or move the file.",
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
  const files = [
    "apps/server/src/services/authDir.ts",
    "apps/web/src/features/ownConfig.ts",
    "packages/shared/src/selfPkg.ts",
  ].map((rel) => path.join(FIXTURES, rel));
  const found = runOxlint(config, files).filter((d) => d.code === BOUNDARIES);
  expect(found.map((d) => norm(d.filename)).toSorted()).toEqual(files.map(norm).toSorted());
  for (const d of found) {
    expect(d.severity).toBe("error");
    expect(d.message).toMatch(/^AD-1: socialist\/boundaries is enabled without options/);
  }
}, 60_000);

test.each([
  ["@prisma/*", "@prisma/client", true],
  ["@prisma/*", "@prisma/client/runtime", true],
  ["@prisma/*", "@prismax/client", false],
  ["prisma", "prisma/config", true],
  ["prisma", "prismax", false],
  ["metascraper-*", "metascraper-title/x", true],
  ["metascraper-*", "metascraper", false],
  ["metascraper-*", "x-metascraper-title", false],
  ["@metascraper/helpers", "@metascraper/helpers", true],
  ["@socialist/*", "@socialist/server", false],
])("matchesPackage(%s, %s) is %s", (pattern, name, expected) => {
  expect(matchesPackage(pattern, name)).toBe(expected);
});

describe("the options schema rejects a bad config", () => {
  const HEADER =
    "Failed to setup JS plugin options:\nError: Options validation failed for rule 'socialist/boundaries':";
  type Options = Record<string, unknown> & {
    server: Record<string, unknown>;
    web: Record<string, unknown>;
    prisma: Record<string, unknown>;
  };
  const valid = (): Options =>
    structuredClone({ server: AD_1, web: AD_1_WEB, prisma: AD_1_PRISMA, banned: BANNED });
  const target = path.join(FIXTURES, "apps/server/src/services/authDir.ts");
  let n = 0;
  function lintWith(options: unknown) {
    const config = path.join(tmp, `bad-config-${n++}.oxlintrc.json`);
    writeFileSync(
      config,
      JSON.stringify({
        jsPlugins: [path.join(REPO, "tooling", "oxlint-plugin-socialist", "index.ts")],
        rules: { "socialist/boundaries": ["error", options] },
      }),
    );
    return runOxlintRaw(config, [target]);
  }

  test("the valid control config loads and exits 0", () => {
    const { status, stdout } = lintWith(valid());
    expect(status, stdout).toBe(0);
    expect(stdout).not.toContain("Options validation failed");
  }, 60_000);

  const without = (o: Options, key: string): Options => {
    const { [key]: _omit, ...rest } = o;
    return rest as Options;
  };
  test.each<[string, (o: Options) => unknown, string]>([
    ["unknown top-level key", (o) => ({ ...o, bogus: 1 }), 'Unexpected property "bogus".'],
    ["missing prisma", (o) => without(o, "prisma"), "should have required property 'prisma'."],
    ["missing banned", (o) => without(o, "banned"), "should have required property 'banned'."],
    [
      "unknown web layer key",
      (o) => ({ ...o, web: { ...o.web, hooks: [] } }),
      'Unexpected property "hooks".',
    ],
    [
      "unknown server module in an allowance",
      (o) => ({ ...o, server: { ...o.server, policy: ["nope"] } }),
      'Value "nope" should be equal to one of the allowed values.',
    ],
    [
      "web layer as a server allowance",
      (o) => ({ ...o, server: { ...o.server, policy: ["ui"] } }),
      'Value "ui" should be equal to one of the allowed values.',
    ],
    [
      "prisma without allowIn",
      (o) => ({ ...o, prisma: without(o.prisma as Options, "allowIn") }),
      "should have required property 'allowIn'.",
    ],
    [
      "empty prisma.packages",
      (o) => ({ ...o, prisma: { ...o.prisma, packages: [] } }),
      "Value [] should NOT have fewer than 1 items.",
    ],
    [
      "empty prisma.paths",
      (o) => ({ ...o, prisma: { ...o.prisma, paths: [] } }),
      "Value [] should NOT have fewer than 1 items.",
    ],
    [
      "unknown module in prisma.allowIn",
      (o) => ({ ...o, prisma: { ...o.prisma, allowIn: ["data", "nope"] } }),
      'Value "nope" should be equal to one of the allowed values.',
    ],
    [
      "unknown key in prisma",
      (o) => ({ ...o, prisma: { ...o.prisma, bogus: 1 } }),
      'Unexpected property "bogus".',
    ],
    [
      "banned entry without ad",
      (o) => ({ ...o, banned: [{ packages: ["x"], allowIn: ["a.ts"] }] }),
      "should have required property 'ad'.",
    ],
    [
      'banned entry with ad "XYZ"',
      (o) => ({ ...o, banned: [{ packages: ["x"], allowIn: ["a.ts"], ad: "XYZ" }] }),
      'Value "XYZ" should match pattern "^AD-[0-9]+$".',
    ],
    [
      "banned entry without packages",
      (o) => ({ ...o, banned: [{ allowIn: ["a.ts"], ad: "AD-14" }] }),
      "should have required property 'packages'.",
    ],
    [
      "banned entry with empty packages",
      (o) => ({ ...o, banned: [{ packages: [], allowIn: ["a.ts"], ad: "AD-14" }] }),
      "Value [] should NOT have fewer than 1 items.",
    ],
    [
      "prisma path without /**",
      (o) => ({ ...o, prisma: { ...o.prisma, paths: ["apps/server/src/data/generated"] } }),
      'Value "apps/server/src/data/generated" should match pattern "^[^*]+/\\*\\*$".',
    ],
    [
      "package pattern with a subpath",
      (o) => ({ ...o, prisma: { ...o.prisma, packages: ["@prisma/client/runtime"] } }),
      'Value "@prisma/client/runtime" should match pattern "^(@[^/]+/)?[^/]+$".',
    ],
    ["empty banned", (o) => ({ ...o, banned: [] }), "Value [] should NOT have fewer than 1 items."],
    [
      "empty banned allowIn",
      (o) => ({ ...o, banned: [{ packages: ["x"], allowIn: [], ad: "AD-14" }] }),
      "Value [] should NOT have fewer than 1 items.",
    ],
    [
      "empty prisma.allowIn",
      (o) => ({ ...o, prisma: { ...o.prisma, allowIn: [] } }),
      "Value [] should NOT have fewer than 1 items.",
    ],
    [
      "unknown key in a banned entry",
      (o) => ({ ...o, banned: [{ packages: ["x"], allowIn: ["a.ts"], ad: "AD-14", bogus: 1 }] }),
      'Unexpected property "bogus".',
    ],
  ])(
    "%s",
    (_name, mutate, reason) => {
      const { status, stdout } = lintWith(mutate(valid()));
      expect(status, stdout).toBe(1);
      expect(stdout).toContain(HEADER);
      const errors = stdout.slice(stdout.indexOf("\nErrors:\n"));
      expect(errors, stdout).toContain(reason);
    },
    60_000,
  );
});
