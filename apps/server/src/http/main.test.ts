import { spawn } from "node:child_process";
import { createServer } from "node:net";
import { fileURLToPath } from "node:url";

import { expect, test } from "vitest";

const MAIN = fileURLToPath(new URL("./main.ts", import.meta.url));

const VALID_ENV = {
  DATABASE_URL: "mysql://app:pw@db:3306/socialist",
  BETTER_AUTH_SECRET: "0123456789abcdef0123456789abcdef",
  PUBLIC_BASE_URL: "http://localhost:3000",
  TRUSTED_PROXIES: "10.0.0.0/8, ::1",
  MEDIA_DIR: "/var/lib/socialist/media",
};

function run(env: Record<string, string>) {
  const child = spawn(process.execPath, [MAIN], {
    env: { PATH: process.env["PATH"] ?? "", ...env },
    stdio: ["ignore", "pipe", "pipe"],
  });
  let output = "";
  child.stdout.on("data", (d: Buffer) => (output += d.toString("utf8")));
  child.stderr.on("data", (d: Buffer) => (output += d.toString("utf8")));
  const exited = new Promise<number | null>((resolve) =>
    child.once("exit", (code) => resolve(code)),
  );
  return { child, exited, output: () => output };
}

function freePort(): Promise<number> {
  return new Promise((resolve, reject) => {
    const s = createServer();
    s.once("error", reject);
    s.listen(0, "127.0.0.1", () => {
      const address = s.address();
      s.close(() => (typeof address === "object" && address ? resolve(address.port) : reject()));
    });
  });
}

async function waitFor(check: () => boolean, ms = 10_000): Promise<void> {
  const deadline = Date.now() + ms;
  while (!check()) {
    if (Date.now() > deadline) throw new Error("timed out");
    await new Promise((r) => setTimeout(r, 25));
  }
}

test("a bad key exits 1 with one fatal line naming the key, never the value", async () => {
  const { exited, output } = run({
    ...VALID_ENV,
    BETTER_AUTH_SECRET: "short-secret-value",
    PORT: "3000",
  });
  expect(await exited).toBe(1);
  const lines = output().trim().split("\n");
  expect(lines).toHaveLength(1);
  expect(JSON.parse(lines[0] ?? "")).toMatchObject({
    level: 60,
    invalidKeys: ["BETTER_AUTH_SECRET"],
  });
  expect(output()).toContain("BETTER_AUTH_SECRET");
  expect(output()).not.toContain("short-secret-value");
});

test.each(["SIGTERM", "SIGINT"] as const)(
  "valid env serves /healthz 503 with the AD-15 headers, and %s exits 0",
  async (signal) => {
    const port = await freePort();
    const { child, exited, output } = run({ ...VALID_ENV, PORT: String(port) });
    try {
      await waitFor(() => output().includes('"msg":"listening"'));
      const res = await fetch(`http://127.0.0.1:${port}/healthz?token=abc`);
      expect(res.status).toBe(503);
      expect(res.headers.get("content-security-policy")).toBe(
        "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; connect-src 'self'; manifest-src 'self'; worker-src 'self'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'",
      );
      await waitFor(() => output().includes('"path":"/healthz"'));
      expect(output()).not.toContain("token=abc");
      expect(output()).not.toContain("?token");
      child.kill(signal);
      expect(await exited).toBe(0);
    } finally {
      child.kill("SIGKILL");
    }
  },
  20_000,
);
