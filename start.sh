#!/usr/bin/env bash
set -Eeuo pipefail

PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$PROJECT_DIR"
PORT="${PORT:-3000}"
export PORT
DEPLOYMENT_FILE="/home/runner/work/_temp/omgithub-web/deployment-output.json"

run() { /usr/bin/time -p "$@"; }

run bash -n "$PROJECT_DIR/start.sh"
run bash -n "$PROJECT_DIR/capture.sh"
run node --check "$PROJECT_DIR/server.mjs"
run mkdir -p "$(dirname "$DEPLOYMENT_FILE")" "$PROJECT_DIR/dist"

if [[ -f "$PROJECT_DIR/package.json" ]]; then
  if [[ -f "$PROJECT_DIR/package-lock.json" ]]; then
    run npm ci --no-audit --no-fund
  else
    run npm install --no-audit --no-fund
  fi
  run npm run build --if-present
  if [[ ! -f "$PROJECT_DIR/dist/index.html" ]]; then
    echo "Build completed but dist/index.html is missing; configure the build to produce static output in dist/." >&2
    exit 1
  fi
elif [[ -f "$PROJECT_DIR/index.html" ]]; then
  run cp "$PROJECT_DIR/index.html" "$PROJECT_DIR/dist/index.html"
  if [[ -d "$PROJECT_DIR/assets" ]]; then run cp -a "$PROJECT_DIR/assets" "$PROJECT_DIR/dist/"; fi
else
  echo "No app source or build input found. Add index.html or a package.json with a build script before starting the app." >&2
  exit 1
fi

run node -e 'const fs=require("node:fs"); const p=process.argv[1]; fs.writeFileSync(p, JSON.stringify({project:process.argv[2],directory:process.argv[3]}));' \
  "$DEPLOYMENT_FILE" "$PROJECT_DIR" "$PROJECT_DIR/dist"
run node "$PROJECT_DIR/server.mjs" "$PROJECT_DIR/dist" "$PORT"
