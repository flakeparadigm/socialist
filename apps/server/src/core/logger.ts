// The app logger (AD-16, NFR-5): Pino JSON with secrets redacted wherever they commonly appear.
import { pino, type DestinationStream, type Logger } from "pino";

export type { Logger } from "pino";

/** Keys whose values never reach a log line. */
export const REDACTED_KEYS = [
  "password",
  "newPassword",
  "currentPassword",
  "token",
  "cookie",
  "authorization",
  "set-cookie",
  "Cookie",
  "Authorization",
  "Set-Cookie",
  "secret",
  "databaseUrl",
  "betterAuthSecret",
  "DATABASE_URL",
  "BETTER_AUTH_SECRET",
] as const;

export const REDACT_CENSOR = "[Redacted]";

function access(key: string): string {
  return /^[A-Za-z_$][\w$]*$/.test(key) ? `.${key}` : `["${key}"]`;
}

/** The redact paths: each key at top level, one level down, and under `req`/`res` headers. */
export const REDACT_PATHS: readonly string[] = REDACTED_KEYS.flatMap((key) => {
  const a = access(key);
  return [a.startsWith(".") ? key : a, `*${a}`, `req.headers${a}`, `res.headers${a}`];
});

/** Creates the JSON logger; `destination` defaults to stdout (tests pass a capture stream). */
export function createLogger(destination?: DestinationStream): Logger {
  const options = { redact: { paths: [...REDACT_PATHS], censor: REDACT_CENSOR } };
  return destination ? pino(options, destination) : pino(options);
}
