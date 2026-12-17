// Local Oxlint JS plugin: `socialist/boundaries` enforces AD-1 (ARCHITECTURE-SPINE.md › AD-1) on
// every import in the governed trees `apps/server/src`, `apps/web/src` and `packages/shared`:
// the server module table, the web layer order, the cross-package rules, the Prisma rule (AD-1)
// and the banned-package rules (AD-14).
// The tables live in this rule's options in `.oxlintrc.json`; `tooling/boundaries.test.ts`
// checks those options against literal copies of AD-1 and of the AD-14 `banned` rule.
import path from "node:path";
import { fileURLToPath } from "node:url";

import type { Context, ESTree, Plugin, Rule } from "@oxlint/plugins";

/** Every AD-1 server module, in AD-1 row order. */
export const SERVER_MODULES = [
  "http",
  "graphql",
  "services",
  "auth",
  "previews",
  "data",
  "data/system",
  "policy",
  "fetch",
  "media",
  "core",
  "cli",
] as const;

export type ServerModule = (typeof SERVER_MODULES)[number];

/** Every AD-1 web layer, in AD-1 order (`routes → features → relay, ui, theme`). */
export const WEB_LAYERS = ["routes", "features", "relay", "ui", "theme"] as const;

export type WebLayer = (typeof WEB_LAYERS)[number];

/** One allowance: a whole module, or only the listed files (paths inside that module). */
export type Allowance = string | { module: string; files: string[] };

/** Who may import the Prisma client: by package name, or by a path into the generated client. */
export type PrismaOptions = {
  /** Package patterns (`*` matches any run of characters other than `/`). */
  packages: string[];
  /** Checkout-root-relative path prefixes, each ending `/**`. */
  paths: string[];
  /** The server modules that may import the Prisma client. */
  allowIn: string[];
};

/** A package ban: the packages may be imported only by the listed checkout-root-relative files. */
export type BannedOptions = { packages: string[]; allowIn: string[]; ad: string };

export type BoundaryOptions = {
  server: Record<string, Allowance[]>;
  web: Record<string, string[]>;
  prisma: PrismaOptions;
  banned: BannedOptions[];
};

/** A governed tree. */
export type Tree = "server" | "web" | "shared";

/** The package directory of each tree, relative to a checkout root. */
const PACKAGE_DIRS: Record<Tree, string> = {
  server: "apps/server",
  web: "apps/web",
  shared: "packages/shared",
};

/** The governed tree inside each package directory ("" for the whole package). */
const TREE_SUBDIRS: Record<Tree, string> = { server: "src", web: "src", shared: "" };

const TREE_SEGMENTS: [Tree, string[]][] = (["server", "web", "shared"] as const).map((t) => [
  t,
  [PACKAGE_DIRS[t], TREE_SUBDIRS[t]].filter(Boolean).join("/").split("/"),
]);

const PACKAGE_NAMES: Record<string, Tree> = {
  "@socialist/server": "server",
  "@socialist/web": "web",
  "@socialist/shared": "shared",
};

/** Where a path sits inside the governed tree that owns it. */
export type Location = {
  tree: Tree;
  /** Absolute POSIX path of everything before the governing tree's segments. */
  checkoutRoot: string;
  /**
   * Server module or web layer, or `null` for a file directly in the tree root (`src/`).
   * Always `null` for `shared`, which is one unit.
   */
  module: string | null;
  /** Path inside the module (or inside the tree root when `module` is `null`). */
  file: string;
};

function toPosix(p: string): string {
  return p.replaceAll("\\", "/");
}

/** Classifies a path given relative to the root of `tree` (non-empty `rel`). */
function locate(tree: Tree, checkoutRoot: string, rel: string): Location {
  const segs = rel.split("/");
  if (tree === "shared" || segs.length === 1) {
    return { tree, checkoutRoot, module: null, file: rel };
  }
  if (tree === "server" && segs[0] === "data" && segs[1] === "system" && segs.length > 2) {
    return { tree, checkoutRoot, module: "data/system", file: segs.slice(2).join("/") };
  }
  return { tree, checkoutRoot, module: segs[0] ?? null, file: segs.slice(1).join("/") };
}

/**
 * The governed location of an absolute file path, or `null` when the path is in no governed tree.
 * The last occurrence of any tree's segments in the path wins; everything before it is the
 * checkout root.
 */
