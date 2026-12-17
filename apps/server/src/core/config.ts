// Startup configuration (AD-16): the six env keys, validated once at boot.
// Errors and logs name the bad keys only, never their values.
import { BlockList, isIP } from "node:net";
import path from "node:path";

/** Every config key, in validation (and `ConfigError.keys`) order. */
export const CONFIG_KEYS = [
  "DATABASE_URL",
  "BETTER_AUTH_SECRET",
  "PUBLIC_BASE_URL",
  "TRUSTED_PROXIES",
  "MEDIA_DIR",
  "PORT",
] as const;

export type ConfigKey = (typeof CONFIG_KEYS)[number];

export type Config = Readonly<{
  databaseUrl: string;
  betterAuthSecret: string;
  /** The bare origin, without a trailing `/`. */
  publicBaseUrl: string;
  trustedProxies: BlockList;
  mediaDir: string;
  port: number;
}>;

/** Thrown by `loadConfig` with every invalid key; the message names keys only. */
export class ConfigError extends Error {
  readonly keys: readonly ConfigKey[];

  constructor(keys: readonly ConfigKey[]) {
    super(`Invalid configuration: ${keys.join(", ")}`);
    this.name = "ConfigError";
    this.keys = Object.freeze([...keys]);
  }
}

const MIN_SECRET_LENGTH = 32;
const LOOPBACK_HOSTS = new Set(["localhost", "127.0.0.1", "[::1]"]);

function parseUrl(value: string): URL | null {
  try {
    return new URL(value);
  } catch {
    return null;
  }
}

function hasSpaceOrControl(value: string): boolean {
  for (let i = 0; i < value.length; i++) {
    const code = value.charCodeAt(i);
    if (code <= 0x20 || code === 0x7f || /\s/.test(value[i] ?? "")) return true;
  }
  return false;
}

function parseDatabaseUrl(value: string | undefined): string | null {
  // WHATWG URL strips surrounding whitespace and tabs/newlines; reject them on the raw value.
  if (value === undefined || hasSpaceOrControl(value)) return null;
  const url = parseUrl(value);
  if (!url) return null;
  if (url.protocol !== "mysql:" && url.protocol !== "mariadb:") return null;
  if (url.hostname === "") return null;
  // Exactly one non-empty path segment: the database name.
  if (!/^\/[^/]+$/.test(url.pathname)) return null;
  // No query options or hash: the pool reads none of them, so `?ssl=true` would be dropped.
  if (value.includes("?") || value.includes("#")) return null;
  // Credentials and the database name must percent-decode, as the pool decodes them.
  try {
    decodeURIComponent(url.username);
    decodeURIComponent(url.password);
    decodeURIComponent(url.pathname);
  } catch {
    return null;
  }
  return value;
}

function parseSecret(value: string | undefined): string | null {
  return value !== undefined && value.length >= MIN_SECRET_LENGTH ? value : null;
}

function parsePublicBaseUrl(value: string | undefined): string | null {
  if (value === undefined || value.includes("?") || value.includes("#")) return null;
  const url = parseUrl(value);
  if (!url) return null;
  if (url.username !== "" || url.password !== "") return null;
  if (url.pathname !== "/" && url.pathname !== "") return null;
  if (url.search !== "" || url.hash !== "") return null;
  if (url.protocol === "https:") return url.origin;
  if (url.protocol === "http:" && LOOPBACK_HOSTS.has(url.hostname)) return url.origin;
  return null;
}

function parseTrustedProxies(value: string | undefined): BlockList | null {
  if (value === undefined) return null;
  const list = new BlockList();
  if (value.trim() === "") return list;
  for (const raw of value.split(",")) {
    const entry = raw.trim();
    const slash = entry.indexOf("/");
    const address = slash === -1 ? entry : entry.slice(0, slash);
    const family = isIP(address);
    if (family === 0 || address.includes("%")) return null;
    const type = family === 4 ? "ipv4" : "ipv6";
    try {
      if (slash === -1) {
        list.addAddress(address, type);
      } else {
        const prefix = entry.slice(slash + 1);
        if (!/^\d{1,3}$/.test(prefix)) return null;
        const bits = Number(prefix);
        if (bits > (family === 4 ? 32 : 128)) return null;
        list.addSubnet(address, bits, type);
      }
    } catch {
      return null;
    }
  }
  return list;
}

function parseMediaDir(value: string | undefined): string | null {
  return value !== undefined && path.isAbsolute(value) ? value : null;
}

function parsePort(value: string | undefined): number | null {
  if (value === undefined || !/^[1-9]\d{0,4}$/.test(value)) return null;
  const port = Number(value);
  return port <= 65535 ? port : null;
}

/**
 * Validates only `DATABASE_URL`, by the same rule as `loadConfig`, for commands such as `migrate`
 * that need nothing else. Throws `ConfigError` with `keys` `["DATABASE_URL"]`.
 */
export function loadDatabaseUrl(env: Readonly<Record<string, string | undefined>>): string {
  const databaseUrl = parseDatabaseUrl(env["DATABASE_URL"]);
  if (databaseUrl === null) throw new ConfigError(["DATABASE_URL"]);
  return databaseUrl;
}

/** Validates `env` and returns a frozen `Config`, or throws `ConfigError` naming every bad key. */
export function loadConfig(env: Readonly<Record<string, string | undefined>>): Config {
  const databaseUrl = parseDatabaseUrl(env["DATABASE_URL"]);
  const betterAuthSecret = parseSecret(env["BETTER_AUTH_SECRET"]);
  const publicBaseUrl = parsePublicBaseUrl(env["PUBLIC_BASE_URL"]);
  const trustedProxies = parseTrustedProxies(env["TRUSTED_PROXIES"]);
  const mediaDir = parseMediaDir(env["MEDIA_DIR"]);
  const port = parsePort(env["PORT"]);

  const results: Record<ConfigKey, unknown> = {
    DATABASE_URL: databaseUrl,
    BETTER_AUTH_SECRET: betterAuthSecret,
    PUBLIC_BASE_URL: publicBaseUrl,
    TRUSTED_PROXIES: trustedProxies,
    MEDIA_DIR: mediaDir,
    PORT: port,
  };
  const invalid = CONFIG_KEYS.filter((key) => results[key] === null);
  if (
    invalid.length > 0 ||
    databaseUrl === null ||
    betterAuthSecret === null ||
    publicBaseUrl === null ||
    trustedProxies === null ||
    mediaDir === null ||
    port === null
  ) {
    throw new ConfigError(invalid);
  }
  return Object.freeze({
    databaseUrl,
    betterAuthSecret,
    publicBaseUrl,
    trustedProxies,
    mediaDir,
    port,
  });
}
