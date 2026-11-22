// Local Oxlint JS plugin: `socialist/boundaries` enforces the AD-1 server module table
// (ARCHITECTURE-SPINE.md › AD-1) on every relative import under `apps/server/src/`.
// The table itself lives in this rule's options in `.oxlintrc.json`; `tooling/boundaries.test.ts`
// checks those options against a literal copy of AD-1.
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

/** One allowance: a whole module, or only the listed files (paths inside that module). */
export type Allowance = string | { module: string; files: string[] };

export type BoundaryOptions = { server: Record<string, Allowance[]> };

/** Where a path sits relative to the `apps/server/src` root that governs it. */
export type Location = {
  /** Absolute POSIX path of the governing `apps/server/src` directory. */
  root: string;
  /** Module name, or `null` for a file directly in `src/`. */
  module: string | null;
  /** Path inside the module (or inside `src/` when `module` is `null`). */
  file: string;
};

const SRC_SEGMENTS = ["apps", "server", "src"];

function toPosix(p: string): string {
  return p.replaceAll("\\", "/");
}

/** Classifies a path given relative to an `apps/server/src` root. */
function locate(root: string, rel: string): Location {
  const segs = rel.split("/");
  if (segs.length === 1) return { root, module: null, file: rel };
  if (segs[0] === "data" && segs[1] === "system" && segs.length > 2) {
    return { root, module: "data/system", file: segs.slice(2).join("/") };
  }
  return { root, module: segs[0] ?? null, file: segs.slice(1).join("/") };
}

/**
 * The module an absolute file path belongs to, or `null` when the path is not under
 * `apps/server/src/`. The last `apps/server/src` occurrence in the path wins.
 */
export function moduleOf(file: string): Location | null {
  const segs = toPosix(file).split("/");
  for (let i = segs.length - 4; i >= 0; i--) {
    if (SRC_SEGMENTS.every((s, j) => segs[i + j] === s)) {
      const rel = segs.slice(i + 3).join("/");
      if (rel === "") return null;
      return locate(segs.slice(0, i + 3).join("/"), rel);
    }
  }
  return null;
}

// `.js`, `.ts`, `.tsx`, `.mts`, `.cjs`, `.jsx`, … (a `.d.ts` keeps its name).
const CODE_EXT = /\.(?:[cm]?[jt]sx?)$/;
const OTHER_EXT = /\.[A-Za-z0-9]+$/;

/**
 * Lexically resolves `spec` against the importing file `from` (absolute), with no filesystem
 * lookup. Absolute (`/…`) and `file:` specifiers resolve to their path. Returns the normalised
 * absolute target, or `null` for a bare (package) specifier.
 * `.js`/`.ts`/`.tsx`/`.mts` (and the other `[cm]?[jt]sx?` forms) become `.ts`, an extensionless target gets `.ts`, and a bare
 * directory (trailing `/`, `.`/`..`, or a module root) becomes `index.ts`.
 */
export function resolveTarget(from: string, spec: string): string | null {
  let raw: string;
  if (spec === "." || spec === ".." || spec.startsWith("./") || spec.startsWith("../")) {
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
  const fromLoc = moduleOf(fromPosix);
  const rel =
    fromLoc && target.startsWith(`${fromLoc.root}/`) ? target.slice(fromLoc.root.length + 1) : null;
  // A module folder named without a file (`../auth`, `./system` from `data`) is its index.
  const isModuleRoot =
    rel !== null && (rel === "data/system" || (!rel.includes("/") && !OTHER_EXT.test(rel)));
  if (last === "" || last === "." || last === ".." || isModuleRoot || target === fromLoc?.root) {
    return `${target}/index.ts`;
  }
  if (CODE_EXT.test(target)) target = target.replace(CODE_EXT, ".ts");
  else if (!OTHER_EXT.test(target)) target = `${target}.ts`;
  return target;
}

/** Whether module `from` may import `to` under the table, with the implicit AD-1 rules. */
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

function describeAllowances(opts: BoundaryOptions, from: string): string {
  const allowances = (Object.hasOwn(opts.server, from) ? opts.server[from] : undefined) ?? [];
  const parts = allowances.map((a) =>
    typeof a === "string" ? a : a.files.map((f) => `${a.module}/${f}`).join(", "),
  );
  return parts.length === 0
    ? `${from} imports no other module except core`
    : `${from} may import only ${[...parts, "core"].join(", ")}`;
}

const moduleEnum = { type: "string", enum: [...SERVER_MODULES] } as const;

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

const boundaries: Rule = {
  meta: {
    type: "problem",
    docs: { description: "Enforce the AD-1 server module import table." },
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
        },
        required: ["server"],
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
    const mapped = (m: string | null): m is string => m !== null && Object.hasOwn(opts.server, m);
    const sourceName = source.module === null ? source.file : `${source.module}/${source.file}`;

    if (!mapped(source.module)) {
      return {
        Program(node: ESTree.Program) {
          context.report({
            node,
            message:
              source.module === null
                ? `AD-1: ${sourceName} sits directly in apps/server/src, outside every module; move it into a mapped module.`
                : `AD-1: ${sourceName} is in module ${source.module}, which is not in the AD-1 table; add it to the table or move the file.`,
          });
        },
      };
    }
    const from = source.module;
    const root = source.root;
    const table = opts;

    function check(node: ESTree.Node, spec: string): void {
      const target = resolveTarget(context.filename, spec);
      if (target === null || !target.startsWith(`${root}/`)) return;
      const to = moduleOf(target);
      if (!to || to.root !== root) return;
      const targetName = to.module === null ? to.file : `${to.module}/${to.file}`;
      let rule: string | null = null;
      if (to.module === null) {
        rule = `${targetName} sits directly in apps/server/src, outside every module`;
      } else if (!mapped(to.module)) {
        rule = `module ${to.module} is not in the AD-1 table`;
      } else if (!isAllowed(table, from, { module: to.module, file: to.file })) {
        rule = describeAllowances(table, from);
      }
      if (rule !== null) {
        context.report({
          node,
          message: `AD-1: ${sourceName} (module ${from}) imports ${targetName} ("${spec}"); ${rule}.`,
        });
      }
    }

    function checkDynamic(node: ESTree.Node, arg: ESTree.Node | undefined, kind: string): void {
      if (arg === undefined) return;
      if (arg.type === "Literal" && typeof arg.value === "string") return check(node, arg.value);
      if (arg.type === "TemplateLiteral" && arg.expressions.length === 0) {
        return check(node, arg.quasis[0]?.value.cooked ?? "");
      }
      context.report({
        node,
        message: `AD-1: ${sourceName} (module ${from}) calls ${kind} with a non-literal argument, which cannot be checked; use a string literal.`,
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
