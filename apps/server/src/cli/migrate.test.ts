import { spawn } from "node:child_process";
import { createServer } from "node:net";
import { fileURLToPath } from "node:url";

import { expect, test } from "vitest";

import { toMigrateUrl } from "./migrate.ts";

const MIGRATE = fileURLToPath(new URL("./migrate.ts", import.meta.url));

function run(env: Record<string, string>) {
  const child = spawn(process.execPath, [MIGRATE], {
    env: { PATH: process.env["PATH"] ?? "", ...env },
    stdio: ["ignore", "pipe", "pipe"],
  });
  let output = "";
  child.stdout.on("data", (d: Buffer) => (output += d.toString("utf8")));
  child.stderr.on("data", (d: Buffer) => (output += d.toString("utf8")));
  const exited = new Promise<number | null>((resolve) =>
    child.once("exit", (code) => resolve(code)),
  );
  return { exited, output: () => output };
}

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

test.each([
  ["mariadb://u:p@h:1/x", "mysql://u:p@h:1/x"],
  ["MARIADB://u:p@h:1/x", "mysql://u:p@h:1/x"],
  ["mysql://u:p@h:1/x", "mysql://u:p@h:1/x"],
  ["mysql://u:mariadb:@h:1/mariadb:", "mysql://u:mariadb:@h:1/mariadb:"],
])("toMigrateUrl(%j) is %j", (input, expected) => {
  expect(toMigrateUrl(input)).toBe(expected);
});

test.each([
  ["missing", {}],
  ["postgres", { DATABASE_URL: "postgres://app:hunter2secret@db/socialist" }],
])(
  "a %s DATABASE_URL exits 1 with one fatal line naming the key, never the value",
  async (_name, env: Record<string, string>) => {
    const { exited, output } = run(env);
    expect(await exited).toBe(1);
    const lines = output().trim().split("\n");
    expect(lines).toHaveLength(1);
    expect(JSON.parse(lines[0] ?? "")).toMatchObject({
      level: 60,
      invalidKeys: ["DATABASE_URL"],
    });
    expect(output()).not.toContain("hunter2secret");
  },
  10_000,
);

test("a valid URL with the DB down exits non-zero from the Prisma CLI (P1001)", async () => {
  const port = await closedPort();
  const { exited, output } = run({ DATABASE_URL: `mariadb://app:pw@127.0.0.1:${port}/socialist` });
  expect(await exited).not.toBe(0);
  expect(output()).toContain("P1001");
}, 30_000);
