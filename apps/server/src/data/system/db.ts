// The database seam: the Prisma MariaDB pool (AD-16, about 5 connections) behind `Db`.
// Constructing it opens no connection, so the server boots and answers `/healthz` 503 while the
// DB is down.
import { PrismaMariaDb } from "@prisma/adapter-mariadb";

import type { Config } from "../../core/config.ts";
import { PrismaClient } from "../generated/client.ts";

export type Db = {
  /** Resolves true when the DB answers, false on any error. Never rejects. */
  ping(): Promise<boolean>;
  /** Releases the pool. Called once, after the server drains; repeat calls resolve too. */
  close(): Promise<void>;
};

/** The pool settings (AD-16). A down DB fails a query after about 2 × `acquireTimeout`. */
export const POOL_OPTIONS = Object.freeze({
  connectionLimit: 5,
  connectTimeout: 2000,
  acquireTimeout: 2000,
});

/** A ping that has not settled by then counts as down, and the next ping issues a fresh query. */
export const PING_TIMEOUT_MS = 5000;

/** The part of the Prisma client the seam uses. */
export type DbClient = {
  $queryRaw(query: TemplateStringsArray): PromiseLike<unknown>;
  $disconnect(): Promise<void>;
};

/** Builds the pool config from a validated `mysql:` or `mariadb:` `DATABASE_URL`. */
export function poolConfig(databaseUrl: string) {
  const url = new URL(databaseUrl);
  return {
    // An IPv6 host keeps its URL brackets in `hostname`; the driver wants the bare address.
    host: url.hostname.replace(/^\[(.*)\]$/, "$1"),
    port: url.port === "" ? 3306 : Number(url.port),
    user: decodeURIComponent(url.username),
    password: decodeURIComponent(url.password),
    database: decodeURIComponent(url.pathname.slice(1)),
    ...POOL_OPTIONS,
  };
}

/**
 * Wraps a client as a `Db`. `ping` is single-flight: concurrent calls share one in-flight
 * `SELECT 1`, so pings that `/healthz` stopped waiting for cannot pile up on the pool. A query
 * that stalls is abandoned after `PING_TIMEOUT_MS`, so it cannot pin the health check at false.
 */
export function dbFromClient(client: DbClient): Db {
  let inFlight: Promise<boolean> | null = null;
  let closing: Promise<void> | null = null;
  return {
    ping() {
      if (inFlight) return inFlight;
      let timer: NodeJS.Timeout | undefined;
      const timedOut = new Promise<boolean>((resolve) => {
        timer = setTimeout(() => resolve(false), PING_TIMEOUT_MS);
        timer.unref();
      });
      const query = Promise.resolve()
        .then(() => client.$queryRaw`SELECT 1`)
        .then(
          () => true,
          () => false,
        );
      inFlight = Promise.race([query, timedOut]).finally(() => {
        clearTimeout(timer);
        inFlight = null;
      });
      return inFlight;
    },
    close() {
      closing ??= client.$disconnect();
      return closing;
    },
  };
}

export function createDb(config: Config): Db {
  const adapter = new PrismaMariaDb(poolConfig(config.databaseUrl));
  return dbFromClient(new PrismaClient({ adapter }));
}
