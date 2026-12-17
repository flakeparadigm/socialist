// Starts the HTTP server and drains it on shutdown (AD-16): stop accepting, let in-flight
// requests finish, then release the DB.
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";

import { serve } from "@hono/node-server";

import type { Config } from "../core/config.ts";
import type { Logger } from "../core/logger.ts";
import type { Db } from "../data/system/index.ts";
import { createApp, type App } from "./app.ts";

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
  server.on("error", (err) => logger.error({ err }, "server error"));
  const { port } = server.address() as AddressInfo;
  logger.info({ port }, "listening");

  let draining: Promise<void> | undefined;
  function shutdown(): Promise<void> {
    draining ??= (async () => {
      logger.info("draining");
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
