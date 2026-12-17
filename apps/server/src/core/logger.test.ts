import { Writable } from "node:stream";

import { expect, test } from "vitest";

import { createLogger, REDACT_CENSOR } from "./logger.ts";

function capture() {
  const lines: string[] = [];
  const stream = new Writable({
    write(chunk: Buffer, _enc, done) {
      lines.push(...chunk.toString("utf8").split("\n").filter(Boolean));
      done();
    },
  });
  return { stream, records: () => lines.map((l) => JSON.parse(l) as Record<string, unknown>) };
}

test("writes Pino JSON", () => {
  const { stream, records } = capture();
  createLogger(stream).info({ a: 1 }, "hello");
  expect(records()).toEqual([expect.objectContaining({ level: 30, a: 1, msg: "hello" })]);
});

test("redacts secrets at top level, one level down, and in req/res headers", () => {
  const { stream, records } = capture();
  createLogger(stream).info({
    password: "pw-top",
    token: "tok-top",
    req: { headers: { cookie: "sid=abc", authorization: "Bearer xyz", accept: "text/html" } },
    res: { headers: { "set-cookie": "sid=def" } },
    body: { newPassword: "pw-new", currentPassword: "pw-cur" },
    nested: { token: "tok-nested", "set-cookie": "sid=ghi", cookie: "c" },
  });
  const [line] = records();
  expect(line).toMatchObject({
    password: REDACT_CENSOR,
    token: REDACT_CENSOR,
    req: { headers: { cookie: REDACT_CENSOR, authorization: REDACT_CENSOR, accept: "text/html" } },
    res: { headers: { "set-cookie": REDACT_CENSOR } },
    body: { newPassword: REDACT_CENSOR, currentPassword: REDACT_CENSOR },
    nested: { token: REDACT_CENSOR, "set-cookie": REDACT_CENSOR, cookie: REDACT_CENSOR },
  });
  const raw = JSON.stringify(line);
  for (const secret of ["pw-top", "tok-top", "sid=", "Bearer", "pw-new", "pw-cur", "tok-nested"]) {
    expect(raw).not.toContain(secret);
  }
});

test("redacts top-level hyphenated and header-cased keys", () => {
  const { stream, records } = capture();
  createLogger(stream).info({
    "set-cookie": "a",
    authorization: "b",
    cookie: "c",
    "Set-Cookie": "d",
    Authorization: "e",
    Cookie: "f",
    req: { headers: { Authorization: "g", Cookie: "h" } },
    res: { headers: { "Set-Cookie": "i" } },
  });
  expect(records()[0]).toMatchObject({
    "set-cookie": REDACT_CENSOR,
    authorization: REDACT_CENSOR,
    cookie: REDACT_CENSOR,
    "Set-Cookie": REDACT_CENSOR,
    Authorization: REDACT_CENSOR,
    Cookie: REDACT_CENSOR,
    req: { headers: { Authorization: REDACT_CENSOR, Cookie: REDACT_CENSOR } },
    res: { headers: { "Set-Cookie": REDACT_CENSOR } },
  });
});

test("redacts config secrets", () => {
  const { stream, records } = capture();
  createLogger(stream).info({
    secret: "s1",
    BETTER_AUTH_SECRET: "s2",
    DATABASE_URL: "mysql://u:pw@db/x",
    config: { databaseUrl: "mysql://u:pw@db/x", betterAuthSecret: "s3" },
  });
  expect(records()[0]).toMatchObject({
    secret: REDACT_CENSOR,
    BETTER_AUTH_SECRET: REDACT_CENSOR,
    DATABASE_URL: REDACT_CENSOR,
    config: { databaseUrl: REDACT_CENSOR, betterAuthSecret: REDACT_CENSOR },
  });
});

test("child loggers keep redaction", () => {
  const { stream, records } = capture();
  createLogger(stream).child({ reqId: "r" }).info({ password: "p" });
  expect(records()[0]).toMatchObject({ reqId: "r", password: REDACT_CENSOR });
});

test("defaults to stdout without throwing", () => {
  expect(createLogger().level).toBe("info");
});
