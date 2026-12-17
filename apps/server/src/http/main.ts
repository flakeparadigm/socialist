// The server entry: `node apps/server/src/http/main.ts`. Validates config, serves on
// 0.0.0.0:PORT, and drains on SIGTERM/SIGINT.
import { ConfigError, loadConfig, type Config } from "../core/config.ts";
import { createLogger } from "../core/logger.ts";
import { createDb } from "../data/system/index.ts";
import { startServer } from "./server.ts";

/** How long a drain may take before the process gives up and exits 1. */
const DRAIN_TIMEOUT_MS = 10_000;

const logger = createLogger();

let config: Config;
try {
  config = loadConfig(process.env);
} catch (err) {
  if (!(err instanceof ConfigError)) throw err;
  logger.fatal({ invalidKeys: err.keys }, "invalid configuration");
  process.exit(1);
}

const db = createDb(config);
let server: Awaited<ReturnType<typeof startServer>>;
try {
  server = await startServer({ config, logger, db });
} catch (err) {
  logger.fatal({ err }, "server failed to start");
  process.exit(1);
}

let stopping = false;
function stop(signal: NodeJS.Signals): void {
  if (stopping) return;
  stopping = true;
  logger.info({ signal }, "shutting down");
  setTimeout(() => {
    logger.fatal({ timeoutMs: DRAIN_TIMEOUT_MS }, "drain timed out");
    process.exit(1);
  }, DRAIN_TIMEOUT_MS);
  server.shutdown().then(
    () => process.exit(0),
    (err: unknown) => {
      logger.fatal({ err }, "shutdown failed");
      process.exit(1);
    },
  );
}

process.once("SIGTERM", stop);
process.once("SIGINT", stop);
