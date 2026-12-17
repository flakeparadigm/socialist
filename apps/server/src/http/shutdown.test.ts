import { Writable } from "node:stream";

import { afterEach, beforeEach, expect, test, vi } from "vitest";

import { createLogger } from "../core/logger.ts";
import { drainOnSignal } from "./shutdown.ts";

const TIMEOUT_MS = 10_000;

function setup(shutdown: () => Promise<void>) {
  const lines: Record<string, unknown>[] = [];
  const logger = createLogger(
    new Writable({
      write(chunk: Buffer, _enc, done) {
        lines.push(JSON.parse(chunk.toString("utf8")) as Record<string, unknown>);
        done();
      },
    }),
  );
  const exit = vi.fn<(code: number) => void>();
  const shutdownSpy = vi.fn(shutdown);
  const handler = drainOnSignal({ shutdown: shutdownSpy, logger, timeoutMs: TIMEOUT_MS, exit });
  const fatal = () => lines.filter((l) => l["level"] === 60).map((l) => l["msg"]);
  return { handler, exit, shutdown: shutdownSpy, lines, fatal };
}

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

test("drain OK: logs shutting down, exits 0 once and clears the timer", async () => {
  const { handler, exit, lines, fatal } = setup(() => Promise.resolve());
  handler("SIGTERM");
  expect(lines[0]).toMatchObject({ level: 30, msg: "shutting down", signal: "SIGTERM" });
  await vi.advanceTimersByTimeAsync(0);
  expect(exit).toHaveBeenCalledExactlyOnceWith(0);
  expect(vi.getTimerCount()).toBe(0);
  await vi.advanceTimersByTimeAsync(TIMEOUT_MS * 2);
  expect(exit).toHaveBeenCalledOnce();
  expect(fatal()).toEqual([]);
});

test("drain fails: exits 1 once with a fatal line", async () => {
  const { handler, exit, fatal } = setup(() => Promise.reject(new Error("boom")));
  handler("SIGINT");
  await vi.advanceTimersByTimeAsync(0);
  expect(exit).toHaveBeenCalledExactlyOnceWith(1);
  expect(fatal()).toEqual(["shutdown failed"]);
  expect(vi.getTimerCount()).toBe(0);
  await vi.advanceTimersByTimeAsync(TIMEOUT_MS * 2);
  expect(exit).toHaveBeenCalledOnce();
});

test("drain fails synchronously: exits 1 once with a fatal line", async () => {
  const { handler, exit, fatal } = setup(() => {
    throw new Error("boom");
  });
  handler("SIGTERM");
  await vi.advanceTimersByTimeAsync(0);
  expect(exit).toHaveBeenCalledExactlyOnceWith(1);
  expect(fatal()).toEqual(["shutdown failed"]);
});

test("drain hangs: exits 1 once with drain timed out at timeoutMs, and not before", async () => {
  const { handler, exit, lines, fatal } = setup(() => new Promise<void>(() => {}));
  handler("SIGTERM");
  await vi.advanceTimersByTimeAsync(TIMEOUT_MS - 1);
  expect(exit).not.toHaveBeenCalled();
  await vi.advanceTimersByTimeAsync(1);
  expect(exit).toHaveBeenCalledExactlyOnceWith(1);
  expect(fatal()).toEqual(["drain timed out"]);
  expect(lines.at(-1)).toMatchObject({ timeoutMs: TIMEOUT_MS });
});

test("a late rejection after the timeout neither exits again nor logs", async () => {
  let reject!: (err: Error) => void;
  const { handler, exit, fatal } = setup(() => new Promise<void>((_, r) => (reject = r)));
  handler("SIGTERM");
  await vi.advanceTimersByTimeAsync(TIMEOUT_MS);
  reject(new Error("late"));
  await vi.advanceTimersByTimeAsync(0);
  expect(exit).toHaveBeenCalledExactlyOnceWith(1);
  expect(fatal()).toEqual(["drain timed out"]);
});

test("second signal: one drain and one exit", async () => {
  const { handler, exit, shutdown, lines } = setup(() => Promise.resolve());
  handler("SIGTERM");
  handler("SIGINT");
  await vi.advanceTimersByTimeAsync(0);
  handler("SIGTERM");
  expect(shutdown).toHaveBeenCalledOnce();
  expect(exit).toHaveBeenCalledExactlyOnceWith(0);
  expect(lines.filter((l) => l["msg"] === "shutting down")).toHaveLength(1);
});
