// `migrate`: `node apps/server/src/cli/migrate.ts`. Applies pending migrations, forward-only,
// with `prisma migrate deploy` (AD-16). The server never runs this on start.
import { spawn } from "node:child_process";
import { createRequire } from "node:module";
import path from "node:path";

import { ConfigError, loadDatabaseUrl } from "../core/config.ts";
import { createLogger } from "../core/logger.ts";

/** `apps/server/`, where `prisma.config.ts` lives. */
const SERVER_DIR = path.resolve(import.meta.dirname, "../..");

/** `prisma migrate` rejects the `mariadb:` scheme (P1013); the same URL as `mysql:` works. */
export function toMigrateUrl(databaseUrl: string): string {
  return databaseUrl.replace(/^mariadb:/i, "mysql:");
}

/** Validates `DATABASE_URL`, runs the Prisma CLI and resolves with its exit code. */
export async function migrate(
  env: Readonly<Record<string, string | undefined>> = process.env,
): Promise<number> {
  let databaseUrl: string;
  try {
    databaseUrl = loadDatabaseUrl(env);
  } catch (err) {
    if (!(err instanceof ConfigError)) throw err;
    createLogger().fatal({ invalidKeys: err.keys }, "invalid configuration");
    return 1;
  }
  const cli = createRequire(import.meta.url).resolve("prisma/build/index.js");
  const child = spawn(process.execPath, [cli, "migrate", "deploy"], {
    cwd: SERVER_DIR,
    env: { ...env, DATABASE_URL: toMigrateUrl(databaseUrl) },
    stdio: "inherit",
  });
  return new Promise((resolve, reject) => {
    child.once("error", reject);
    child.once("exit", (code) => resolve(code ?? 1));
  });
}

if (import.meta.main) process.exit(await migrate());
