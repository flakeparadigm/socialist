import { expect, test } from "vitest";

import { loadConfig } from "../../core/config.ts";
import { createDb } from "./db.ts";

const config = loadConfig({
  DATABASE_URL: "mysql://app:pw@db:3306/socialist",
  BETTER_AUTH_SECRET: "0123456789abcdef0123456789abcdef",
  PUBLIC_BASE_URL: "https://lists.example.com",
  TRUSTED_PROXIES: "",
  MEDIA_DIR: "/media",
  PORT: "3000",
});

test("the placeholder reports the DB as unreachable until Story 1.2b", async () => {
  await expect(createDb(config).ping()).resolves.toBe(false);
});

test("the placeholder close resolves", async () => {
  await expect(createDb(config).close()).resolves.toBeUndefined();
});
