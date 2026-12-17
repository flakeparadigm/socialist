import { createServer, type Server } from "node:net";

import { expect, test, vi } from "vitest";

import { loadConfig } from "../../core/config.ts";
import { PING_TIMEOUT_MS, createDb, dbFromClient, poolConfig, type DbClient } from "./db.ts";

function configFor(databaseUrl: string) {
  return loadConfig({
    DATABASE_URL: databaseUrl,
    BETTER_AUTH_SECRET: "0123456789abcdef0123456789abcdef",
    PUBLIC_BASE_URL: "https://lists.example.com",
    TRUSTED_PROXIES: "",
    MEDIA_DIR: "/media",
    PORT: "3000",
  });
}

/** A port that was free a moment ago and has nothing listening on it. */
function closedPort(): Promise<number> {
  return new Promise((resolve, reject) => {
    const s = createServer();
    s.once("error", reject);
    s.listen(0, "127.0.0.1", () => {
      const address = s.address();
      s.close(() => (typeof address === "object" && address ? resolve(address.port) : reject()));
    });
  });
}

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (err: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

function fakeClient(query: () => PromiseLike<unknown>) {
  const client = {
    $queryRaw: vi.fn((_q: TemplateStringsArray) => query()),
    $disconnect: vi.fn(() => Promise.resolve()),
  } satisfies DbClient;
  return client;
}

test("poolConfig reads the URL, decodes credentials and applies the AD-16 pool settings", () => {
  expect(poolConfig("mariadb://app%40x:p%3Aw@db.local:3307/socialist")).toEqual({
    host: "db.local",
    port: 3307,
    user: "app@x",
    password: "p:w",
    database: "socialist",
    connectionLimit: 5,
    connectTimeout: 2000,
    acquireTimeout: 2000,
  });
  expect(poolConfig("mysql://db/socialist")).toMatchObject({ port: 3306, user: "", password: "" });
  expect(poolConfig("mysql://u:p@[::1]:3306/db")).toMatchObject({ host: "::1", port: 3306 });
});

test("against a closed port, ping resolves false within 5 s and close resolves", async () => {
  const port = await closedPort();
  const db = createDb(configFor(`mysql://app:pw@127.0.0.1:${port}/socialist`));
  const started = Date.now();
  await expect(db.ping()).resolves.toBe(false);
  expect(Date.now() - started).toBeLessThan(5000);
  await expect(db.close()).resolves.toBeUndefined();
}, 10_000);

test("construction opens no connection, and close twice resolves both times", async () => {
  let accepted = 0;
  const server: Server = createServer((socket) => {
    accepted++;
    socket.destroy();
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  try {
    const address = server.address();
    const port = typeof address === "object" && address ? address.port : 0;
    const db = createDb(configFor(`mariadb://app:pw@127.0.0.1:${port}/socialist`));
    // Give any eager connect attempt time to reach the listener.
    await new Promise((r) => setTimeout(r, 200));
    expect(accepted).toBe(0);
    await expect(Promise.all([db.close(), db.close()])).resolves.toEqual([undefined, undefined]);
    expect(accepted).toBe(0);
  } finally {
    await new Promise((r) => server.close(r));
  }
});

test("ping resolves true when the query succeeds", async () => {
  const client = fakeClient(() => Promise.resolve([{ 1: 1 }]));
  await expect(dbFromClient(client).ping()).resolves.toBe(true);
  expect(client.$queryRaw).toHaveBeenCalledTimes(1);
  expect(client.$queryRaw.mock.calls[0]?.[0].join("?")).toBe("SELECT 1");
});

test("ping resolves false, never rejects, when the query rejects or throws", async () => {
  await expect(dbFromClient(fakeClient(() => Promise.reject(new Error("x")))).ping()).resolves.toBe(
    false,
  );
  const throwing = fakeClient(() => {
    throw new Error("sync");
  });
  await expect(dbFromClient(throwing).ping()).resolves.toBe(false);
});

test("concurrent pings share one in-flight query and its result", async () => {
  const pending = deferred<unknown>();
  const client = fakeClient(() => pending.promise);
  const db = dbFromClient(client);
  const first = db.ping();
  const second = db.ping();
  await Promise.resolve();
  expect(client.$queryRaw).toHaveBeenCalledTimes(1);
  pending.reject(new Error("down"));
  await expect(Promise.all([first, second])).resolves.toEqual([false, false]);
  expect(client.$queryRaw).toHaveBeenCalledTimes(1);
});

test("a ping after the previous one settles issues a fresh query", async () => {
  const client = fakeClient(() => Promise.resolve([]));
  const db = dbFromClient(client);
  await db.ping();
  await expect(db.ping()).resolves.toBe(true);
  expect(client.$queryRaw).toHaveBeenCalledTimes(2);
});

test("close disconnects once, however often it is called", async () => {
  const client = fakeClient(() => Promise.resolve([]));
  const db = dbFromClient(client);
  await Promise.all([db.close(), db.close()]);
  await db.close();
  expect(client.$disconnect).toHaveBeenCalledTimes(1);
});

test("a query that never settles resolves false after PING_TIMEOUT_MS, and the next ping retries", async () => {
  vi.useFakeTimers();
  try {
    let calls = 0;
    const client = fakeClient(() => (++calls === 1 ? new Promise(() => {}) : Promise.resolve([])));
    const db = dbFromClient(client);
    const stalled = db.ping();
    await vi.advanceTimersByTimeAsync(PING_TIMEOUT_MS - 1);
    expect(db.ping()).toBe(stalled);
    await vi.advanceTimersByTimeAsync(1);
    await expect(stalled).resolves.toBe(false);
    await expect(db.ping()).resolves.toBe(true);
    expect(client.$queryRaw).toHaveBeenCalledTimes(2);
  } finally {
    vi.useRealTimers();
  }
});
