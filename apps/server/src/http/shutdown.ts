// The SIGTERM/SIGINT handler (AD-16): drain once, then exit 0, or exit 1 if the drain fails or
// outlasts its deadline.
import type { Logger } from "../core/logger.ts";

export type DrainOnSignalOptions = {
  /** Drains the server; `RunningServer.shutdown`. */
  shutdown: () => Promise<void>;
  logger: Logger;
  /** How long the drain may take before the process gives up and exits 1. */
  timeoutMs: number;
  /** `process.exit` in production; tests pass a spy. */
  exit: (code: number) => void;
};

/** Returns the signal handler. The first call drains and exits once; later calls are ignored. */
export function drainOnSignal({
  shutdown,
  logger,
  timeoutMs,
  exit,
}: DrainOnSignalOptions): (signal: NodeJS.Signals) => void {
  let stopping = false;
  return (signal) => {
    if (stopping) return;
    stopping = true;
    logger.info({ signal }, "shutting down");

    let done = false;
    const finish = (code: number): void => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      exit(code);
    };
    const timer = setTimeout(() => {
      if (done) return;
      logger.fatal({ timeoutMs }, "drain timed out");
      finish(1);
    }, timeoutMs);

    let drained: Promise<void>;
    try {
      drained = shutdown();
    } catch (err) {
      drained = Promise.reject(err);
    }
    drained.then(
      () => finish(0),
      (err: unknown) => {
        if (done) return;
        logger.fatal({ err }, "shutdown failed");
        finish(1);
      },
    );
  };
}
