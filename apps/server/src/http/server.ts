// Starts the HTTP server and drains it on shutdown (AD-16): stop accepting, let in-flight
// requests finish, then release the DB.
import type { Server, ServerResponse } from "node:http";
import type { AddressInfo } from "node:net";

import { serve } from "@hono/node-server";

import type { Config } from "../core/config.ts";
import type { Logger } from "../core/logger.ts";
import type { Db } from "../data/system/index.ts";
import { createApp, type App } from "./app.ts";

/**
 * Idle keep-alive sockets stay open longer than Traefik's 90 s backend `idleConnTimeout`, so
 * the proxy always closes first and never reuses a socket Node has just closed (a 502).
 */
export const KEEP_ALIVE_TIMEOUT_MS = 95_000;
/** Must exceed `keepAliveTimeout`, or Node can drop a reused socket mid-headers. */
export const HEADERS_TIMEOUT_MS = 96_000;

export type RunningServer = {
  /** The bound port. */
  port: number;
  /** Stops accepting, waits for in-flight requests, then closes the DB. Idempotent. */
  shutdown(): Promise<void>;
};

export type StartServerOptions = {
  config: Config;
  logger: Logger;
  db: Db;
  /** Defaults to `createApp({ logger, db })`. */
  app?: App;
};

export async function startServer({
  config,
  logger,
  db,
  app = createApp({ logger, db }),
}: StartServerOptions): Promise<RunningServer> {
  const server = await new Promise<Server>((resolve, reject) => {
    // Plain HTTP options, so this is a `node:http` Server.
    const s = serve({ fetch: app.fetch, port: config.port, hostname: "0.0.0.0" }) as Server;
    s.once("error", reject);
    s.once("listening", () => {
      s.off("error", reject);
      resolve(s);
    });
  });
  server.keepAliveTimeout = KEEP_ALIVE_TIMEOUT_MS;
  server.headersTimeout = HEADERS_TIMEOUT_MS;
  server.on("error", (err) => logger.error({ err }, "server error"));

  let draining: Promise<void> | undefined;
  // With a 95 s keep-alive, a socket whose request was in flight when the drain began would sit
  // idle (and hold `close` open) long past the drain deadline. While draining, responses go out
  // with `Connection: close` so clients stop reusing the socket, and each socket is closed as it
  // goes idle (covering responses whose headers were already sent).
  const pending = new Set<ServerResponse>();
  server.on("request", (_req, res) => {
    if (draining) res.shouldKeepAlive = false;
    pending.add(res);
    res.once("close", () => pending.delete(res));
    res.once("finish", () => {
      if (draining) setImmediate(() => server.closeIdleConnections());
    });
  });
  const { port } = server.address() as AddressInfo;
  logger.info({ port }, "listening");

  function shutdown(): Promise<void> {
    draining ??= (async () => {
      logger.info("draining");
      for (const res of pending) if (!res.headersSent) res.shouldKeepAlive = false;
      await new Promise<void>((resolve, reject) => {
        server.close((err) => (err ? reject(err) : resolve()));
        // Keep-alive sockets with no request in flight would otherwise hold the drain open.
        server.closeIdleConnections();
      });
      await db.close();
      logger.info("drained");
    })();
    return draining;
  }

  return { port, shutdown };
}
