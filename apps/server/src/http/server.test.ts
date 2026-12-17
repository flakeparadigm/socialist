import type { Server } from "node:http";
import { connect, type AddressInfo } from "node:net";
import { Writable } from "node:stream";

import { serve } from "@hono/node-server";
import { expect, test, vi } from "vitest";

import { loadConfig } from "../core/config.ts";
import { createLogger } from "../core/logger.ts";
import type { Db } from "../data/system/index.ts";
import { createApp } from "./app.ts";
import { startServer } from "./server.ts";

// Call through to the real `serve`, recording its options and the server it returns.
vi.mock("@hono/node-server", async (importOriginal) => {
  const mod = await importOriginal<typeof import("@hono/node-server")>();
  return { ...mod, serve: vi.fn(mod.serve) };
});

// Port 0 is not a valid PORT, but lets the OS pick a free one in tests.
const config = {
  ...loadConfig({
    DATABASE_URL: "mysql://app:pw@db:3306/socialist",
    BETTER_AUTH_SECRET: "0123456789abcdef0123456789abcdef",
    PUBLIC_BASE_URL: "http://localhost:3000",
    TRUSTED_PROXIES: "",
    MEDIA_DIR: "/media",
    PORT: "3000",
  }),
  port: 0,
};

const logger = createLogger(new Writable({ write: (_c, _e, done) => done() }));

function connectionRefused(port: number): Promise<boolean> {
  return new Promise((resolve) => {
    const socket = connect(port, "127.0.0.1");
    socket.once("connect", () => {
      socket.destroy();
      resolve(false);
    });
    socket.once("error", (err: NodeJS.ErrnoException) => resolve(err.code === "ECONNREFUSED"));
  });
}

test("serves the app on the bound port", async () => {
  const db: Db = { ping: () => Promise.resolve(false), close: vi.fn(() => Promise.resolve()) };
  const server = await startServer({ config, logger, db });
  try {
    expect(server.port).toBeGreaterThan(0);
    const serveMock = vi.mocked(serve);
    expect(serveMock.mock.lastCall?.[0]).toMatchObject({ hostname: "0.0.0.0" });
    const bound = serveMock.mock.results.at(-1)?.value as Server;
    expect(bound.address()).toMatchObject({
      address: "0.0.0.0",
      port: server.port,
    } satisfies Partial<AddressInfo>);
    const res = await fetch(`http://127.0.0.1:${server.port}/healthz`);
    expect(res.status).toBe(503);
    expect(res.headers.get("content-security-policy")).toContain("default-src 'self'");
  } finally {
    await server.shutdown();
  }
});

test("drain: in-flight request completes, new connections are refused, db.close runs once after", async () => {
  const events: string[] = [];
  const db: Db = {
    ping: () => Promise.resolve(true),
    close: vi.fn(() => {
      events.push("db.close");
      return Promise.resolve();
    }),
  };
  const app = createApp({ logger, db });
  let release!: () => void;
  const released = new Promise<void>((resolve) => (release = resolve));
  let entered!: () => void;
  const inFlight = new Promise<void>((resolve) => (entered = resolve));
  app.get("/slow", async (c) => {
    entered();
    await released;
    return c.text("done");
  });

  const server = await startServer({ config, logger, db, app });
  // A keep-alive connection with nothing in flight must not hold the drain open.
  await (await fetch(`http://127.0.0.1:${server.port}/healthz`)).text();

  const slow = fetch(`http://127.0.0.1:${server.port}/slow`).then(async (res) => {
    events.push("response");
    return { status: res.status, body: await res.text() };
  });
  await inFlight;

  const drained = server.shutdown().then(() => events.push("drained"));
  const again = server.shutdown();
  expect(await connectionRefused(server.port)).toBe(true);
  expect(db.close).not.toHaveBeenCalled();

  release();
  expect(await slow).toEqual({ status: 200, body: "done" });
  await Promise.all([drained, again]);
  expect(events).toEqual(["response", "db.close", "drained"]);
  expect(db.close).toHaveBeenCalledOnce();
});

test("rejects when the port is taken", async () => {
  const db: Db = { ping: () => Promise.resolve(true), close: () => Promise.resolve() };
  const first = await startServer({ config, logger, db });
  try {
    await expect(
      startServer({ config: { ...config, port: first.port }, logger, db }),
    ).rejects.toThrow(/EADDRINUSE/);
  } finally {
    await first.shutdown();
  }
});