export function moduleOf(file: string): Location | null {
  const segs = toPosix(file).split("/");
  for (let i = segs.length - 1; i >= 0; i--) {
    for (const [tree, treeSegs] of TREE_SEGMENTS) {
      if (treeSegs.every((s, j) => segs[i + j] === s)) {
        const rel = segs.slice(i + treeSegs.length).join("/");
        if (rel === "") return null;
        return locate(tree, segs.slice(0, i).join("/"), rel);
      }
    }
  }
  return null;
}

/** Where an absolute path sits relative to a checkout root's packages. */
export type Place = {
  /** The package the path is in. */
  pkg: Tree;
  /** Path relative to the checkout root. */
  rel: string;
  /** The governed location, or `null` when the path is in the package but outside its tree. */
  loc: Location | null;
  /** Whether the path names a directory lexically: the package, its tree root or a module root. */
  isDir: boolean;
};

/**
 * Places an absolute POSIX path among the packages of `checkoutRoot`, or returns `null` when it is
 * outside the checkout root or outside every package.
 */
export function placeOf(checkoutRoot: string, abs: string): Place | null {
  if (!abs.startsWith(`${checkoutRoot}/`)) return null;
  const rel = abs.slice(checkoutRoot.length + 1);
  for (const [tree, treeSegs] of TREE_SEGMENTS) {
    const pkgDir = PACKAGE_DIRS[tree];
    if (rel !== pkgDir && !rel.startsWith(`${pkgDir}/`)) continue;
    const treeDir = treeSegs.join("/");
    if (rel === pkgDir || rel === treeDir) return { pkg: tree, rel, loc: null, isDir: true };
    if (!rel.startsWith(`${treeDir}/`)) return { pkg: tree, rel, loc: null, isDir: false };
    const inTree = rel.slice(treeDir.length + 1);
    // An extensionless single segment names a server module, or a web layer when it is one;
    // any other single segment under web `src/` is a root file.
    const single = !inTree.includes("/") && !OTHER_EXT.test(inTree);
    const moduleRoot =
      tree === "server"
        ? inTree === "data/system" || single
        : tree === "web" && single && (WEB_LAYERS as readonly string[]).includes(inTree);
    return { pkg: tree, rel, loc: locate(tree, checkoutRoot, inTree), isDir: moduleRoot };
  }
  return null;
}

/**
 * Package-name pre-resolution: maps `@socialist/server`, `@socialist/web` and `@socialist/shared`
 * (plus any subpath) to that package's directory under the importing file's checkout root.
 * A bare package name gets a trailing `/`, so it resolves to the directory's `index.ts`.
 * Returns `null` for every other specifier, or when `from` is in no governed tree.
 */
export function resolvePackage(from: string, spec: string): string | null {
  const m = /^(@socialist\/[a-z]+)(\/.*)?$/.exec(spec);
  const tree =
    m?.[1] !== undefined && Object.hasOwn(PACKAGE_NAMES, m[1]) ? PACKAGE_NAMES[m[1]] : undefined;
  if (!m || tree === undefined) return null;
  const loc = moduleOf(from);
  if (!loc) return null;
  return `${loc.checkoutRoot}/${PACKAGE_DIRS[tree]}${m[2] ?? "/"}`;
}

/**
 * The package name of a bare specifier (`@scope/name` or `name`, any subpath stripped), or `null`
 * for a relative, absolute or `file:` specifier.
 */
export function packageName(spec: string): string | null {
  if (spec === "" || spec.startsWith(".") || spec.startsWith("/") || spec.startsWith("file:")) {
    return null;
  }
  const segs = spec.split("/");
  return spec.startsWith("@") ? segs.slice(0, 2).join("/") : (segs[0] ?? null);
}

/**
 * Whether package `name` matches `pattern` as a whole, where `*` matches any run of characters
 * other than `/`. A subpath on `name` is stripped first, so subpaths of a matched name match too.
 * `@socialist/*` names are never matched.
 */
export function matchesPackage(pattern: string, name: string): boolean {
  const pkg = packageName(name);
  if (pkg === null || pkg.startsWith("@socialist/")) return false;
  const re = new RegExp(
    `^${pattern
      .split("*")
      .map((part) => part.replaceAll(/[.*+?^${}()|[\]\\]/g, "\\$&"))
      .join("[^/]*")}$`,
  );
  return re.test(pkg);
}

/**
 * Whether a checkout-root-relative path is under a `prefix/**` path pattern, or names the prefix
 * directory itself (`prefix`, `prefix.ts` or `prefix/index.ts`, as a bare-directory import resolves).
 */
