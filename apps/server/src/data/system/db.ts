// The database seam. Story 1.2b fills `createDb` with the Prisma MariaDB pool; until then the
// placeholder reports the DB as unreachable so `/healthz` answers 503 rather than a false 200.
import type { Config } from "../../core/config.ts";

export type Db = {
  /** Resolves true when the DB answers. */
  ping(): Promise<boolean>;
  /** Releases the pool. Called once, after the server drains. */
  close(): Promise<void>;
};

export function createDb(_config: Config): Db {
  return {
    ping: () => Promise.resolve(false),
    close: () => Promise.resolve(),
  };
}
