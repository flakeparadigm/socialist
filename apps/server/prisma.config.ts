// Prisma CLI config (`prisma generate`, `prisma migrate deploy`). The URL is read directly rather
// than through Prisma's `env()`, which exits 0 when the variable is missing and would hide a
// misconfigured `migrate`. `generate` needs no URL while the schema has no models.
import { defineConfig } from "prisma/config";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: { path: "prisma/migrations" },
  datasource: { url: process.env["DATABASE_URL"] ?? "" },
});