function matchesPath(pattern: string, rel: string): boolean {
  const prefix = pattern.slice(0, -3);
  return rel === prefix || rel === `${prefix}.ts` || rel.startsWith(`${prefix}/`);
}

// `.js`, `.ts`, `.tsx`, `.mts`, `.cjs`, `.jsx`, … (a `.d.ts` keeps its name).
const CODE_EXT = /\.(?:[cm]?[jt]sx?)$/;
const OTHER_EXT = /\.[A-Za-z0-9]+$/;

/**
 * Lexically resolves `spec` against the importing file `from` (absolute), with no filesystem
 * lookup. Relative, absolute (`/…`) and `file:` specifiers resolve to their path, and the
 * `@socialist/*` package names resolve through `resolvePackage`. Returns the normalised absolute
 * target, or `null` for any other bare (package) specifier.
 * `.js`/`.ts`/`.tsx`/`.mts` (and the other `[cm]?[jt]sx?` forms) become `.ts`, an extensionless
 * target gets `.ts`, and a directory (trailing `/`, `.`/`..`, or a package, tree or module root
 * of the target's tree) becomes `index.ts`.
 */
export function resolveTarget(from: string, spec: string): string | null {
  let raw = resolvePackage(from, spec);
  if (raw !== null) {
    // Resolved above.
  } else if (spec === "." || spec === ".." || spec.startsWith("./") || spec.startsWith("../")) {
    raw = spec;
  } else if (spec.startsWith("/")) {
    raw = spec;
  } else if (spec.startsWith("file:")) {
    try {
      raw = toPosix(fileURLToPath(spec));
    } catch {
      return null;
    }
  } else {
    return null;
  }
  const fromPosix = toPosix(from);
  let target = path.posix.resolve(path.posix.dirname(fromPosix), raw);
  const last = raw.split("/").at(-1);
  const checkoutRoot = moduleOf(fromPosix)?.checkoutRoot ?? moduleOf(target)?.checkoutRoot;
  const place = checkoutRoot === undefined ? null : placeOf(checkoutRoot, target);
  if (last === "" || last === "." || last === ".." || place?.isDir) {
    return `${target}/index.ts`;
  }
  if (CODE_EXT.test(target)) target = target.replace(CODE_EXT, ".ts");
  else if (!OTHER_EXT.test(target)) target = `${target}.ts`;
  return target;
}

/** Whether server module `from` may import `to` under the table, with the implicit AD-1 rules. */
export function isAllowed(
  opts: BoundaryOptions,
  from: string,
  to: { module: string; file: string },
): boolean {
  if (from === to.module || to.module === "core") return true;
  const allowances = Object.hasOwn(opts.server, from) ? opts.server[from] : undefined;
  if (!allowances) return false;
  return allowances.some((a) =>
    typeof a === "string" ? a === to.module : a.module === to.module && a.files.includes(to.file),
  );
}

/** Whether web layer `from` may import layer `to`. Imports within a layer are free. */
export function isLayerAllowed(opts: BoundaryOptions, from: string, to: string): boolean {
  if (from === to) return true;
  const allowances = Object.hasOwn(opts.web, from) ? opts.web[from] : undefined;
  return allowances?.includes(to) ?? false;
}

function describeAllowances(opts: BoundaryOptions, from: string): string {
  const allowances = (Object.hasOwn(opts.server, from) ? opts.server[from] : undefined) ?? [];
  const parts = allowances.map((a) =>
    typeof a === "string" ? a : a.files.map((f) => `${a.module}/${f}`).join(", "),
  );
  return parts.length === 0
    ? `${from} imports no other module except core`
    : `${from} may import only ${[...parts, "core"].join(", ")}`;
}

function describeLayerAllowances(opts: BoundaryOptions, from: string): string {
  const allowances = (Object.hasOwn(opts.web, from) ? opts.web[from] : undefined) ?? [];
  return allowances.length === 0
    ? `${from} imports no other layer`
    : `${from} may import only ${allowances.join(", ")}`;
}

const moduleEnum = { type: "string", enum: [...SERVER_MODULES] } as const;
const layerEnum = { type: "string", enum: [...WEB_LAYERS] } as const;

