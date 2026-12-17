import { describe, expect, test } from "vitest";

import { CONFIG_KEYS, ConfigError, loadConfig, loadDatabaseUrl, type ConfigKey } from "./config.ts";

const VALID = {
  DATABASE_URL: "mysql://app:pw@db:3306/socialist",
  BETTER_AUTH_SECRET: "0123456789abcdef0123456789abcdef",
  PUBLIC_BASE_URL: "https://lists.example.com",
  TRUSTED_PROXIES: "10.0.0.0/8, ::1",
  MEDIA_DIR: "/var/lib/socialist/media",
  PORT: "3000",
} satisfies Record<ConfigKey, string>;

function errorOf(env: Record<string, string | undefined>): ConfigError {
  try {
    loadConfig(env);
  } catch (err) {
    if (err instanceof ConfigError) return err;
    throw err;
  }
  throw new Error("loadConfig did not throw");
}

describe("loadConfig: valid", () => {
  test("returns a typed, frozen Config", () => {
    const config = loadConfig(VALID);
    expect(Object.isFrozen(config)).toBe(true);
    expect(config).toMatchObject({
      databaseUrl: VALID.DATABASE_URL,
      betterAuthSecret: VALID.BETTER_AUTH_SECRET,
      publicBaseUrl: "https://lists.example.com",
      mediaDir: VALID.MEDIA_DIR,
      port: 3000,
    });
  });

  test("parses TRUSTED_PROXIES into a BlockList, trimming spaces", () => {
    const { trustedProxies } = loadConfig(VALID);
    expect(trustedProxies.check("10.1.2.3", "ipv4")).toBe(true);
    expect(trustedProxies.check("::1", "ipv6")).toBe(true);
    expect(trustedProxies.check("192.168.0.1", "ipv4")).toBe(false);
  });

  test('TRUSTED_PROXIES="" trusts nobody', () => {
    const { trustedProxies } = loadConfig({ ...VALID, TRUSTED_PROXIES: "" });
    expect(trustedProxies.check("127.0.0.1", "ipv4")).toBe(false);
    expect(trustedProxies.check("::1", "ipv6")).toBe(false);
  });

  test.each([
    ["DATABASE_URL", "mariadb://db/socialist"],
    ["BETTER_AUTH_SECRET", "x".repeat(32)],
    ["PUBLIC_BASE_URL", "https://lists.example.com/"],
    ["PUBLIC_BASE_URL", "https://lists.example.com:8443"],
    ["PUBLIC_BASE_URL", "http://localhost:5173"],
    ["PUBLIC_BASE_URL", "http://127.0.0.1"],
    ["PUBLIC_BASE_URL", "http://[::1]:3000/"],
    ["TRUSTED_PROXIES", "172.18.0.2"],
    ["TRUSTED_PROXIES", "fd00::/8,192.168.1.0/24"],
    ["MEDIA_DIR", "/media"],
    ["PORT", "1"],
    ["PORT", "65535"],
  ] as const)("%s=%s is valid", (key, value) => {
    expect(() => loadConfig({ ...VALID, [key]: value })).not.toThrow();
  });

  test("publicBaseUrl is the bare origin", () => {
    expect(
      loadConfig({ ...VALID, PUBLIC_BASE_URL: "https://Lists.Example.com/" }).publicBaseUrl,
    ).toBe("https://lists.example.com");
  });
});

const INVALID: Record<ConfigKey, string[]> = {
  DATABASE_URL: [
    "",
    "not a url",
    "postgres://db/socialist",
    "https://db/socialist",
    "mysql:///socialist",
    "mysql://db",
    "mysql://db/",
    "mysql://db/a/b",
    "mysql://db//",
    " mysql://db/socialist",
    "mysql://db/socialist ",
    "mysql://db/soc\tialist",
    "mysql://db/socialist\n",
    "mysql://u:p%zz@db/socialist",
    "mysql://u%e0:p@db/socialist",
    "mysql://db/soc%zzialist",
    "mysql://db/socialist?ssl=true",
    "mysql://db/socialist?",
    "mysql://db/socialist#x",
  ],
  BETTER_AUTH_SECRET: ["", "short-secret-value", "x".repeat(31)],
  PUBLIC_BASE_URL: [
    "",
    "lists.example.com",
    "http://lists.example.com",
    "http://192.168.1.10",
    "ftp://lists.example.com",
    "https://lists.example.com/app",
    "https://lists.example.com/?a=1",
    "https://lists.example.com?",
    "https://lists.example.com/#top",
    "https://user:pw@lists.example.com",
    "https://user@lists.example.com",
  ],
  TRUSTED_PROXIES: [
    "proxy.internal",
    "10.0.0.0/33",
    "::1/129",
    "10.0.0.0/",
    "10.0.0.0/x",
    "10.0.0.1,",
    "10.0.0.1,,10.0.0.2",
    "999.0.0.1",
    "fe80::1%eth0",
  ],
  MEDIA_DIR: ["", "media", "./media", "~/media"],
  PORT: ["", "0", "65536", "-1", "3000.5", "1e3", "0x10", " 3000", "abc", "03000"],
};

describe.each(CONFIG_KEYS)("loadConfig: %s", (key) => {
  test("missing", () => {
    const env: Record<string, string | undefined> = { ...VALID };
    delete env[key];
    expect(errorOf(env).keys).toEqual([key]);
  });

  test.each(INVALID[key])("invalid %j", (value) => {
    const err = errorOf({ ...VALID, [key]: value });
    expect(err.keys).toEqual([key]);
    expect(err.message).toContain(key);
    if (value.length > 0) expect(err.message).not.toContain(value);
  });
});

describe("loadConfig: several bad", () => {
  test("lists every invalid key in table order", () => {
    const env: Record<string, string | undefined> = { ...VALID, PORT: "0" };
    delete env["DATABASE_URL"];
    const err = errorOf(env);
    expect(err.keys).toEqual(["DATABASE_URL", "PORT"]);
    expect(err).toBeInstanceOf(Error);
    expect(err.name).toBe("ConfigError");
  });

  test("an empty env names all six keys", () => {
    expect(errorOf({}).keys).toEqual([...CONFIG_KEYS]);
  });

  test("the message never includes a value", () => {
    const env = { ...VALID, BETTER_AUTH_SECRET: "short-secret-value", PORT: "99999" };
    const err = errorOf(env);
    expect(err.message).not.toContain("short-secret-value");
    expect(err.message).not.toContain("99999");
  });
});

describe("loadDatabaseUrl", () => {
  test.each(["mysql://app:pw@db:3306/socialist", "mariadb://db/socialist"])(
    "returns a valid %s unchanged",
    (value) => {
      expect(loadDatabaseUrl({ DATABASE_URL: value })).toBe(value);
    },
  );

  test("ignores every other key", () => {
    expect(loadDatabaseUrl({ DATABASE_URL: VALID.DATABASE_URL, PORT: "0" })).toBe(
      VALID.DATABASE_URL,
    );
  });

  test.each([undefined, ...INVALID.DATABASE_URL])("rejects %j, naming only the key", (value) => {
    let caught: unknown;
    try {
      loadDatabaseUrl({ DATABASE_URL: value });
    } catch (err) {
      caught = err;
    }
    expect(caught).toBeInstanceOf(ConfigError);
    const err = caught as ConfigError;
    expect(err.keys).toEqual(["DATABASE_URL"]);
    if (value) expect(err.message).not.toContain(value);
  });
});
