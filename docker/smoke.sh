#!/bin/sh
# Smoke-tests a built image (AD-16): docker/smoke.sh <image>
#   1. no env: exits 1, and the output names DATABASE_URL;
#   2. `migrate` with a non-MySQL DATABASE_URL: exits 1, naming only DATABASE_URL;
#   3. `migrate` with an unreachable MySQL URL: exits non-zero with P1001 (the Prisma CLI and
#      the schema engine for this platform both run);
#   4. runs as non-root, with the 512 MiB heap cap and a read-only /app;
#   5. valid env, no DB: /healthz answers 503 with the exact AD-15 CSP;
#   6. `docker stop`: the server drains and exits 0 within 15 s.
# Any failed check is reported and fails the script. Needs docker and curl on the host.
set -eu

IMAGE="${1:?usage: docker/smoke.sh <image>}"
CSP="default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; connect-src 'self'; manifest-src 'self'; worker-src 'self'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'"
# Port 1 on the container's own loopback: nothing listens, so the DB ping fails fast.
NO_DB_URL="mysql://app:pw@127.0.0.1:1/socialist"

failures=0
container=""
cleanup() {
  if [ -n "$container" ]; then docker rm -f "$container" >/dev/null 2>&1 || true; fi
}
trap cleanup EXIT

pass() { printf 'ok   %s\n' "$1"; }
fail() {
  printf 'FAIL %s\n' "$1" >&2
  failures=$((failures + 1))
}

# 1. No env.
name="no env: exit 1 naming DATABASE_URL"
set +e
output=$(docker run --rm "$IMAGE" 2>&1)
code=$?
set -e
if [ "$code" -eq 1 ] && printf '%s' "$output" | grep -q DATABASE_URL; then
  pass "$name"
else
  fail "$name (exit $code)"
  printf '%s\n' "$output" >&2
fi

# 2. migrate with a postgres URL.
name="migrate with DATABASE_URL=postgres://x/y: exit 1 naming only DATABASE_URL"
set +e
output=$(docker run --rm -e DATABASE_URL=postgres://x/y "$IMAGE" migrate 2>&1)
code=$?
set -e
if [ "$code" -eq 1 ] && printf '%s' "$output" | grep -qF '"invalidKeys":["DATABASE_URL"]'; then
  pass "$name"
else
  fail "$name (exit $code)"
  printf '%s\n' "$output" >&2
fi

# 3. migrate against an unreachable DB: the Prisma CLI resolves and the schema engine runs.
name="migrate with an unreachable DB: non-zero exit with P1001"
set +e
output=$(docker run --rm -e DATABASE_URL="$NO_DB_URL" "$IMAGE" migrate 2>&1)
code=$?
set -e
if [ "$code" -ne 0 ] && printf '%s' "$output" | grep -q P1001; then
  pass "$name"
else
  fail "$name (exit $code)"
  printf '%s\n' "$output" >&2
fi

# 4. Runtime hardening, through the entrypoint's passthrough.
name="runs as a non-root user"
uid=$(docker run --rm "$IMAGE" id -u 2>&1) || uid="error: $uid"
if [ -n "$uid" ] && [ "$uid" != "0" ] && [ "$uid" -eq "$uid" ] 2>/dev/null; then
  pass "$name (uid $uid)"
else
  fail "$name (id -u: $uid)"
fi

# heap_size_limit also counts the young generation, so it is not exactly 512 MiB. Compare it
# with the same node given --max-old-space-size=512 explicitly (and NODE_OPTIONS cleared).
name="heap capped at 512 MiB (NODE_OPTIONS)"
heap='v8.getHeapStatistics().heap_size_limit'
limit=$(docker run --rm "$IMAGE" node -p "$heap" 2>&1) || limit="error: $limit"
want=$(docker run --rm -e NODE_OPTIONS= "$IMAGE" node --max-old-space-size=512 -p "$heap" 2>&1) ||
  want="error: $want"
if [ "$limit" -eq "$limit" ] 2>/dev/null && [ "$limit" = "$want" ]; then
  pass "$name ($limit bytes)"
else
  fail "$name (heap_size_limit $limit, expected $want)"
fi

name="/app is not writable"
if docker run --rm "$IMAGE" sh -c 'test ! -w /app' >/dev/null 2>&1; then
  pass "$name"
else
  fail "$name"
fi

# 5. Valid env, no DB.
listening=0
name="valid env, no DB: /healthz 503 with the AD-15 CSP"
set +e
container=$(docker run -d -p 127.0.0.1::3000 \
  -e DATABASE_URL="$NO_DB_URL" \
  -e BETTER_AUTH_SECRET=0123456789abcdef0123456789abcdef \
  -e PUBLIC_BASE_URL=http://localhost:3000 \
  -e TRUSTED_PROXIES= \
  -e MEDIA_DIR=/var/lib/socialist/media \
  -e PORT=3000 \
  "$IMAGE")
code=$?
set -e
if [ "$code" -ne 0 ]; then
  fail "$name (docker run exit $code)"
  container=""
fi

i=0
while [ -n "$container" ] && [ "$i" -lt 100 ]; do
  if docker logs "$container" 2>&1 | grep -q '"msg":"listening"'; then
    listening=1
    break
  fi
  if [ "$(docker inspect -f '{{.State.Running}}' "$container" 2>/dev/null)" != "true" ]; then break; fi
  sleep 0.1
  i=$((i + 1))
done

if [ -z "$container" ]; then
  : # already failed above
elif [ "$listening" -eq 1 ]; then
  hostport=$(docker port "$container" 3000/tcp | head -n 1)
  headers=$(curl -sS -o /dev/null -D - --max-time 10 "http://$hostport/healthz" | tr -d '\r') || headers=""
  status=$(printf '%s\n' "$headers" | sed -n '1s/^HTTP\/[0-9.]* \([0-9]*\).*/\1/p')
  csp=$(printf '%s\n' "$headers" | sed -n 's/^[Cc]ontent-[Ss]ecurity-[Pp]olicy: //p')
  if [ "$status" = "503" ] && [ "$csp" = "$CSP" ]; then
    pass "$name"
  else
    fail "$name (status '$status', csp '$csp')"
  fi
else
  fail "$name (never logged listening)"
  docker logs "$container" >&2 2>&1 || true
fi

# 6. docker stop drains and exits 0 within 15 s. `-t 20` leaves room to see a slow drain
# rather than Docker's SIGKILL. Skipped (and failed) if the server never became ready.
name="docker stop: exit 0 within 15 s"
if [ "$listening" -ne 1 ]; then
  fail "$name (skipped: the server never became ready)"
else
  start=$(date +%s)
  docker stop -t 20 "$container" >/dev/null || true
  elapsed=$(($(date +%s) - start))
  code=$(docker inspect -f '{{.State.ExitCode}}' "$container" 2>/dev/null) || code=unknown
  if [ "$code" = "0" ] && [ "$elapsed" -le 15 ]; then
    pass "$name (${elapsed}s)"
  else
    fail "$name (exit $code after ${elapsed}s)"
    docker logs "$container" >&2 2>&1 || true
  fi
fi

if [ "$failures" -ne 0 ]; then
  printf '%s smoke check(s) failed\n' "$failures" >&2
  exit 1
fi
printf 'all smoke checks passed\n'
