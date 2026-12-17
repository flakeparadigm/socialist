// The Hono app (AD-15, AD-16): strict secure headers on every response, one log line per
// request, and `/healthz`.
import { Hono } from "hono";
import { secureHeaders } from "hono/secure-headers";

import type { Logger } from "../core/logger.ts";
import type { Db } from "../data/system/index.ts";

export type AppEnv = { Variables: { logger: Logger } };

export type App = Hono<AppEnv>;

/** How long `/healthz` waits for `db.ping()`. */
export const HEALTH_TIMEOUT_MS = 2000;

/** Resolves true only when `db.ping()` resolves true within `HEALTH_TIMEOUT_MS`. */
async function pingWithin(db: Db, ms: number): Promise<boolean> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<false>((resolve) => {
    timer = setTimeout(() => resolve(false), ms);
  });
  try {
    return (await Promise.race([db.ping(), timeout])) === true;
  } catch {
    return false;
  } finally {
    clearTimeout(timer);
  }
}

export function createApp({ logger, db }: { logger: Logger; db: Db }): App {
  const app: App = new Hono<AppEnv>();

  // Outermost, so the line covers everything below, including 404s and `onError` 500s.
  app.use(async (c, next) => {
    const start = performance.now();
    const log = logger.child({ reqId: crypto.randomUUID() });
    c.set("logger", log);
    await next();
    log.info({
      method: c.req.method,
      path: c.req.path,
      status: c.res.status,
      ms: Math.round((performance.now() - start) * 100) / 100,
    });
  });

  app.use(
    secureHeaders({
      // AD-15, exact; Hono joins the directives in key order with "; ".
      contentSecurityPolicy: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'"],
        styleSrc: ["'self'", "'unsafe-inline'"],
        imgSrc: ["'self'", "data:"],
        fontSrc: ["'self'"],
        connectSrc: ["'self'"],
        manifestSrc: ["'self'"],
        workerSrc: ["'self'"],
        frameAncestors: ["'none'"],
        baseUri: ["'self'"],
        formAction: ["'self'"],
      },
      xFrameOptions: "DENY",
    }),
  );

  app.onError((err, c) => {
    c.var.logger.error({ err }, "unhandled error");
    return c.text("Internal Server Error", 500);
  });

  app.get("/healthz", async (c) => {
    const healthy = await pingWithin(db, HEALTH_TIMEOUT_MS);
    c.header("Cache-Control", "no-store");
    return healthy ? c.text("ok", 200) : c.text("unavailable", 503);
  });

  return app;
}
