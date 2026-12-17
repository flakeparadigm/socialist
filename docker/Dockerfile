# The SociaList image (AD-16). Build from the repo root:
#   docker build -f docker/Dockerfile -t socialist:dev .
# Architecture-neutral: nothing here names a platform, so each build gets the native modules and
# Prisma schema engine for its own target (CI builds linux/amd64, an arm64 Mac builds arm64).

# node:26.13.1-alpine (musl), pinned by its multi-arch index digest.
FROM node:26.13.1-alpine@sha256:6bd9ab43c0ec0190ca7b2d193906cb8b7edf6e7f4afa43ddeccd6452710bffb5 AS build
WORKDIR /repo

# pnpm at the root `packageManager` version.
COPY package.json ./
RUN npm install --global "pnpm@$(node -p 'require("./package.json").packageManager.split("@")[1]')" \
  && npm cache clean --force

# Workspace manifests and the lockfile first, so the install layer caches across source edits.
# The Prisma schema and config come too: the server's postinstall runs `prisma generate`.
COPY pnpm-workspace.yaml pnpm-lock.yaml .npmrc ./
COPY apps/server/package.json apps/server/prisma.config.ts apps/server/
COPY apps/server/prisma apps/server/prisma
COPY apps/web/package.json apps/web/
COPY packages/shared/package.json packages/shared/

# Only the server and its workspace dependencies (pnpm also installs the root's tooling; none of
# it reaches the bundle). `@prisma/engines`' postinstall (allowBuilds) fetches the schema engine
# for this build's platform.
RUN pnpm install --frozen-lockfile --filter "@socialist/server..."

COPY apps/server/src apps/server/src

# A production-only bundle: src/, prisma/, prisma.config.ts and prod node_modules. The deploy's
# own install runs the server's postinstall (`prisma generate`), so the bundle has the client;
# the checks below fail the build if it or the schema engine is missing. Tests never ship.
RUN pnpm --filter @socialist/server deploy --prod /out \
  && cd /out \
  && find src -name '*.test.ts' -delete \
  && test -f src/data/generated/client.ts \
  && test -n "$(find node_modules -path '*@prisma/engines*' -name 'schema-engine*' -type f)"

FROM node:26.13.1-alpine@sha256:6bd9ab43c0ec0190ca7b2d193906cb8b7edf6e7f4afa43ddeccd6452710bffb5 AS runtime

ENV NODE_ENV=production
# Heap cap for NFR-10's 1.5 GB box; Story 1.16 re-measures it.
ENV NODE_OPTIONS=--max-old-space-size=512

WORKDIR /app
# Owned by root, readable (not writable) by `node`.
COPY --from=build /out /app
COPY --chmod=0755 docker/entrypoint.sh /usr/local/bin/socialist-entrypoint
# The only writable path: set MEDIA_DIR=/var/lib/socialist/media. The server runs as `node`
# (UID 1000, GID 1000), so a bind-mounted host directory must be writable by 1000:1000.
RUN mkdir -p /var/lib/socialist/media && chown node:node /var/lib/socialist/media
VOLUME /var/lib/socialist/media

USER node
# Documentation only: `PORT` is still required at startup.
EXPOSE 3000
ENTRYPOINT ["/usr/local/bin/socialist-entrypoint"]
CMD ["serve"]