const allowanceSchema = {
  anyOf: [
    moduleEnum,
    {
      type: "object",
      properties: {
        module: moduleEnum,
        files: { type: "array", items: { type: "string" }, minItems: 1, uniqueItems: true },
      },
      required: ["module", "files"],
      additionalProperties: false,
    },
  ],
};

const packagePatterns = {
  type: "array",
  items: { type: "string", pattern: "^(@[^/]+/)?[^/]+$" },
  minItems: 1,
} as const;
const pathPatterns = {
  type: "array",
  items: { type: "string", pattern: "^[^*]+/\\*\\*$" },
  minItems: 1,
} as const;

const UNIT_NAMES: Record<Tree, string> = { server: "module", web: "web layer", shared: "" };

const boundaries: Rule = {
  meta: {
    type: "problem",
    docs: { description: "Enforce the AD-1 module, web layer and cross-package import rules." },
    schema: [
      {
        type: "object",
        properties: {
          server: {
            type: "object",
            properties: Object.fromEntries(
              SERVER_MODULES.map((m) => [m, { type: "array", items: allowanceSchema }]),
            ),
            required: [...SERVER_MODULES],
            additionalProperties: false,
          },
          web: {
            type: "object",
            properties: Object.fromEntries(
              WEB_LAYERS.map((l) => [l, { type: "array", items: layerEnum }]),
            ),
            required: [...WEB_LAYERS],
            additionalProperties: false,
          },
          prisma: {
            type: "object",
            properties: {
              packages: packagePatterns,
              paths: pathPatterns,
              allowIn: { type: "array", items: moduleEnum, minItems: 1 },
            },
            required: ["packages", "paths", "allowIn"],
            additionalProperties: false,
          },
          banned: {
            type: "array",
            minItems: 1,
            items: {
              type: "object",
              properties: {
                packages: packagePatterns,
                allowIn: { type: "array", items: { type: "string" }, minItems: 1 },
                ad: { type: "string", pattern: "^AD-[0-9]+$" },
              },
              required: ["packages", "allowIn", "ad"],
              additionalProperties: false,
            },
          },
        },
        required: ["server", "web", "prisma", "banned"],
        additionalProperties: false,
      },
    ],
  },
  create(context: Context) {
    const opts = context.options[0] as BoundaryOptions | undefined;
    const source = moduleOf(context.filename);
    if (!source) return {};
    if (!opts) {
      return {
        Program(node: ESTree.Program) {
          context.report({
            node,
            message:
              "AD-1: socialist/boundaries is enabled without options; configure the AD-1 table in .oxlintrc.json.",
          });
        },
      };
    }
    const table = opts;
    const tree = source.tree;
    const unit = UNIT_NAMES[tree];
    const treeDir = TREE_SEGMENTS.find(([t]) => t === tree)?.[1].join("/") ?? "";
    const units: Record<string, unknown> =
      tree === "server" ? table.server : tree === "web" ? table.web : {};
    const mapped = (m: string | null): m is string => m !== null && Object.hasOwn(units, m);
    const sourceName = source.module === null ? source.file : `${source.module}/${source.file}`;

    // A server file must sit in a mapped module; a web file directly in `src/` is the web root.
    if (
      tree !== "shared" &&
      !(tree === "web" && source.module === null) &&
      !mapped(source.module)
    ) {
      return {
        Program(node: ESTree.Program) {
          context.report({
            node,
            message:
              source.module === null
                ? `AD-1: ${sourceName} sits directly in ${treeDir}, outside every ${unit}; move it into a mapped ${unit}.`
                : `AD-1: ${sourceName} is in ${unit} ${source.module}, which is not in the AD-1 table; add it to the table or move the file.`,
          });
        },
      };
    }
    const from = source.module;
    const checkoutRoot = source.checkoutRoot;
    const sourceLabel = from === null ? PACKAGE_DIRS[tree] : `${unit} ${from}`;

    function report(node: ESTree.Node, target: string, spec: string, rule: string): void {
      context.report({
        node,
        message: `AD-1: ${sourceName} (${sourceLabel}) imports ${target} ("${spec}"); ${rule}.`,
      });
    }

    const sourceRel = toPosix(context.filename).slice(checkoutRoot.length + 1);
    const prismaAllowed = tree === "server" && from !== null && table.prisma.allowIn.includes(from);

    function reportPrisma(node: ESTree.Node, spec: string): void {
      context.report({
        node,
        message: `AD-1: ${sourceName} (${sourceLabel}) imports "${spec}"; only ${table.prisma.allowIn.join(", ")} may import the Prisma client.`,
      });
    }

    // The bare-specifier checks, in order; the first one that reports ends the check.
    function checkBare(node: ESTree.Node, spec: string): boolean {
      const name = packageName(spec);
      if (name === null) return false;
      for (const ban of table.banned) {
        if (!ban.packages.some((p) => matchesPackage(p, name))) continue;
        if (ban.allowIn.includes(sourceRel)) continue;
        context.report({
          node,
          message: `${ban.ad}: ${sourceName} (${sourceLabel}) imports "${spec}"; ${ban.packages.join(", ")} may be imported only in ${ban.allowIn.join(", ")}.`,
        });
        return true;
      }
      if (!prismaAllowed && table.prisma.packages.some((p) => matchesPackage(p, name))) {
        reportPrisma(node, spec);
        return true;
      }
      return false;
    }

    function check(node: ESTree.Node, spec: string): void {
      if (checkBare(node, spec)) return;
      const target = resolveTarget(context.filename, spec);
      if (target === null) return;
      const place = placeOf(checkoutRoot, target);
      // Outside the checkout root, or in no package.
      if (!place) return;
      // A path into the generated Prisma client: allowed modules skip the module table.
      if (table.prisma.paths.some((p) => matchesPath(p, place.rel))) {
        if (!prismaAllowed) reportPrisma(node, spec);
        return;
      }
      // Every governed tree may import `packages/shared`.
      if (place.pkg === "shared") return;
      if (place.pkg !== tree) {
        context.report({
          node,
          message: `AD-1: ${sourceName} (${PACKAGE_DIRS[tree]}) imports ${place.rel} ("${spec}"); ${PACKAGE_DIRS[tree]} may not import ${PACKAGE_DIRS[place.pkg]}.`,
        });
        return;
      }
      // In the importer's own app but outside its governed tree.
      const to = place.loc;
      if (!to) return;
      const targetName = to.module === null ? to.file : `${to.module}/${to.file}`;
      let rule: string | null = null;
      if (to.module === null) {
        // The web root may import its own files; a layer may not.
        if (from !== null)
          rule = `${targetName} sits directly in ${treeDir}, outside every ${unit}`;
      } else if (!mapped(to.module)) {
        rule = `${unit} ${to.module} is not in the AD-1 table`;
      } else if (from === null) {
        // The web root may import any layer.
      } else if (tree === "server") {
        if (!isAllowed(table, from, { module: to.module, file: to.file })) {
          rule = describeAllowances(table, from);
        }
      } else if (!isLayerAllowed(table, from, to.module)) {
        rule = describeLayerAllowances(table, from);
      }
      if (rule !== null) report(node, targetName, spec, rule);
    }

    function checkDynamic(node: ESTree.Node, arg: ESTree.Node | undefined, kind: string): void {
      if (arg === undefined) return;
      if (arg.type === "Literal" && typeof arg.value === "string") return check(node, arg.value);
      if (arg.type === "TemplateLiteral" && arg.expressions.length === 0) {
        return check(node, arg.quasis[0]?.value.cooked ?? "");
      }
      context.report({
        node,
        message: `AD-1: ${sourceName} (${sourceLabel}) calls ${kind} with a non-literal argument, which cannot be checked; use a string literal.`,
      });
    }

    return {
      ImportDeclaration(node: ESTree.ImportDeclaration) {
        check(node, node.source.value);
      },
      ExportNamedDeclaration(node: ESTree.ExportNamedDeclaration) {
        if (node.source) check(node, node.source.value);
      },
      ExportAllDeclaration(node: ESTree.ExportAllDeclaration) {
        check(node, node.source.value);
      },
      ImportExpression(node: ESTree.ImportExpression) {
        checkDynamic(node, node.source, "import()");
      },
      CallExpression(node: ESTree.CallExpression) {
        if (node.callee.type === "Identifier" && node.callee.name === "require") {
          checkDynamic(node, node.arguments[0], "require()");
        }
      },
      TSImportEqualsDeclaration(node: ESTree.TSImportEqualsDeclaration) {
        if (node.moduleReference.type === "TSExternalModuleReference") {
          check(node, node.moduleReference.expression.value);
        }
      },
      TSImportType(node: ESTree.TSImportType) {
        check(node, node.source.value);
      },
    };
  },
};

const plugin: Plugin = {
  meta: { name: "socialist" },
  rules: { boundaries },
};

export default plugin;
