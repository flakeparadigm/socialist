#!/bin/sh
# The image entrypoint (AD-16). `exec` keeps Node as PID 1, so `docker stop`'s SIGTERM reaches
# the server's drain.
#   (none) | serve  -> the HTTP server
#   migrate         -> forward-only migrations, then exit
#   anything else   -> run it as given
set -eu

case "${1:-serve}" in
  serve) exec node src/http/main.ts ;;
  migrate) exec node src/cli/migrate.ts ;;
  *) exec "$@" ;;
esac
