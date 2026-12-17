-- Binary collation as the database default (AD-16): comparisons are case-sensitive, and
-- case-insensitive lookups lowercase their input (AD-11). This sets the database default only.
-- Prisma's MySQL migrations emit an explicit `COLLATE utf8mb4_unicode_ci` on every CREATE TABLE,
-- so the table migrations (Stories 1.5 and 1.6) must keep their collation binary themselves.
ALTER DATABASE CHARACTER SET utf8mb4 COLLATE utf8mb4_bin;
