import { Writable } from "node:stream";

import { afterEach, describe, expect, test, vi } from "vitest";

import { createLogger } from "../core/logger.ts";
import type { Db } from "../data/system/index.ts";
import { createApp } from "./app.ts";

// AD-15, verbatim.
const CSP =
  "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; connect-src 'self'; manifest-src 'self'; worker-src 'self'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'";

function setup(ping: Db["ping"] = () => Promise.resolve(true)) {
  const lines: Record<string, unknown>[] = [];
  const stream = new Writable({
    write(chunk: Buffer, _enc, done) {
      for (const l of chunk.toString("utf8").split("\n").filter(Boolean)) lines.push(JSON.parse(l));
      done();
    },
  });
  const db: Db = { ping: vi.fn(ping), close: vi.fn(() => Promise.resolve()) };
  const app = createApp({ logger: createLogger(stream), db });
  return { app, db, lines };
}

function expectSecureHeaders(res: Response): void {
  const h = res.headers;
  expect(h.get("content-security-policy")).toBe(CSP);
  expect(h.get("strict-transport-security")).toBe("max-age=15552000; includeSubDomains");
  expect(h.get("x-content-type-options")).toBe("nosniff");
  expect(h.get("referrer-policy")).toBe("no-referrer");
  expect(h.get("x-frame-options")).toBe("DENY");
  expect(h.has("x-powered-by")).toBe(false);
}

afterEach(() => {
  vi.useRealTimers();
});

describe("/healthz", () => {
  test("200 ok when ping resolves true", async () => {
    const { app, db } = setup(() => Promise.resolve(true));
    const res = await app.request("/healthz");
    expect(res.status).toBe(200);
    expect(await res.text()).toBe("ok");
    expect(res.headers.get("cache-control")).toBe("no-store");
    expect(db.ping).toHaveBeenCalledOnce();
  });

  test("503 unavailable when ping resolves false", async () => {
    const { app } = setup(() => Promise.resolve(false));
    const res = await app.request("/healthz");
    expect(res.status).toBe(503);
    expect(await res.text()).toBe("unavailable");
    expect(res.headers.get("cache-control")).toBe("no-store");
  });

  test("503 unavailable when ping throws", async () => {
    const { app } = setup(() => Promise.reject(new Error("ECONNREFUSED")));
    const res = await app.request("/healthz");
    expect(res.status).toBe(503);
    expect(await res.text()).toBe("unavailable");
    expect(res.headers.get("cache-control")).toBe("no-store");
  });

  test("503 unavailable after 2 s when ping never resolves", async () => {
    vi.useFakeTimers();
    const { app } = setup(() => new Promise<boolean>(() => {}));
    let settled = false;
    const pending = Promise.resolve(app.request("/healthz")).then((res) => {
      settled = true;
      return res;
    });
    await vi.advanceTimersByTimeAsync(1999);
    expect(settled).toBe(false);
    await vi.advanceTimersByTimeAsync(1);
    const res = await pending;
    expect(res.status).toBe(503);
    expect(await res.text()).toBe("unavailable");
    expect(res.headers.get("cache-control")).toBe("no-store");
  });
});

describe("secure headers", () => {
  test("on a 200", async () => {
    const res = await setup(() => Promise.resolve(true)).app.request("/healthz");
    expect(res.status).toBe(200);
    expectSecureHeaders(res);
  });

  test("on a 503", async () => {
    const res = await setup(() => Promise.resolve(false)).app.request("/healthz");
    expect(res.status).toBe(503);
    expectSecureHeaders(res);
  });

  test("on a 404", async () => {
    const res = await setup().app.request("/nope");
    expect(res.status).toBe(404);
    expectSecureHeaders(res);
  });

  test("on an onError 500, without leaking the error", async () => {
    const { app, lines } = setup();
    app.get("/boom", () => {
      throw new Error("kaboom-detail");
    });
    const res = await app.request("/boom");
    expect(res.status).toBe(500);
    expect(await res.text()).not.toContain("kaboom-detail");
    expectSecureHeaders(res);
    expect(lines.at(-1)).toMatchObject({ path: "/boom", status: 500 });
  });
});

describe("request log", () => {
  test("one line per request: reqId, method, pathname, status, ms; no query", async () => {
    const { app, lines } = setup(() => Promise.resolve(false));
    await app.request("/healthz?token=abc", {
      headers: { cookie: "sid=secret-cookie", authorization: "Bearer secret-auth" },
    });
    expect(lines).toHaveLength(1);
    const [line] = lines;
    expect(line).toMatchObject({ method: "GET", path: "/healthz", status: 503 });
    expect(line?.["reqId"]).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/,
    );
    expect(typeof line?.["ms"]).toBe("number");
    const raw = JSON.stringify(line);
    for (const leaked of ["token=abc", "?", "token", "secret-cookie", "secret-auth", "headers"]) {
      expect(raw).not.toContain(leaked);
    }
  });

  test("reqId is fresh per request and never taken from X-Request-Id", async () => {
    const { app, lines } = setup();
    await app.request("/healthz", { headers: { "x-request-id": "attacker-chosen" } });
    await app.request("/healthz");
    expect(lines).toHaveLength(2);
    expect(lines[0]?.["reqId"]).not.toBe("attacker-chosen");
    expect(lines[0]?.["reqId"]).not.toBe(lines[1]?.["reqId"]);
  });

  test("logs 404s with their pathname", async () => {
    const { app, lines } = setup();
    await app.request("/missing/thing?x=1");
    expect(lines).toEqual([expect.objectContaining({ path: "/missing/thing", status: 404 })]);
  });
});

test("no CORS headers, even for a cross-origin request", async () => {
  const res = await setup().app.request("/healthz", {
    headers: { origin: "https://evil.example" },
  });
  expect(res.headers.has("access-control-allow-origin")).toBe(false);
});
