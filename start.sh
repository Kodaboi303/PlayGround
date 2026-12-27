#!/usr/bin/env bash
set -euo pipefail

PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$PROJECT_DIR"
PORT="${PORT:-3000}"
export PORT

run() {
  /usr/bin/time -p "$@"
}

if [[ ! -f "$PROJECT_DIR/index.html" ]]; then
  echo "Missing game source: $PROJECT_DIR/index.html" >&2
  exit 1
fi

# Install declared project dependencies when this is a package-based project.
if [[ -f "$PROJECT_DIR/package.json" ]]; then
  if [[ -f "$PROJECT_DIR/package-lock.json" ]]; then
    run npm ci --no-audit --no-fund
  else
    run npm install --no-audit --no-fund
  fi
  package_build="$(node -e 'const p=require(process.argv[1]); process.stdout.write(p.scripts?.build || "")' "$PROJECT_DIR/package.json")"
  if [[ -n "$package_build" ]]; then
    run npm run build
  fi
fi

# This project is deliberately dependency-free; publish its static source into an
# in-project build directory. Never place application output in worker temp space.
run mkdir -p "$PROJECT_DIR/dist"
if [[ ! -f "$PROJECT_DIR/package.json" || -z "${package_build:-}" ]]; then
  run cp "$PROJECT_DIR/index.html" "$PROJECT_DIR/dist/index.html"
fi
if [[ ! -s "$PROJECT_DIR/dist/index.html" ]]; then
  echo "Build did not produce dist/index.html" >&2
  exit 1
fi

WEB_DIR="${OPENCODE_WEB_DIR:-/home/runner/work/_temp/omgithub-web}"
run mkdir -p "$WEB_DIR"
run node -e 'const fs=require("node:fs"); const path=require("node:path"); const [project,directory,file]=process.argv.slice(1); fs.writeFileSync(file, JSON.stringify({project:path.resolve(project),directory:path.resolve(directory)}))' \
  "$PROJECT_DIR" "$PROJECT_DIR/dist" "$WEB_DIR/deployment-output.json"

# Keep the static server attached to this process for the controller's tmux lifecycle.
exec python3 -m http.server "$PORT" --bind 0.0.0.0 --directory "$PROJECT_DIR/dist"
