// The server entry: `node apps/server/src/http/main.ts`. Validates config, serves on
// 0.0.0.0:PORT, and drains on SIGTERM/SIGINT.
import { ConfigError, loadConfig, type Config } from "../core/config.ts";
import { createLogger } from "../core/logger.ts";
import { createDb } from "../data/system/index.ts";
import { startServer } from "./server.ts";
import { drainOnSignal } from "./shutdown.ts";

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

const stop = drainOnSignal({
  shutdown: () => server.shutdown(),
  logger,
  timeoutMs: DRAIN_TIMEOUT_MS,
  exit: process.exit,
});
// `on`, not `once`: a second signal must reach the (ignoring) handler, not Node's default exit.
process.on("SIGTERM", stop);
process.on("SIGINT", stop);
